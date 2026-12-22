/* Week 6 figures as predict-then-see specs on the shared kit (../kit/kit.js, README there).
 * Economics lives in models.js; verify.js checks every randomized draw.
 * Colors follow week6-viz.html and the fig66 film: isoquants blue, isocost lines orange-red, the
 * cheapest bundle green; SMC orange-red, ATC blue, AVC green, AFC grey; the plants' short-run ATC
 * curves light orange, LAC blue; LMC orange-red over a blue LAC. Plum always means "you".
 * Notation as in the textbook's Chapter 6: wage w, rental rate r, isocost level C, LAC / LMC / LTC.
 * Figures 6.1, 6.2 and 6.8 use Maria's kitchen (q = sqrt(KL), w = 4, r = 1): costs there are in
 * hundreds of dollars, so C = 16 is $1,600.
 * 6.2 stacks two panels in one SVG (isoquants on top, total cost below): see stack(). */
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, G = Kit.G, K = Kit.K, snapTo = Kit.snapTo, seg = Kit.seg;
  var M = window.W6, PLUM = C.plum;
  var IQ = C.blue, IQT = C.tBlue, ISO = C.orange, ISOT = C.tOrange, OPT = C.green, OPTT = C.tGreen;
  var AXLK = { xtitle: 'Cooks L', ytitle: 'Oven-hours K' };
  var AXQ = { xtitle: 'q (output)', ytitle: '$ per unit' };
  var SRF = '#e3a995';   // the plants' ATC curves: the film's light orange

  function pt(x, y, dp) { return '(' + num(x, dp == null ? 2 : dp) + ', ' + num(y, dp == null ? 2 : dp) + ')'; }
  function pct(v) { return (v >= 0 ? '+' : '') + num(v * 100, 1) + '%'; }
  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) D.near(x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, ring: 70 }); }
  // nearest x on y = fn(x) to a pointer at data (X, Y), measured in pixels
  function nearX(S, fn, a, b, X, Y, ymax) {
    var top = ymax == null ? S.Y : ymax;
    var pts = G.sample(fn, a, b, 500).map(function (p) { return p && p[1] >= 0 && p[1] <= top ? p : null; });
    var n = G.nearest(X, Y, pts, (S.x1 - S.x0) / S.X, (S.y0 - S.y1) / S.Y);
    return n.x == null ? null : n.x;
  }
  // a line w L + v K = c inside a box [0, X] x [0, Y]: returns [[L, K], [L, K]] or null
  function isoSeg(w, v, c, X, Y) {
    var a = [0, c / v], b = [c / w, 0];
    if (a[1] > Y) a = [(c - v * Y) / w, Y];
    if (b[0] > X) b = [X, (c - w * X) / v];
    if (a[0] > X || b[1] > Y || a[0] < -1e-9 || b[1] < -1e-9) return null;
    return [a, b];
  }
  var CD = 'q = &radic;(KL)';
  // costs in hundreds of dollars (Maria's figures): 16 and "$1,600"
  function hc(v) { return num(v, 2); }
  function dol(v) { return '$' + String(Math.round(v * 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var fixed = Kit.fixed;
  function m2(v) { return (v < 0 ? '-$' : '$') + fixed(Math.abs(v), 2); }   // dollars, fixed 2 decimals (tags do not jitter)
  function lk(L, K, dp) { return 'L = ' + fixed(L, dp) + ', K = ' + fixed(K, dp); }
  // a handle (or a pull knob) is being dragged or keyed right now: hide the static label that repeats its number (week 2 busy())
  function busy(f, test) { var d = f.drag; return !!((d && d.kind === 'handle' && test(d.h)) || (f.kbd && f._kh && test(f._kh))); }
  function busyAny(f) { return busy(f, function (h) { return !h.tool; }); }
  /* Rule 3: a pullable isocost line wL + rK = C (the level is the cost). o: key, wv(f) -> [w, r],
   * TC(f) the answer's cost (range and start come from W6.isoPull, checked by verify.js), ray(f) -> [fx, fy] the knob's
   * starting direction as fractions of the box (default lower right, away from the K axis), X(f) / Y(f) the
   * input box, ty / iy for a stacked panel, when. Its knob tag reads "C = 16"; the line is clipped to the box. */
  function isoPullLine(o) {
    var rp = function (f) { var wv = o.wv(f); return M.isoPull(o.TC(f), wv[0], wv[1], o.X ? o.X(f) : f.dom.X, o.Y ? o.Y(f) : f.dom.Y); };
    return Kit.pull({ key: o.key || 'iso', name: 'C', active: true, when: o.when, ty: o.ty, iy: o.iy, X: o.X, Y: o.Y,
      label: function (f, L) { return 'C = ' + hc(L); },
      levelAt: function (f, x, y) { var wv = o.wv(f); return wv[0] * x + wv[1] * y; },
      pts: function (f, L) { var wv = o.wv(f), sg = isoSeg(wv[0], wv[1], L, o.X ? o.X(f) : f.dom.X, o.Y ? o.Y(f) : f.dom.Y); return sg ? [sg[0], sg[1]] : []; },
      ray: function (f) { var X = o.X ? o.X(f) : f.dom.X, Y = o.Y ? o.Y(f) : f.dom.Y, r = o.ray ? o.ray(f) : [0.85, 0.35]; return [r[0] * X, r[1] * Y]; },
      range: function (f) { var r = rp(f); return [r.lo, r.hi]; },
      start: function (f) { return rp(f).start; },
      step: function (f) { return rp(f).step; } });
  }
  // hover value on an input map: the cost of the bundle at prices (w, r) and the output it makes
  function costQ(w, r, L, K, Q) { return 'C = ' + fixed(w * L + r * K, 2) + (Q == null ? '' : ', q = ' + fixed(Q, 2)); }

  // a handle sliding along the isoquant K = q^2 / L; get / put read and write L
  function iqHandle(f, q, L, put, o) {
    o = o || {}; var S = f.S, lo = Math.max(0.2, q * q / (0.97 * S.Y)), hi = 0.97 * S.X, iq = function (x) { return q * q / x; };
    var st = o.ks || 0.05;
    return { x: L, y: iq(L), c: o.c || C.ink, step: o.step, active: o.active, onIq: true, tag: o.tag,
      set: function (f, X, Y) { var x = nearX(f.S, iq, lo, hi, X, Y); if (x != null) put(f, clamp(Math.round(x / 0.05) * 0.05, lo, hi)); },
      key: function (f, dx, dy) { put(f, clamp(Math.round((L + (dx - dy) * st * 2) / 0.05) * 0.05, lo, hi)); if (f.exploring) { f.ex.touched = true; f.resolve(); } } };
  }
  var KBD_IQ = 'Keyboard: arrow keys slide the point along the isoquant (Shift for bigger steps), Enter confirms.';

  /* =====================================================================
     6.1  Cost minimization
     ===================================================================== */
  // rule 3: the isocost line at the round's prices, pulled in until it just touches the isoquant
  var pull61 = isoPullLine({ wv: function (f) { return [f.p.w, f.p.r]; }, TC: function (f) { return f.sol.TC; },
    ray: function (f) { return f.sol.start < f.sol.L ? [0.85, 0.35] : [0.3, 0.85]; } });   // knob on the other side from the starting point
  // rule 1: the point on the isoquant shows its bundle and what it costs
  function tag61(L) { return function (f) { var K = f.p.q * f.p.q / L; return lk(L, K, 2) + '\n' + costQ(f.p.w, f.p.r, L, K); }; }
  var f61 = {
    key: 'f61', num: '6.1', book: 'Textbook Fig 6.2b, Examples 6.2 and 6.3', topic: 'Cost minimization', short: 'Cost minimization', model: M.costmin, axes: AXLK, aspect: 0.86,
    // rule 2: the cost of any bundle (and its output), the number a student would work out by hand
    hover: { snap: 0.1, value: function (f, x, y) { return costQ(f.p.w, f.p.r, x, y, Math.sqrt(x * y)); } },
    question: function (f) { return 'What is the cheapest way to make ' + num(f.p.q * 100) + ' meals (q = ' + num(f.p.q) + ')?'; },
    setup: function (f) {
      var p = f.p;
      return 'Maria\'s kitchen from Chapter 5: ' + CD + ', with L cooks, K oven-hours and q in hundreds of meals. A cook-day costs <b>w = ' + hc(p.w) + '</b> and an oven-hour rents for <b>r = ' + hc(p.r) + '</b>, in hundreds of dollars (' + dol(p.w) + ' and ' + dol(p.r) + '). Every bundle on the blue isoquant makes q = ' + num(p.q) +
        '; an isocost line wL + rK = C has slope -w/r = <b>-' + num(p.w / p.r, 2) + '</b>. Point at any bundle to see what it costs, and pull the dashed isocost line by its knob to try other cost levels.';
    },
    steps: [{ kind: 'drag', label: 'The cheapest bundle', prompt: 'Pull the dashed isocost in until it just touches the isoquant, then slide the plum point along the isoquant to that bundle, the one that makes the output at the lowest total cost.',
      check: function (f) { return Math.abs(f.g.L - f.sol.start) > 0.04 ? true : 'Slide the plum point along the isoquant first.'; } }],
    kbdHint: KBD_IQ + ' Space switches to the dashed isocost; then the arrows change its cost.',
    initGuess: function (f) { return { L: f.sol.start }; },
    handles: function (f, S) {
      if (f.predicting) return [iqHandle(f, f.p.q, f.g.L, function (f, L) { f.g.L = L; }, { c: PLUM, step: 0, active: !f.done[0], tag: tag61(f.g.L) }), pull61.handle(f, S)].filter(Boolean);
      if (f.exploring) return [iqHandle(f, f.p.q, f.ex.L, function (f, L) { f.ex.L = L; }, { active: true, tag: tag61(f.ex.L) })];
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, q = p.q, iq = function (x) { return q * q / x; };
      D.fn(iq, 0.05, S.X, { c: IQ, w: 5, pr: b });
      if (b > 0.9) D.curveLabel('isoquant q = ' + num(q), iq, [0.86, 0.78, 0.93, 0.7], { c: IQT });
      if (f.predicting) {
        var gK = iq(g.L);
        pull61.render(f, S, D);
        D.drop(g.L, gK, { c: PLUM, op: 0.5 });
        if (!busyAny(f)) D.near(g.L, gK, pt(g.L, gK, 2), { c: PLUM, d: 22, size: S.ls });
        return;
      }
      var sw = f.t('sweep'), tp = f.t('tan'), yc = f.t('yours');
      // the isocost family: lines too cheap to reach the isoquant, then the one that just touches it
      if (sw > 0) {
        [0.6, 0.8].forEach(function (m, i) {
          var sg = isoSeg(p.w, p.r, s.TC * m, S.X, S.Y), op = seg(sw, 0.25 * i, 0.25 * i + 0.3);
          if (sg && op > 0 && !f.exploring) {
            D.line(sg[0][0], sg[0][1], sg[1][0], sg[1][1], { c: C.grey, w: 2.5, op: op, layer: 'under' });
            if (sw > 0.9 && i === 0) D.label('C = ' + hc(s.TC * m) + ': too little', D.around(lerp(sg[0][0], sg[1][0], 0.82), lerp(sg[0][1], sg[1][1], 0.82), 8).slice(4, 8), { c: C.soft, size: S.ss, op: tp });
          }
        });
        var cNow = f.revealing ? Math.round(lerp(0.5, 1, sw) * s.TC) : s.TC;
        if (f.revealing && sw >= 1) cNow = s.TC;
        var sn = isoSeg(p.w, p.r, cNow, S.X, S.Y);
        if (sn) D.line(sn[0][0], sn[0][1], sn[1][0], sn[1][1], { c: ISO, w: 4.5 });
        if (sn && f.revealing && sw < 1) D.label('C = ' + hc(cNow), [{ x: S.x(sn[0][0]) + 10, y: S.y(sn[0][1]) + 6, anchor: 'start' }], { c: ISOT, fixed: true, prio: 0 });
      }
      if (f.ghostOn()) {
        var gk = iq(g.L); D.ghost(g.L, gk, { op: f.gOp() }); youTag(f, D, g.L, gk);
        if (yc > 0) {
          var gc = M.costmin.cost(p, g.L), sy = isoSeg(p.w, p.r, gc, S.X, S.Y);
          if (sy && gc > s.TC * 1.005) {
            D.line(sy[0][0], sy[0][1], sy[1][0], sy[1][1], { c: PLUM, w: 3, dash: '6 6', op: yc * f.gOp(), layer: 'under' });
            D.label('your bundle costs ' + hc(gc), D.around(lerp(sy[0][0], sy[1][0], 0.75), lerp(sy[0][1], sy[1][1], 0.75), 10).slice(0, 4), { c: PLUM, size: S.ss, op: yc * f.gOp() });
          }
        }
      }
      if (tp > 0) {
        D.drop(s.L, s.K, { pr: tp });
        D.dot(s.L, s.K, { c: OPT, r: 11, pr: tp });
        D.near(s.L, s.K, 'A: L* = ' + num(s.L, 2) + ', K* = ' + num(s.K, 2), { c: OPTT, op: tp, d: 22, prio: 0, ring: 100 });
        // B = (q, q): same output, dearer (Example 6.3)
        if (p.q <= 0.95 * S.X && p.q <= 0.95 * S.Y && Math.abs(p.q - s.L) > 0.3) { D.dot(p.q, p.q, { c: C.grey, r: 7, pr: tp }); D.near(p.q, p.q, 'B costs ' + hc(s.TCB), { c: C.soft, op: tp, d: 16, size: S.ss, ring: 80 }); }
        var sl = isoSeg(p.w, p.r, s.TC, S.X, S.Y);
        if (sl) D.label('C = ' + hc(s.TC), [{ x: S.x(sl[0][0]) + 10, y: S.y(sl[0][1]) + 6, anchor: 'start' }, { x: S.x(sl[0][0]) + 10, y: S.y(sl[0][1]) + 30, anchor: 'start' }], { c: ISOT, op: tp, prio: 0 });
      }
      if (f.exploring) {
        var L = f.ex.L, Kx = iq(L), cx = M.costmin.cost(p, L), se = isoSeg(p.w, p.r, cx, S.X, S.Y);
        if (se && cx > s.TC * 1.002) D.line(se[0][0], se[0][1], se[1][0], se[1][1], { c: C.soft, w: 2.5, dash: '6 6', layer: 'under' });
        D.drop(L, Kx, {});
        if (Math.abs(L - s.L) > 0.06 && !f.ghostOn() && !busyAny(f)) D.near(L, Kx, 'C = ' + hc(cx), { c: C.ink, d: 22, prio: 0, ring: 90 });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['sweep', 300, 1800], ['tan', 2000, 600], ['yours', 2400, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, gK = p.q * p.q / g.L, gc = M.costmin.cost(p, g.L);
      var mine = !f.skipped && gc > s.TC * 1.005 ? ' Your bundle costs ' + hc(gc) + ', ' + num((gc / s.TC - 1) * 100, 1) + '% more: there MP<sub>L</sub>/MP<sub>K</sub> = K/L = ' + num(gK / g.L, 2) + ', ' + (gK / g.L > p.w / p.r ? 'is above' : 'is below') + ' w/r, so trading ' + (gK / g.L > p.w / p.r ? 'capital for labor' : 'labor for capital') + ' would make the same output for less.' : '';
      return {
        rows: [['Cooks L', num(g.L, 2), num(s.L, 2)], ['Oven-hours K', num(gK, 2), num(s.K, 2)], ['Cost C', hc(gc), hc(s.TC) + ' (' + dol(s.TC) + ')']],
        why: 'The cheapest bundle is where the isocost line just touches the isoquant: MP<sub>L</sub>/MP<sub>K</sub> = w/r (equivalently |MRTS| = w/r). For ' + CD + ', MP<sub>L</sub>/MP<sub>K</sub> = K/L, so K/L = ' + num(p.w) + '/' + num(p.r) + ' = ' + num(p.w / p.r, 2) +
          '. With &radic;(KL) = ' + num(p.q) + ' that gives L* = q&radic;(r/w) = <b>' + num(s.L, 2) + '</b> and K* = <b>' + num(s.K, 2) + '</b>, so C = ' + hc(p.w) + ' &times; ' + num(s.L, 2) + ' + ' + hc(p.r) + ' &times; ' + num(s.K, 2) + ' = <b>' + hc(s.TC) + '</b> (' + dol(s.TC) + '). Bundle B = (' + num(p.q) + ', ' + num(p.q) + ') makes the same output for ' + hc(s.TCB) + ' (Example 6.3).' + mine
      };
    },
    explore: {
      init: function (f) { f.ex.L = Math.round(f.g.L / 0.05) * 0.05; },
      hint: 'Drag the black point along the isoquant: the dashed isocost through it always costs more than the orange one. Then change the input prices (hundreds of dollars) and watch the cheapest bundle move.',
      controls: function (f) {
        return [
          { kind: 'stepper', label: 'Wage w', get: function (f) { return f.p.w; }, set: function (f, v) { f.p.w = v; }, step: 1, get min() { return M.costmin.wRange(f.p, f.dom.X, f.dom.Y)[0]; }, get max() { return M.costmin.wRange(f.p, f.dom.X, f.dom.Y)[1]; }, fmt: hc, dur: 400 },
          { kind: 'stepper', label: 'Rental rate r', get: function (f) { return f.p.r; }, set: function (f, v) { f.p.r = v; }, step: 1, get min() { return M.costmin.rRange(f.p, f.dom.X, f.dom.Y)[0]; }, get max() { return M.costmin.rRange(f.p, f.dom.X, f.dom.Y)[1]; }, fmt: hc, dur: 400 }
        ];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, L = f.ex.L, Kx = p.q * p.q / L, c = M.costmin.cost(p, L);
        return 'Cheapest: L* = <b>' + num(s.L, 2) + '</b>, K* = <b>' + num(s.K, 2) + '</b>, C = <b class="c-green">' + hc(s.TC) + '</b> (w/r = ' + num(p.w / p.r, 2) + ', so K = ' + num(p.w / p.r, 2) + 'L). Your black point ' + pt(L, Kx, 2) + ' costs <b>' + hc(c) + '</b>' +
          (c > s.TC * 1.002 ? ', ' + hc(c - s.TC) + ' more.' : ', the minimum.');
      }
    }
  };

  /* =====================================================================
     6.2  From isoquants to the total cost curve (two stacked panels)
     ===================================================================== */
  // The kit's data space is 0..100 in y. Top panel (K) on [tl, 100], bottom panel (TC) on [0, bh], a gap
  // between for the top panel's L ticks. One x scale: L in the top panel, q in the bottom one.
  function stack(f, S) {
    var d = f.dom, ph = S.y0 - S.y1, gap = (S.narrow ? 74 : 82) / ph * 100, bh = (100 - gap) * 0.44, tl = bh + gap;
    return { gap: gap, bh: bh, tl: tl,
      ty: function (y) { return tl + y / d.Yt * (100 - tl); },
      by: function (p) { return p / d.P * bh; },
      iy: function (Y) { return (Y - tl) / (100 - tl) * d.Yt; },
      ip: function (Y) { return Y / bh * d.P; } };
  }
  function stackAxes(f, S, D, T) {
    var d = f.dom, fs = S.narrow ? 15 : 16, ts = S.narrow ? 16 : 17, s = '', v, yb = S.y(T.tl), yt = S.y(T.bh);
    var tick = function (x1, y1, x2, y2) { return K.pline(x1, y1, x2, y2, { c: C.soft, w: 2, cap: 'butt' }); };
    var lab = function (x, y, t, a) { return K.text(x, y, t, { size: fs, weight: 500, c: C.soft, anchor: a, hw: 5 }); };
    s += '<rect x="' + (S.x0 - 5) + '" y="' + (yb + 2).toFixed(1) + '" width="10" height="' + Math.max(0, yt - yb - 8).toFixed(1) + '" fill="' + C.paper + '"/>';
    s += K.pline(S.x0, yb, S.x1 + 4, yb, { c: C.ink, w: 2.5, cap: 'square' });
    for (v = d.xs; v <= d.X + 1e-9; v += d.xs) { var x = S.x(v); s += tick(x, yb, x, yb + 6) + lab(x, yb + 25, num(v, 2), 'middle'); }
    s += lab(S.x0 - 8, yb + 22, '0', 'end');
    for (v = d.yts; v <= d.Yt + 1e-9; v += d.yts) { var y = S.y(T.ty(v)); s += tick(S.x0 - 6, y, S.x0, y) + lab(S.x0 - 10, y + 5.5, num(v, 2), 'end'); }
    for (v = d.ps; v <= d.P + 1e-9; v += d.ps) { var y2 = S.y(T.by(v)); s += tick(S.x0 - 6, y2, S.x0, y2) + lab(S.x0 - 10, y2 + 5.5, num(v, 2), 'end'); }
    s += K.text(S.x1, yb + 50, 'Cooks L', { size: ts, weight: 600, c: C.soft, anchor: 'end', halo: false });
    s += K.text(4, yt - 18, 'TC', { size: ts, weight: 600, c: C.soft, anchor: 'start', halo: false });
    D.L.rect(S.x0 - 4, yb, S.x1 - S.x0 + 8, 30); D.L.rect(S.x1 - 120, yb + 30, 124, 26); D.L.rect(0, yt - 40, 120, 30);
    D.add('over', s);
  }
  // an isoquant of the chosen form, as data points in the top panel (K above the panel becomes a gap)
  // cd: q = sqrt(KL); subs: q = 2K + L; comp: q = min(K, 2L) (Chapter 5, Fig 5.3)
  function iqPts(p, q, T, X, Yt) {
    var pts = [];
    if (p.form === 'cd') { for (var i = 0; i <= 160; i++) { var L = q * q / Yt + (X - q * q / Yt) * i / 160, Kk = q * q / L; pts.push(Kk <= Yt + 1e-9 ? [L, T.ty(Kk)] : null); } }
    else if (p.form === 'subs') { var L0 = Math.max(0, q - 2 * Yt), L1 = Math.min(q, X); pts.push([L0, T.ty((q - L0) / 2)]); pts.push([L1, T.ty((q - L1) / 2)]); }
    else { pts.push([q / 2, T.ty(Yt)]); pts.push([q / 2, T.ty(Math.min(q, Yt))]); if (q <= Yt) pts.push([X, T.ty(q)]); }
    return pts;
  }
  function formName(form) { return form === 'cd' ? CD : form === 'subs' ? 'q = 2K + L (perfect substitutes)' : 'q = min(K, 2L) (fixed proportions)'; }
  function formSvg(form) { return form === 'cd' ? 'q = √(KL)' : form === 'subs' ? 'q = 2K + L' : 'q = min(K, 2L)'; }
  function tcEq(p) { return 'TC = ' + num(M.deriv.slope(p), 2) + 'q'; }
  function placeTop(f, X, Y) {
    var T = stack(f, f.S), d = f.dom;
    if (Y < T.tl - 1.5) return;   // a tap in the cost panel does nothing in this step
    f.g.b = { x: clamp(snapTo(X, 0.1), 0, d.X), y: clamp(snapTo(T.iy(Y), 0.1), 0, d.Yt) };
  }
  // Rule 1 / 2 in the stacked frame: map frame units back to each panel's numbers. Top panel: L and K
  // (and, on hover, the bundle's cost and output); bottom panel: q and TC; the gap between: nothing.
  function at62(f, y) { var T = stack(f, f.S); return y >= T.tl - 0.5 ? 'top' : y <= T.bh + 0.5 ? 'bot' : null; }
  function coords62(f, x, y, o) {
    var T = stack(f, f.S), d = f.dom, where = at62(f, y); o = o || {};
    if (where === 'top') { var K = clamp(snapTo(T.iy(y), 0.1), 0, d.Yt); return o.only === 'x' ? 'L = ' + fixed(x, 1) : o.only === 'y' ? 'K = ' + fixed(K, 1) : lk(x, K, 1); }
    if (where === 'bot') { var tc = clamp(snapTo(T.ip(y), 0.5), 0, d.P); return o.only === 'x' ? 'q = ' + fixed(x, 1) : o.only === 'y' ? 'TC = ' + m2(tc) : 'q = ' + fixed(x, 1) + ', TC = ' + m2(tc); }
    return null;
  }
  // rule 3: the isocost at the round's prices in the top panel (input units, mapped with ty / iy)
  var pull62 = isoPullLine({ wv: function (f) { return [f.p.w, f.p.r]; }, TC: function (f) { return f.sol.TC; },
    X: function (f) { return f.dom.X; }, Y: function (f) { return f.dom.Yt; },
    ty: function (f, y) { return stack(f, f.S).ty(y); }, iy: function (f, Y) { return stack(f, f.S).iy(Y); } });
  var f62 = {
    coords: coords62,
    // the guides stop at the hovered panel's own axes (the top panel's L axis sits at frame y = tl)
    hover: { snap: { x: 0.1, y: 0.01 }, guides: function (f, x, y) { return { x: 0, y: at62(f, y) === 'top' ? stack(f, f.S).tl : 0 }; }, text: function (f, x, y) {
      var c = coords62(f, x, y); if (!c) return null;
      if (at62(f, y) !== 'top') return c;
      var T = stack(f, f.S), K = clamp(snapTo(T.iy(y), 0.1), 0, f.dom.Yt);
      return c + '\n' + costQ(f.p.w, f.p.r, x, K, M.deriv.Q(f.p, x, K));
    } },
    key: 'f62', num: '6.2', book: 'Textbook Fig 6.3, Example 6.4', topic: 'From isoquants to total cost', short: 'Isoquants to TC', model: M.deriv, axes: { xtitle: 'q (hundreds of meals)', ytitle: 'Oven-hours K' },
    aspect: 1.1, maxH: 820, narrowAspect: 1.8,
    question: function (f) { return 'What is the cheapest way to make q = ' + num(f.p.q0) + ' (' + num(f.p.q0 * 100) + ' meals), and what does it cost?'; },
    setup: function (f) {
      var p = f.p, lv = M.deriv.levels(p);
      return 'Production is <b>' + formName(p.form) + '</b>. Wage <b>w = ' + hc(p.w) + '</b>, rental rate <b>r = ' + hc(p.r) + '</b>, in hundreds of dollars. Top: the isoquants for q = ' + lv.join(', ').replace(/, (\d+)$/, ' and $1') + ' (point at a bundle to see its cost); pull the dashed isocost line by its knob to try cost levels. Bottom: total cost against output, still empty.';
    },
    steps: [
      { kind: 'place', label: function (f) { return 'Cheapest bundle for q = ' + num(f.p.q0); }, prompt: function (f) { return 'Pull the dashed isocost in until it just touches the q = ' + num(f.p.q0) + ' isoquant, then tap that bundle (top panel). Drag it to adjust.'; },
        place: placeTop, kstart: function (f) { var T = stack(f, f.S); return { x: f.dom.X * 0.5, y: T.ty(f.dom.Yt * 0.6) }; },
        check: function (f) { return !!f.g.b; } },
      { kind: 'drag', label: 'Its total cost', prompt: function (f) { return 'Drag the plum point in the cost panel up to the total cost of making ' + num(f.p.q0) + ' units.'; },
        check: function (f) { return f.g.mt ? true : 'Drag the point to your total cost first.'; } }
    ],
    kbdHint: 'Keyboard: Enter drops the bundle, arrow keys move it, Enter confirms (Space switches to the dashed isocost, whose cost the arrows then change); then up and down arrows move the cost point, Enter confirms.',
    initGuess: function (f) { return { b: null, tc: Math.round(f.dom.P * 0.12 * 2) / 2, mt: false }; },
    handles: function (f, S) {
      var T = stack(f, S), g = f.g, hs = [];
      if (f.predicting) {
        var tcH = { x: f.p.q0, y: T.by(g.tc), c: PLUM, grip: 'v', step: 1, tcH: true, tag: function (f) { return 'q = ' + num(f.p.q0) + ', TC = ' + fixed(f.g.tc, 1); }, active: f.cur === 1, kstep: { x: 0, y: 0.5 * T.bh / f.dom.P },
          hit: function (pt) { return Math.abs(pt.x - S.x(f.p.q0)) < 30 && pt.y > S.y(T.bh) - 20 ? Math.abs(pt.y - S.y(T.by(g.tc))) : 1e9; },
          set: function (f, X, Y) { f.g.tc = clamp(Math.round(T.ip(clamp(Y, 0, T.bh)) * 2) / 2, 0, f.dom.P); f.g.mt = true; } };
        var bH = g.b ? { x: g.b.x, y: T.ty(g.b.y), c: PLUM, step: 0, bH: true, tag: function (f) { var b = f.g.b; return lk(b.x, b.y, 1) + '\n' + costQ(f.p.w, f.p.r, b.x, b.y, M.deriv.Q(f.p, b.x, b.y)); }, active: f.cur === 0, kstep: { x: 0.1, y: 0.1 * (100 - T.tl) / f.dom.Yt }, noAutoDone: true, set: function (f, X, Y) { placeTop(f, X, Math.max(Y, T.tl)); } } : null;
        // keyboard: the current step's handle first (kit focus quirk, see NOTES)
        if (f.cur >= 1 || f.done[1]) hs.push(tcH);
        if (bH) { if (f.cur === 0) hs.unshift(bH); else hs.push(bH); }
        var pk = pull62.handle(f, S); if (pk) hs.push(pk);
        return hs;
      }
      if (f.exploring) {
        var c = M.deriv.slope(f.p);
        var qhi = Math.min(Math.floor(f.dom.X * 0.95 * 2) / 2, Math.floor(f.dom.P / c * 0.95 * 2) / 2);
        return [{ x: f.ex.q, y: T.by(c * f.ex.q), c: C.ink, active: true, kstep: { x: 0.5, y: 0 }, tag: function (f) { var be = M.deriv.bundle(f.p, f.ex.q); return 'q = ' + fixed(f.ex.q, 1) + ', TC = ' + fixed(be.TC, 2) + '\n' + (be.tie ? 'any 2K + L = ' + num(f.ex.q, 2) : lk(be.L, be.K, 2)); },
          hit: function (pt) { return pt.y > S.y(T.bh) - 24 ? Math.hypot(pt.x - S.x(f.ex.q), pt.y - S.y(T.by(c * f.ex.q))) : 1e9; },
          set: function (f, X) { f.ex.q = clamp(Math.round(X * 2) / 2, 0.5, qhi); },
          key: function (f, dx, dy) { f.ex.q = clamp(f.ex.q + 0.5 * (dx || dy), 0.5, qhi); f.ex.touched = true; } }];
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, d = f.dom, T = stack(f, S), ty = T.ty, by = T.by, c = M.deriv.slope(p);
      stackAxes(f, S, D, T);
      // top panel: the isoquants for q0, 2 q0 and 3 q0 (Fig 6.3: 4, 8, 12), the question's one bold; Explore adds the dragged output's
      var lvls = M.deriv.levels(p).slice();
      if (f.exploring && f.ex.q != null && lvls.indexOf(f.ex.q) < 0) lvls.push(f.ex.q);
      for (var li = 0; li < lvls.length; li++) {
        var q = lvls[li], main = q === p.q0 && !f.exploring, ex = f.exploring && Math.abs(q - f.ex.q) < 1e-9;
        D.path(iqPts(p, q, T, d.X, d.Yt), { c: IQ, w: main || ex ? 5 : 2.5, op: main || ex ? 1 : 0.4, pr: b });
        if (b > 0.9) {
          var lp = p.form === 'cd' ? [Math.min(d.X * 0.9, q * q / (d.Yt * 0.12)), null] : p.form === 'subs' ? [Math.min(q * 0.5, d.X * 0.9), null] : [Math.min(d.X * 0.92, q / 2 + 0.6 * (d.X - q / 2)), null];
          lp[1] = p.form === 'cd' ? q * q / lp[0] : p.form === 'subs' ? (q - lp[0]) / 2 : q;
          if (lp[1] <= d.Yt && lp[0] <= d.X) D.label('q = ' + q, D.around(lp[0], ty(lp[1]), 6).slice(0, 4), { c: IQT, size: main ? S.ls : S.ss, op: main ? 1 : 0.8, ring: 40 });
        }
      }
      if (b > 0.9) D.label(formSvg(p.form), [{ x: S.x1 - 6, y: S.y(100) + 8, anchor: 'end' }], { c: C.ink, fixed: true, prio: 0, size: S.ss });
      if (f.ghostOn()) {
        if (g.b) { D.ghost(g.b.x, ty(g.b.y), { op: f.gOp() }); youTag(f, D, g.b.x, ty(g.b.y)); }
        D.ghost(p.q0, by(g.tc), { op: f.gOp() });
      }
      if (f.ex.q != null && f.exploring) {
        var be = M.deriv.bundle(p, f.ex.q), sg = isoSeg(p.w, p.r, be.TC, d.X, d.Yt);
        if (sg) D.line(sg[0][0], ty(sg[0][1]), sg[1][0], ty(sg[1][1]), { c: ISO, w: 3.5 });
        if (be.A[0] !== be.B[0] || be.A[1] !== be.B[1]) D.line(be.A[0], ty(be.A[1]), be.B[0], ty(be.B[1]), { c: OPT, w: 7, op: 0.7 });
        else D.dot(be.L, ty(be.K), { c: OPT, r: 10 });
        D.near(be.L, ty(be.K), 'L = ' + num(be.L, 2) + ', K = ' + num(be.K, 2), { c: OPTT, d: 20, prio: 0, size: S.ss, ring: 110 });
        D.line(0, 0, d.X, by(c * d.X), { c: OPT, w: 4.5 });
        D.line(f.ex.q, 0, f.ex.q, by(be.TC), { c: C.soft, w: 2, dash: '4 5', layer: 'under' });
        if (!busyAny(f)) D.near(f.ex.q, by(be.TC), 'TC = ' + hc(be.TC), { c: OPTT, d: 22, prio: 0, ring: 100 });
        D.label(tcEq(p), [{ x: S.x0 + 14, y: S.y(T.bh) + 10, anchor: 'start' }], { c: OPTT, fixed: true, prio: 0, size: S.ls });
        return;
      }
      if (f.predicting) {
        pull62.render(f, S, D);
        if (g.b && !busy(f, function (h) { return h.bH; }) && !(f.drag && f.drag.kind === 'place')) { D.near(g.b.x, ty(g.b.y), pt(g.b.x, g.b.y, 1), { c: PLUM, d: 22, size: S.ss, ring: 70 }); }
        if (f.cur >= 1 || f.done[1]) {
          D.line(p.q0, 0, p.q0, by(g.tc), { c: PLUM, w: 2.5, dash: '4 5', op: 0.6, layer: 'under' });
          if (!busy(f, function (h) { return h.tcH; })) D.near(p.q0, by(g.tc), 'q = ' + num(p.q0) + ': ' + hc(g.tc), { c: PLUM, d: 22, size: S.ls });
        }
        return;
      }
      var iso = f.t('iso'), bp = f.t('pt'), dr = f.t('drop'), bu = f.t('build'), eq = f.t('eq');
      if (iso > 0) {
        var cNow = f.revealing && iso < 1 ? lerp(0.45, 1, iso) * s.TC : s.TC, si = isoSeg(p.w, p.r, cNow, d.X, d.Yt);
        if (si) D.line(si[0][0], ty(si[0][1]), si[1][0], ty(si[1][1]), { c: ISO, w: 4 });
        if (si && iso >= 1) D.label('isocost C = ' + hc(s.TC), D.around(lerp(si[0][0], si[1][0], 0.2), ty(lerp(si[0][1], si[1][1], 0.2)), 10).slice(0, 4), { c: ISOT, size: S.ss, prio: 0, ring: 60 });
      }
      if (bp > 0) {
        if (s.tie) D.line(s.A[0], ty(s.A[1]), s.B[0], ty(s.B[1]), { c: OPT, w: 8, op: 0.75 * bp });
        D.dot(s.L, ty(s.K), { c: OPT, r: 11, pr: bp });
        D.near(s.L, ty(s.K), (s.tie ? 'any point, e.g. ' : '') + pt(s.L, s.K, 2), { c: OPTT, op: bp, d: 22, prio: 0, ring: 100 });
      }
      if (dr > 0) {
        D.line(p.q0, 0, p.q0, by(s.TC) * dr, { c: C.soft, w: 2, dash: '4 5', layer: 'under' });
        D.dot(p.q0, by(s.TC), { c: OPT, r: 11, pr: seg(dr, 0.4, 1) });
        if (dr > 0.6) D.near(p.q0, by(s.TC), 'TC(' + num(p.q0) + ') = ' + hc(s.TC), { c: OPTT, op: seg(dr, 0.6, 1), d: 22, prio: 0, ring: 100 });
      }
      if (bu > 0) {
        var qs = M.deriv.QS(p), n = Math.min(qs.length, Math.floor(bu * qs.length + 1e-9)), path = [];
        for (var i = 0; i < n; i++) {
          var bq = M.deriv.bundle(p, qs[i]);
          if (Math.abs(qs[i] - p.q0) > 1e-9) { D.dot(bq.L, ty(bq.K), { c: OPT, r: 6 }); D.dot(qs[i], by(bq.TC), { c: OPT, r: 7 }); }
          path.push([bq.L, ty(bq.K)]);
        }
        if (path.length > 1 && !s.tie) D.path([[0, ty(0)]].concat(path), { c: OPT, w: 2.5, dash: '5 6', op: 0.8, reg: false });
        if (eq > 0) D.line(0, 0, Math.min(d.X, d.P / c), by(Math.min(c * d.X, d.P)), { c: OPT, w: 4.5, pr: eq });
        if (eq > 0.8) D.label(tcEq(p), [{ x: S.x0 + 14, y: S.y(T.bh) + 10, anchor: 'start' }], { c: OPTT, fixed: true, prio: 0, size: S.ls, op: seg(eq, 0.8, 1) });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['iso', 300, 1200], ['pt', 1400, 500], ['drop', 1800, 800], ['build', 2700, 1500, 'linear'], ['eq', 4200, 700]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, gb = g.b || { x: NaN, y: NaN };
      var how = p.form === 'cd' ? 'Cost is lowest where the isocost line is tangent to the isoquant: MP<sub>L</sub>/MP<sub>K</sub> = K/L = w/r = ' + num(p.w / p.r, 2) + ', so L = ' + num(p.q0) + '&radic;(r/w) = ' + num(s.L, 2) + ' and K = ' + num(s.K, 2) + '.' :
        p.form === 'subs' ? (s.tie ? 'An oven-hour does the work of two cooks and costs exactly twice as much, so every bundle on the isoquant costs the same: any point on it is cheapest.' : 'An oven-hour does the work of two cooks, so per unit of output labor costs w = ' + hc(p.w) + ' and capital r/2 = ' + hc(p.r / 2) + '; the firm uses only the cheaper one, ' + (p.w < p.r / 2 ? 'labor' : 'capital') + ': a corner solution.') :
        'The inputs only work in the ratio K = 2L, so the cheapest bundle is the corner of the L-shaped isoquant, L = ' + num(p.q0 / 2, 2) + ', K = ' + num(p.q0) + '; extra of either input adds nothing.';
      var lv = M.deriv.levels(p), b2 = M.deriv.bundle(p, lv[1]), b3 = M.deriv.bundle(p, lv[2]);
      return {
        rows: [['Bundle (L, K)', g.b ? pt(gb.x, gb.y, 1) : '', s.tie ? 'any with 2K + L = ' + num(p.q0) : pt(s.L, s.K, 2)], ['Total cost of q = ' + num(p.q0), hc(g.tc), hc(s.TC)], ['TC curve', '', tcEq(p)]],
        why: how + ' Its cost is wL + rK = ' + hc(p.w) + ' &times; ' + num(s.L, 2) + ' + ' + hc(p.r) + ' &times; ' + num(s.K, 2) + ' = <b>' + hc(s.TC) + '</b> (' + dol(s.TC) + ').' +
          (p.form === 'cd' ? ' At q = ' + num(lv[1]) + ' and ' + num(lv[2]) + ' the cheapest bundles are ' + pt(b2.L, b2.K, 2) + ' and ' + pt(b3.L, b3.K, 2) + ', all on the expansion path K = ' + num(p.w / p.r, 2) + 'L, costing ' + hc(b2.TC) + ' and ' + hc(b3.TC) + '.' : '') +
          ' Reading the cost at every output traces the total cost function; with constant returns and no fixed cost it is a straight line, <b>' + tcEq(p) + '</b>' + (p.form === 'cd' && p.w === 4 && p.r === 1 ? ' (textbook Fig 6.3, Example 6.4)' : '') + '.'
      };
    },
    explore: {
      init: function (f) { f.ex.q = f.p.q0; },
      hint: 'Drag the black point along the TC line (or use the arrow keys): the top panel shows the isoquant and the cheapest bundle for that output. Switch to Chapter 5\'s other two technologies to compare.',
      controls: [{ kind: 'seg', label: 'Production function', options: [['cd', '&radic;(KL)'], ['subs', '2K + L'], ['comp', 'min(K, 2L)']],
        get: function (f) { return f.p.form; }, set: function (f, v) { f.p.form = v; f.dom = M.deriv.domain(f.p); } }],
      readout: function (f) {
        var p = f.p, q = f.ex.q, be = M.deriv.bundle(p, q);
        return 'q = ' + num(q, 2) + ': cheapest bundle ' + (be.tie ? 'any with 2K + L = ' + num(q, 2) : 'L = <b>' + num(be.L, 2) + '</b>, K = <b>' + num(be.K, 2) + '</b>') + ', TC = ' + hc(p.w) + ' &times; ' + num(be.L, 2) + ' + ' + hc(p.r) + ' &times; ' + num(be.K, 2) + ' = <b class="c-green">' + hc(be.TC) + '</b> (' + dol(be.TC) + '). ' + Kit.rich(tcEq(p)) + '.';
      }
    }
  };

  /* =====================================================================
     6.5  Short-run cost curves: the textbook's benchmark firm (Fig 6.4)
     ===================================================================== */
  var SMC = C.orange, SMCT = C.tOrange, ATC = C.blue, ATCT = C.tBlue, AVC = C.green, AVCT = C.tGreen, AFC = C.soft;
  var SR = M.srcost, smc = function (q) { return SR.SMC(q); }, avc = function (q) { return SR.AVC(q); };
  var f65 = {
    key: 'f65', num: '6.4', book: 'Textbook Fig 6.4', topic: 'Short-run cost curves', short: 'SR cost curves', model: M.srcost, aspect: 0.8,
    axes: { xtitle: 'q (output)', ytitle: '$ per unit', xname: 'q', yname: 'ATC' },   // the placed point is the new ATC minimum: 'q = 5.0, ATC = $45.00'
    // rule 2: the drawn curves' values at the pointer's q (the curves on screen, so the old TFC while predicting: no leak)
    hover: { snap: { x: 0.1, y: 0.1 }, text: function (f, x) { var F = f.exploring ? f.p.F1 : f.p.F0; return 'q = ' + fixed(x, 1) + (x > 0 ? '\nATC ' + m2(SR.ATC(F, x)) + ', SMC ' + m2(SR.SMC(x)) + (f.S.narrow ? '\n' : ', ') + 'AVC ' + m2(SR.AVC(x)) + ', AFC ' + m2(SR.AFC(F, x)) : ''); } },
    question: function (f) { return 'Total fixed cost ' + (f.p.F1 > f.p.F0 ? 'rises' : 'falls') + ' from ' + money(f.p.F0) + ' to ' + money(f.p.F1) + '. Where is the new minimum of ATC?'; },
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'This is the textbook\'s benchmark firm (its Fig 6.4): <b>STC = TFC + 10q - 4q<sup>2</sup> + q<sup>3</sup></b>, so AVC = 10 - 4q + q<sup>2</sup>, SMC = 10 - 8q + 3q<sup>2</sup>, AFC = TFC/q and ATC = AVC + AFC. Right now TFC = ' + money(p.F0) +
        ': AVC bottoms out at $6 (q = 2) and ATC at <b>' + money(s.a0) + '</b> (q = ' + num(s.q0, 2) + ').';
    },
    steps: [{ kind: 'place', key: 'pt', snap: 0.1, label: 'The new minimum of ATC', prompt: 'Tap where the lowest point of the new ATC curve will be. Drag it to adjust.',
      kstart: function (f) { return { x: f.sol.q0, y: f.sol.a0 }; },
      check: function (f) { return f.g.pt && Math.hypot(f.g.pt.x - f.sol.q0, f.g.pt.y - f.sol.a0) < 0.2 ? 'That is the old minimum. Where does it go?' : true; } }],
    initGuess: function () { return { pt: null }; },
    handles: function (f, S) {
      if (!f.exploring) return [];
      var q = SR.qstar(f.p.F1);
      return [{ x: q, y: SR.SMC(q), c: C.blue, active: true, tag: function (f) { var q = SR.qstar(f.p.F1); return 'TFC = ' + m2(f.p.F1) + '\nmin ATC ' + m2(SR.SMC(q)) + ' at q = ' + fixed(q, 1); },
        set: function (f, X, Y) { var x = nearX(f.S, smc, 2.5, 5.5, X, Y); if (x != null) f.p.F1 = SR.Fq(clamp(Math.round(x * 10) / 10, 2.5, 5.5)); },
        key: function (f, dx, dy) { f.p.F1 = SR.Fq(clamp(Math.round((SR.qstar(f.p.F1) + 0.1 * (dx + dy)) * 10) / 10, 2.5, 5.5)); f.ex.touched = true; f.resolve(); } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, mv = f.t('move'), lb = f.t('lab');
      var F = f.predicting ? p.F0 : f.exploring ? p.F1 : lerp(p.F0, p.F1, mv);
      var lo = 0.2, atc = function (q) { return SR.ATC(F, q); };
      // AFC and ATC at the current TFC; the old ATC stays as a faint dashed ghost once it moves
      if (!f.predicting && mv > 0) D.fn(function (q) { return SR.ATC(p.F0, q); }, lo, S.X, { c: ATC, w: 2.5, dash: '6 7', op: 0.45, layer: 'under', reg: false });
      D.fn(function (q) { return SR.AFC(F, q); }, lo, S.X, { c: AFC, w: 3, dash: '7 6', pr: b });
      D.fn(avc, 0, S.X, { c: AVC, w: 4, pr: b });
      D.fn(smc, 0, S.X, { c: SMC, w: 4.5, pr: b });
      D.fn(atc, lo, S.X, { c: ATC, w: 5.5, pr: b });
      if (b > 0.9) {
        D.curveLabel('SMC', smc, [0.8, 0.76, 0.84, 0.72], { c: SMCT, prio: 0 });
        D.curveLabel('AVC', avc, [0.93, 0.88, 0.97], { c: AVCT, pref: 'below' });
        D.curveLabel(f.truth && mv >= 1 ? 'ATC, TFC ' + money(p.F1) : 'ATC', atc, [0.94, 0.88, 0.97], { c: ATCT });
        var aq = clamp(F / (0.6 * S.Y), 1.1, 4);
        D.label('AFC', D.around(aq, SR.AFC(F, aq), 10).slice(0, 4), { c: AFC, size: S.fs });
      }
      // the minimum of AVC never moves with TFC: (2, $6), where SMC crosses AVC
      D.dot(SR.AVCMIN.q, SR.AVCMIN.v, { c: AVC, r: 7, pr: b });
      if (b > 0.9 && (lb > 0 || f.exploring || f.predicting)) D.near(SR.AVCMIN.q, SR.AVCMIN.v, 'min AVC $6', { c: AVCT, d: 16, size: S.ss, ring: 70, op: f.predicting || f.exploring ? 1 : lb });
      if (f.predicting) {
        D.dot(s.q0, s.a0, { c: ATC, r: 9, pr: b });
        if (b > 0.5) D.near(s.q0, s.a0, 'min ATC ' + money(s.a0), { c: ATCT, d: 20, size: S.ls, prio: 0 });
        if (g.pt) { D.drop(g.pt.x, g.pt.y, { c: PLUM, op: 0.5 }); if (!busyAny(f) && !(f.drag && f.drag.kind === 'place')) D.label('you: q ' + num(g.pt.x, 1) + ', ' + money(g.pt.y), [{ x: S.x1 - 6, y: S.y1 + 10, anchor: 'end' }], { c: PLUM, fixed: true, prio: 0, size: S.ls }); }
        return;
      }
      if (f.ghostOn() && g.pt) { D.ghost(g.pt.x, g.pt.y, { op: f.gOp() }); youTag(f, D, g.pt.x, g.pt.y); }
      if (!f.exploring) {
        D.dot(s.q0, s.a0, { c: C.grey, r: 7, op: mv > 0 ? 0.7 : 1 });
        // the minimum rides along SMC as TFC changes: (q*, SMC(q*)) is always on SMC
        var qm = SR.qstar(F);
        D.dot(qm, SR.SMC(qm), { c: ATC, r: 11 });
      }
      if (lb > 0 || f.exploring) {
        var o = f.exploring ? 1 : lb, qn = f.exploring ? SR.qstar(p.F1) : s.q1, an = SR.SMC(qn);
        D.drop(qn, an, { op: o });
        if (f.exploring) D.dot(qn, an, { c: ATC, r: 9 });
        if (!busyAny(f)) D.near(qn, an, 'min ATC ' + money(an) + ' at q = ' + num(qn, 2), { c: ATCT, op: o, d: 24, prio: 0, ring: 120, size: S.ls });
        if (!f.exploring) D.label('SMC and AVC did not move', [{ x: S.x1 - 6, y: S.y1 + 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y1 + 40, anchor: 'end' }], { c: C.soft, op: o, prio: 0, size: S.ss });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['move', 350, 1800], ['lab', 2200, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, gp = g.pt || { x: NaN, y: NaN };
      return {
        rows: [['Output at min ATC', g.pt ? num(gp.x, 1) : '', num(s.q1, 2)], ['Lowest ATC', g.pt ? money(gp.y) : '', money(s.a1)], ['SMC, AVC', '', 'unchanged']],
        why: 'Fixed cost is not part of SMC or AVC, so those curves stay put (AVC still bottoms out at $6 at q = 2); only AFC = TFC/q and ATC ' + (s.up ? 'rise' : 'fall') + '. SMC always crosses ATC at its minimum: setting dATC/dq = 0 gives 2q<sup>3</sup> - 4q<sup>2</sup> = TFC = ' + num(p.F1, 2) + ', so q = <b>' + num(s.q1, 2) + '</b> and ATC = <b>' + money(s.a1) +
          '</b>. The minimum slides ' + (s.up ? 'up and to the right' : 'down and to the left') + ' along SMC, from ' + pt(s.q0, s.a0, 2) + ' to ' + pt(s.q1, s.a1, 2) + '. The U-shapes come from labor, not returns to scale: SMC = w/MP<sub>L</sub>, so SMC falls while the marginal product of labor rises and climbs once diminishing marginal product sets in (&sect;6.6.2).'
      };
    },
    explore: {
      hint: 'Drag the blue dot along SMC: that sets TFC (TFC = 2q<sup>3</sup> - 4q<sup>2</sup> at the minimum). Watch ATC and AFC move while SMC and AVC stay still.',
      controls: [],
      readout: function (f) {
        var F = f.p.F1, q = SR.qstar(F);
        return 'TFC = <b>' + money(F) + '</b>: ATC is lowest at q = <b>' + num(q, 2) + '</b>, where ATC = SMC = <b>' + money(SR.SMC(q)) + '</b> (AVC ' + money(SR.AVC(q)) + ' + AFC ' + money(F / q) + '). Minimum ATC always lies to the right of minimum AVC (q = 2, $6).';
      }
    }
  };

  /* =====================================================================
     6.6  LAC, the lower envelope of the short-run ATC curves (has a film)
     ===================================================================== */
  var LR = C.blue, LRT = C.tBlue, E = M.env;
  function lacPts(p, X, upto) {
    var out = [], a = M.env.solve(p).qa, N = 240, end = upto == null ? X : upto;
    for (var i = 0; i <= N; i++) { var q = a + (X - a) * i / N; if (q > end + 1e-9) break; out.push([q, E.LAC(p, q)]); }
    if (upto != null && out.length && out[out.length - 1][0] < end) out.push([end, E.LAC(p, end)]);
    return out;
  }
  function unit66(p) { return p.unit === 'dozen' ? 'dozen' : p.unit === 'meal' ? 'meal' : 'unit'; }
  function plantName(p, s) { return p.kind === 'flat' ? 'K̄ = ' + num(2 * s) : 'plant ' + num(s); }
  function plantList(p) { var a = p.plants.map(function (s) { return num(s); }); return a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  var f66 = {
    key: 'f66', num: '6.5', book: 'Textbook Figs 6.5 and 6.6, Table 6.1', topic: 'Long-run average cost: the envelope', short: 'LAC envelope', model: M.env, aspect: 0.8,
    axes: function (f) { var u = unit66(f.p); return { xtitle: u === 'dozen' ? 'q (thousands of dozens a week)' : u === 'meal' ? 'q (hundreds of meals)' : 'q (output)', ytitle: '$ per ' + u, yname: 'AC' }; },
    // rule 2: the pointer's q and LAC; LAC is the drawing's answer, so it shows only in Explore
    hover: { snap: { x: 0.1, y: 0.1 }, value: function (f, x) { if (!f.exploring || x < f.sol.qa) return null; return 'LAC = ' + m2(E.LAC(f.p, x)); } },
    film: { name: 'fig66-lrac-envelope', label: 'Animation: long-run average cost', title: 'Watch first, 50 seconds',
      caption: 'Six plant sizes give six U-shaped short-run cost curves. As output grows, the marker always sits on the cheapest plant and traces the lower envelope: the long-run average cost curve. The film\'s plants all bottom out at the same cost, the constant-returns case of textbook Fig 6.5; the figure below uses the bakery chain of textbook Fig 6.6, whose LAC is U-shaped. Then draw one yourself.' },
    question: 'The firm can build a plant of any size; four are drawn. Draw its long-run average cost curve.',
    setup: function (f) {
      var p = f.p;
      if (p.key === 'bakery') return 'The textbook\'s bakery chain (its Fig 6.6). Each plant size has its own U-shaped short-run <b>ATC</b> curve; the four drawn are the plants whose ATC touches LAC at q = 3, 4, 8 and 12. Plant s has <b>ATC = LAC(s) + (0.5s - 4)(q - s) + 1.25(q - s)<sup>2</sup></b> dollars a dozen. In the long run the chain can build a bakery of any size.';
      if (p.kind === 'flat') return 'Maria\'s kitchen (textbook Fig 6.5), q = &radic;(KL) with w = 4 and r = 1. With K̄ oven-hours her short-run <b>ATC = K̄/q + 4q/K̄</b> dollars a meal; drawn are K̄ = 8, 16, 24 and 32. In the long run she can sign up for any number of oven-hours.';
      return 'A firm with ' + (p.key === 'q17' ? 'the long-run cost of Practice Q17' : 'the long-run cost of Check your understanding 6.8') + '. The four U-shaped short-run ATC curves are illustrative plants that touch LAC at q = ' + plantList(p) + '. In the long run the firm can build a plant of any size.';
    },
    steps: [{ kind: 'draw', key: 'lrac', bins: 48, label: 'The LAC curve', prompt: 'Draw it with your finger or mouse, across the whole graph. You can redraw any part.',
      kstart: function (f) { return f.sol.acmin * 1.15; },
      check: function (f) { return f.coverage('lrac', f.sol.qa + 0.05 * f.dom.X, f.dom.X) >= 0.6 ? true : 'Keep going: draw across more of the graph.'; } }],
    kbdHint: 'Keyboard: arrow keys raise or lower a flat line across the graph, Enter accepts it.',
    initGuess: function () { return {}; },
    scoreInput: function (f) { return { drawn: f.drawn('lrac') }; },
    handles: function (f, S) {
      if (!f.exploring) return [];
      var p = f.p, q = f.ex.q, lacF = function (t) { return E.LAC(f.p, t); }, lo = Math.ceil(f.sol.qa * 10) / 10, hi = Math.floor(f.dom.X * 0.97 * 10) / 10;
      return [{ x: q, y: E.LAC(p, q), c: C.ink, active: true, kstep: { x: 0.1, y: 0 }, tag: function (f) { var q = f.ex.q; return 'q = ' + fixed(q, 1) + ', LAC = ' + m2(E.LAC(f.p, q)); },
        set: function (f, X, Y) { var x = nearX(f.S, lacF, lo, hi, X, Y); if (x != null) f.ex.q = clamp(Math.round(x * 10) / 10, lo, hi); },
        key: function (f, dx, dy) { f.ex.q = clamp(Math.round((f.ex.q + 0.1 * (dx + dy)) * 10) / 10, lo, hi); f.ex.touched = true; } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), tr = f.t('trace'), tn = f.t('tan'), sc = f.t('scale');
      var hot = f.revealing && tr > 0 && tr < 1 ? E.best(p, lerp(s.qa, S.X, tr)) : null;
      p.plants.forEach(function (pl) {
        var fn = function (q) { return E.ATC(p, pl, q); }, on = pl === hot;
        D.fn(fn, 0.05, S.X, { c: on ? ISO : SRF, w: on ? 4 : 3, pr: b, layer: 'under', reg: false });
      });
      if (b > 0.9) { var p0 = p.plants[0]; D.label(S.narrow ? 'ATC curves' : 'short-run ATC curves', D.along(function (q) { return E.ATC(p, p0, q); }, [0.45 * p0, 0.6 * p0, 0.3 * p0, 0.75 * p0], 10), { c: ISOT, size: S.fs, ring: 120 }); }
      D.drawing('lrac');
      if (f.predicting) return;
      if (tr > 0) {
        var upto = f.revealing ? lerp(s.qa, S.X, tr) : S.X, pts = lacPts(p, S.X, upto);
        D.path(pts, { c: LR, w: 6 });
        if (f.revealing && tr < 1) { var e = pts[pts.length - 1]; D.dot(e[0], e[1], { c: LR, r: 10 }); }
        if (tr >= 1 || f.exploring) D.pathLabel('LAC', lacPts(p, S.X), [0.92, 0.85, 0.97, 0.08], { c: LRT, prio: 0 });
      }
      // each plant touches LAC once (blue dot); its own lowest point (small black dot) is left of the touch where LAC falls, right of it where LAC rises
      if (tn > 0 && !f.exploring) p.plants.forEach(function (pl, k) {
        var pr = seg(tn, k / (p.plants.length + 1), (k + 2) / (p.plants.length + 1)), pm = E.plantMin(p, pl);
        if (pl <= S.X) D.dot(pl, E.LAC(p, pl), { c: LR, r: 8, pr: pr });
        if (pm.q <= S.X && Math.abs(pm.q - pl) > 1e-6) D.dot(pm.q, pm.v, { c: C.ink, r: 5, pr: pr });
      });
      if (sc > 0) {
        if (s.qs != null) {
          D.drop(s.qs, s.acmin, { op: sc });
          D.label('q* = ' + num(s.qs, 2) + ', LAC ' + money(s.acmin), [{ x: S.x(s.qs) + 10, y: S.y(s.acmin) + 32, anchor: 'start' }, { x: S.x(s.qs) - 10, y: S.y(s.acmin) + 32, anchor: 'end' }], { c: LRT, op: sc, prio: 0, size: S.ls });
          var yl = Math.min(S.Y * 0.12, s.acmin * 0.5);
          if (!S.narrow) {
            D.label('economies of scale', [{ x: S.x(s.qs * 0.5), y: S.y(yl), anchor: 'middle' }], { c: C.tGreen, op: sc, size: S.ss, fixed: true, prio: 0 });
            D.label('diseconomies of scale', [{ x: S.x((s.qs + S.X) / 2), y: S.y(yl), anchor: 'middle' }], { c: C.tRed, op: sc, size: S.ss, fixed: true, prio: 0 });
          }
        } else D.label((S.narrow ? 'flat LAC ' : 'constant returns: LAC flat at ') + money(s.acmin), [{ x: S.x1 - 6, y: S.y(s.acmin) - 14, anchor: 'end' }, { x: S.x1 - 6, y: S.y(s.acmin) + 34, anchor: 'end' }], { c: LRT, op: sc, prio: 0, size: S.ls });
      }
      if (f.exploring) {
        // the plant built for this output: its ATC touches LAC here and bottoms out elsewhere (unless q = q*)
        var q = f.ex.q, ac = E.LAC(p, q), pm = E.plantMin(p, q), fn = function (t) { return E.ATC(p, q, t); };
        D.fn(fn, 0.05, S.X, { c: ISO, w: 3.5, reg: false });
        D.drop(q, ac, { x: true, y: false });
        if (Math.abs(pm.q - q) > 0.05 && pm.q <= S.X && pm.v <= S.Y) { D.dot(pm.q, pm.v, { c: C.ink, r: 6 }); if (!busyAny(f)) D.near(pm.q, pm.v, 'its lowest ' + money(pm.v), { c: C.ink, d: 16, size: S.ss, ring: 80 }); }
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['trace', 350, 2400, 'linear'], ['tan', 2800, 900], ['scale', 3600, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, r = f.result || {}, d = f.dom, mine = null, dr = f.drawn('lrac');
      for (var i = dr.length - 1; i >= 0; i--) if (dr[i] && dr[i].x >= d.X * 0.9) { mine = dr[i].y; break; }
      var rows = [['Typical miss', r.err == null || !r.cover ? '' : money(r.err * d.Y), 'on LAC'], ['LAC at q = ' + num(d.X), mine == null ? '' : money(mine), money(s.atX)], [s.qs == null ? 'Lowest LAC' : 'Efficient scale', '', s.qs == null ? money(s.acmin) + ' everywhere' : 'q* = ' + num(s.qs, 2) + ', ' + money(s.acmin)]];
      var head = 'At each output the firm builds whichever plant is cheapest, so LAC is the <b>lower envelope</b> of the short-run ATC curves: it never lies above any of them and touches each one once. ';
      if (s.qs == null) return { rows: rows, why: head + 'Maria has constant returns, so LAC is flat at <b>' + money(s.acmin) + '</b> a meal and every plant\'s ATC touches it at the bottom of its U: K̄ = 16 oven-hours touches at q = 8 (textbook Fig 6.5).' };
      var lo = p.plants.filter(function (x) { return x < s.qs; }), pl = lo.length ? lo[lo.length - 1] : null, pm = pl != null ? E.plantMin(p, pl) : null;
      var t61 = p.key === 'bakery' ? ' Table 6.1: at q = 4, plant 4 ($13) beats plant 3, even though plant 3 is running at its own minimum ($14).' : '';
      return { rows: rows,
        why: head + 'Left of the efficient scale q* = ' + num(s.qs, 2) + ' each touch is on the falling part of that plant\'s ATC' + (pm ? ' (' + plantName(p, pl) + ' touches at q = ' + num(pl) + ' but is cheapest at q = ' + num(pm.q, 2) + ', ' + money(pm.v) + ')' : '') +
          '; right of q* it is on the rising part; only at q* is it the bottom of an ATC (<b>' + money(s.acmin) + '</b>).' + t61 };
    },
    explore: {
      init: function (f) { f.ex.q = Math.round(f.dom.X * 0.125 * 10) / 10; },
      hint: 'Drag the black point along LAC. The orange curve is the plant built for that output: it touches LAC there, and its own lowest point (black dot) sits somewhere else unless you are at the efficient scale.',
      controls: [{ kind: 'seg', label: 'Cost curves', options: [['bakery', 'Bakery chain (textbook Fig 6.6)'], ['maria', 'Maria (textbook Fig 6.5)']],
        get: function (f) { return f.p.key; },
        set: function (f, v) { f.p = M.env.of(v); f.dom = M.env.domain(f.p); f.ex.q = Math.round(f.dom.X * 0.125 * 10) / 10; } }],
      readout: function (f) {
        var p = f.p, q = f.ex.q, ac = E.LAC(p, q), pm = E.plantMin(p, q), bd = E.best(p, q), s = f.sol;
        var where = Math.abs(pm.q - q) < 0.05 ? 'at the bottom of its ATC' : pm.q > q ? 'on the falling part of its ATC (its lowest is ' + money(pm.v) + ' at q = ' + num(pm.q, 2) + ')' : 'on the rising part of its ATC (its lowest is ' + money(pm.v) + ' at q = ' + num(pm.q, 2) + ')';
        return 'At q = ' + num(q, 2) + ', LAC = <b>' + money(ac) + '</b>, ' + where + '. Of the four drawn plants, ' + plantName(p, bd) + ' is cheapest here: ' + money(E.ATC(p, bd, q)) + '.' + (s.qs != null ? ' Efficient scale q* = ' + num(s.qs, 2) + '.' : '');
      }
    }
  };

  /* =====================================================================
     6.8  A minimum wage rise and automation
     ===================================================================== */
  // rule 3: the isocost at the NEW wage, pulled in until it just touches the isoquant (step 1 only: in step 2 the
  // student's own isocost line is the answer, and its K-axis end shows the dollar level the same way)
  var pull68 = isoPullLine({ wv: function (f) { return [f.p.w1, f.p.r]; }, TC: function (f) { return f.sol.TC1; }, when: function (f) { return f.predicting && f.cur === 0; } });
  var f68 = {
    // rule 2: cost of a bundle at the prices now in force (the new wage) and the output it makes
    hover: { snap: 0.1, value: function (f, x, y) { return costQ(f.p.w1, f.p.r, x, y, Math.sqrt(x * y)); } },
    key: 'f68', num: '6.3', book: 'Textbook Check Your Understanding 6.4', topic: 'A wage rise and automation', short: 'Wage rise', model: M.minwage, axes: AXLK, aspect: 0.86,
    question: function (f) { return 'The wage rises from ' + hc(f.p.w0) + ' to ' + hc(f.p.w1) + ' (' + dol(f.p.w0) + ' to ' + dol(f.p.w1) + ' a cook-day). What is the cheapest way to make the same ' + num(f.p.q * 100) + ' meals now, and what does it cost?'; },
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'Maria\'s kitchen, ' + CD + ', makes q = ' + num(p.q) + '. At w = ' + hc(p.w0) + ' and r = ' + hc(p.r) + ' (hundreds of dollars) the cheapest bundle is <b>L = ' + num(s.L0, 2) + ', K = ' + num(s.K0, 2) + '</b> on the grey isocost, costing ' + hc(s.TC0) + ' (' + dol(s.TC0) +
        '). The wage rises to <b>' + hc(p.w1) + '</b>' + (p.w0 === 4 && p.w1 === 9 && p.r === 1 ? ', as in Check your understanding 6.4' : '') + '; an oven-hour still rents for ' + hc(p.r) + '. Output stays at ' + num(p.q) + '. Point at any bundle to see its cost at the new wage.';
    },
    steps: [
      { kind: 'drag', label: 'The new cheapest bundle', prompt: 'Pull the dashed isocost (it has the new slope) in until it just touches the isoquant, then slide the plum point along the isoquant to that bundle, the cheapest at the new wage.',
        check: function (f) { return Math.abs(f.g.L - f.sol.L0) > 0.04 ? true : 'Slide it along the isoquant first.'; } },
      { kind: 'drag', label: 'The new isocost', prompt: function (f) { return 'The plum line has the new slope, -w/r = -' + num(f.p.w1 / f.p.r, 2) + '. Drag its end on the K axis until it is the cheapest isocost that still reaches the isoquant.'; },
        check: function (f) { return f.g.mk ? true : 'Drag the end of the plum line on the K axis first.'; } }
    ],
    kbdHint: 'Keyboard: arrow keys slide the point along the isoquant (Space switches to the dashed isocost, whose cost the arrows then change), Enter confirms; then up and down arrows move your isocost, Enter confirms.',
    initGuess: function (f) { return { L: f.sol.L0, Ki: Math.round(f.sol.Kint0 * 4) / 4, mk: false }; },
    handles: function (f, S) {
      var p = f.p, g = f.g;
      if (f.predicting) {
        var hb = iqHandle(f, p.q, g.L, function (f, L) { f.g.L = L; }, { c: PLUM, step: 0, active: f.cur === 0, tag: function (f) { var L = f.g.L, K = p.q * p.q / L; return lk(L, K, 2) + '\n' + costQ(f.p.w1, f.p.r, L, K) + ' at w = ' + hc(f.p.w1); } });
        var hk = { x: 0, y: g.Ki, c: PLUM, grip: 'v', step: 1, active: f.cur === 1, isoEnd: true, tag: function (f) { return 'C = ' + fixed(f.g.Ki * f.p.r, 2) + '\nK-axis end ' + fixed(f.g.Ki, 2); }, snap: { x: 0, y: 0.25 }, kstep: { x: 0, y: 0.25 },
          hit: function (pt) { return Math.abs(pt.x - S.x0) < 30 ? Math.abs(pt.y - S.y(g.Ki)) : 1e9; },
          set: function (f, X, Y) { f.g.Ki = clamp(Y, 0.5, f.dom.Y); f.g.mk = true; } };
        // keyboard: the current step's handle first (kit focus quirk, see NOTES)
        if (f.cur >= 1 || f.done[1]) return f.cur === 1 ? [hk, hb] : [hb, hk];
        return [hb, pull68.handle(f, S)].filter(Boolean);
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, iq = function (x) { return p.q * p.q / x; };
      var p0 = f.p0, s0 = M.minwage.solve(p0), rt = f.t('rot'), pu = f.t('push'), np = f.t('pt'), lb = f.t('lab');
      D.fn(iq, 0.05, S.X, { c: IQ, w: 5, pr: b });
      if (b > 0.9) D.curveLabel('isoquant q = ' + num(p.q), iq, [0.88, 0.8, 0.94], { c: IQT });
      var so = isoSeg(p0.w0, p0.r, s0.TC0, S.X, S.Y);
      if (so) {
        D.line(so[0][0], so[0][1], so[1][0], so[1][1], { c: C.grey, w: 3, dash: '7 6', pr: b, layer: 'under' });
        if (b > 0.9) D.label('old: w = ' + hc(p0.w0) + ', C = ' + hc(s0.TC0), D.around(lerp(so[0][0], so[1][0], 0.8), lerp(so[0][1], so[1][1], 0.8), 8).slice(0, 8), { c: C.soft, size: S.ss });
      }
      D.dot(s0.L0, s0.K0, { c: C.ink, r: 8, pr: b, op: f.exploring ? 0.6 : 1 });
      if (b > 0.5 && !f.exploring) D.near(s.L0, s.K0, 'old ' + pt(s.L0, s.K0, 2), { c: C.ink, d: 18, size: S.ss, ring: 70 });
      if (f.predicting) {
        var gK = iq(g.L);
        pull68.render(f, S, D);
        if (Math.abs(g.L - s.L0) > 0.04) { D.drop(g.L, gK, { c: PLUM, op: 0.5 }); if (!busy(f, function (h) { return h.onIq; })) D.near(g.L, gK, pt(g.L, gK, 2), { c: PLUM, d: 22, size: S.ls }); }
        if (f.cur >= 1 || f.done[1]) {
          var sg = isoSeg(p.w1, p.r, g.Ki * p.r, S.X, S.Y);
          if (sg) D.line(sg[0][0], sg[0][1], sg[1][0], sg[1][1], { c: PLUM, w: 4, layer: 'over' });
          if (!busy(f, function (h) { return h.isoEnd; })) D.label('costs ' + hc(g.Ki * p.r), [{ x: S.x0 + 26, y: S.y(g.Ki) - 10, anchor: 'start' }, { x: S.x0 + 26, y: S.y(g.Ki) + 26, anchor: 'start' }], { c: PLUM, prio: 0, size: S.ls });
        }
        return;
      }
      if (f.ghostOn()) {
        var gk = iq(g.L); D.ghost(g.L, gk, { op: f.gOp() }); youTag(f, D, g.L, gk);
        var gs = isoSeg(p.w1, p.r, g.Ki * p.r, S.X, S.Y);
        if (gs) D.line(gs[0][0], gs[0][1], gs[1][0], gs[1][1], { c: PLUM, w: 3, dash: '5 6', op: 0.8 * f.gOp(), layer: 'under', reg: false });
      }
      if (f.exploring) {
        var se = isoSeg(p.w1, p.r, s.TC1, S.X, S.Y);
        if (se) D.line(se[0][0], se[0][1], se[1][0], se[1][1], { c: ISO, w: 4.5 });
      } else if (rt > 0) {
        // first the wage turns the old budget steeper (same $ spent), then the line shifts out to touch the isoquant
        var w = lerp(p.w0, p.w1, rt), c = pu > 0 ? lerp(s.TC0, s.TC1, pu) : s.TC0, sr = isoSeg(w, p.r, c, S.X, S.Y);
        if (sr) D.line(sr[0][0], sr[0][1], sr[1][0], sr[1][1], { c: ISO, w: 4.5 });
        if (rt >= 1 && pu <= 0.02 && sr) D.label('C = ' + hc(s.TC0) + ' no longer reaches it', D.around(lerp(sr[0][0], sr[1][0], 0.3), lerp(sr[0][1], sr[1][1], 0.3), 8).slice(4, 8), { c: ISOT, size: S.ss, prio: 0 });
      }
      if (np > 0 || f.exploring) {
        var o = f.exploring ? 1 : np;
        D.arrow(s0.L0, s0.K0, lerp(s0.L0, s.L1, 0.82), lerp(s0.K0, s.K1, 0.82), { c: OPT, w: 3, op: 0.75 * o });
        D.dot(s.L1, s.K1, { c: OPT, r: 11, pr: f.exploring ? 1 : np });
        D.drop(s.L1, s.K1, { op: o });
        D.near(s.L1, s.K1, 'new ' + pt(s.L1, s.K1, 2), { c: OPTT, op: o, d: 22, prio: 0, ring: 100 });
      }
      if (lb > 0 || f.exploring) {
        var o2 = f.exploring ? 1 : lb, sl = isoSeg(p.w1, p.r, s.TC1, S.X, S.Y);
        if (sl) D.label('C = ' + hc(s.TC1), [{ x: S.x0 + 26, y: S.y(sl[0][1]) + 6, anchor: 'start' }, { x: S.x0 + 26, y: S.y(sl[0][1]) + 30, anchor: 'start' }], { c: ISOT, op: o2, prio: 0 });
        D.label('K/L: ' + num(s0.kl0, 2) + ' to ' + num(s.kl1, 2), [{ x: S.x1 - 6, y: S.y1 + 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y1 + 40, anchor: 'end' }], { c: C.ink, op: o2, prio: 0, size: S.ls });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['rot', 300, 1100], ['push', 1700, 1100], ['pt', 2700, 600], ['lab', 3100, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, gK = p.q * p.q / g.L;
      return {
        rows: [['Cooks L', num(g.L, 2), num(s.L1, 2)], ['Oven-hours K', num(gK, 2), num(s.K1, 2)], ['Cost C', hc(g.Ki * p.r), hc(s.TC1) + ' (' + dol(s.TC1) + ')'], ['K/L', num(gK / g.L, 2), num(s.kl0, 2) + ' to ' + num(s.kl1, 2)]],
        why: 'Labor is now relatively dearer, so the isocost line is steeper (w/r = ' + num(p.w1 / p.r, 2) + ' instead of ' + num(p.w0 / p.r, 2) + ') and the tangency slides up the isoquant: the firm swaps cooks for oven time, as stores swapped cashiers for self-checkout (In Business, &sect;6.2). MP<sub>L</sub>/MP<sub>K</sub> = K/L = w/r gives L = ' + num(p.q) + '&radic;(' + num(p.r) + '/' + num(p.w1) +
          ') = <b>' + num(s.L1, 2) + '</b> and K = <b>' + num(s.K1, 2) + '</b>. Making the same output now costs ' + hc(p.w1) + ' &times; ' + num(s.L1, 2) + ' + ' + hc(p.r) + ' &times; ' + num(s.K1, 2) + ' = <b>' + hc(s.TC1) + '</b>, up from ' + hc(s.TC0) + ': TC = ' + num(s.TC1 / p.q, 2) + 'q instead of ' + num(s.TC0 / p.q, 2) + 'q, so average cost rises ' + num((s.TC1 / s.TC0 - 1) * 100, 1) + '% although the wage rose ' + num((p.w1 / p.w0 - 1) * 100, 1) + '%. Substitution softens the blow.'
      };
    },
    explore: {
      hint: 'Change the wage or the price of capital. The orange isocost and the green bundle follow; the grey line and black dot stay at the old prices.',
      controls: function (f) {
        return [
          { kind: 'stepper', label: 'Wage w', get: function (f) { return f.p.w1; }, set: function (f, v) { f.p.w1 = v; }, step: 1, fmt: hc, dur: 350,
            get min() { return M.minwage.wRange(f.p, f.dom.X, f.dom.Y)[0]; }, get max() { return M.minwage.wRange(f.p, f.dom.X, f.dom.Y)[1]; } },
          { kind: 'stepper', label: 'Rental rate r', get: function (f) { return f.p.r; }, set: function (f, v) { f.p.r = v; }, step: 1, fmt: hc, dur: 350,
            get min() { return M.minwage.rRange(f.p, f.dom.X, f.dom.Y)[0]; }, get max() { return M.minwage.rRange(f.p, f.dom.X, f.dom.Y)[1]; } }
        ];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, base = M.minwage.solve({ w0: f.p0.w0, w1: f.p0.w0, r: f.p0.r, q: p.q });
        return 'At w = ' + hc(p.w1) + ', r = ' + hc(p.r) + ': L = <b>' + num(s.L1, 2) + '</b>, K = <b>' + num(s.K1, 2) + '</b>, K/L = <b>' + num(s.kl1, 2) + '</b>, C = <b>' + hc(s.TC1) + '</b> (' + dol(s.TC1) + '). The old prices (w = ' + hc(f.p0.w0) + ', r = ' + hc(f.p0.r) + ') gave K/L ' + num(base.kl0, 2) + ' and C = ' + hc(base.TC0) + '.';
      }
    }
  };

  /* =====================================================================
     6.10  Efficient scale
     ===================================================================== */
  function coef(v, first) { var a = Math.abs(v), s = a === 1 ? '' : num(a, 2); return (first ? (v < 0 ? '-' : '') : (v < 0 ? ' - ' : ' + ')) + s; }
  function acTxt(p, html) {
    var t = [], sq = html ? '<sup>2</sup>' : '²';
    if (p.a2) t.push(coef(p.a2, !t.length) + 'q' + sq);
    if (p.a1) t.push(coef(p.a1, !t.length) + 'q');
    if (p.a0) t.push((t.length ? ' + ' : '') + num(p.a0, 2));
    if (p.F) t.push((t.length ? ' + ' : '') + num(p.F, 2) + '/q');
    return 'LAC = ' + t.join('');
  }
  function polyTxt(lhs, terms, html) {   // terms: [[coef, power]]
    var t = [];
    terms.forEach(function (c) { if (!c[0]) return; var pw = c[1] === 0 ? '' : c[1] === 1 ? 'q' : 'q' + (html ? '<sup>' + c[1] + '</sup>' : (c[1] === 2 ? '²' : '³'));
      var a = Math.abs(c[0]), s = a === 1 && c[1] ? '' : num(a, 2); t.push((t.length ? (c[0] < 0 ? ' - ' : ' + ') : (c[0] < 0 ? '-' : '')) + s + pw); });
    return lhs + ' = ' + (t.length ? t.join('') : '0');
  }
  function tcTxt(p, html) { return polyTxt('LTC', [[p.a2, 3], [p.a1, 2], [p.a0, 1], [p.F, 0]], html); }
  function mcTxt(p, html) { return polyTxt('LMC', [[3 * p.a2, 2], [2 * p.a1, 1], [p.a0, 0]], html); }
  var MCC = C.orange, MCT = C.tOrange;
  function acLo(p, S) { var lo = 0.04 * S.X; while (M.scale.AC(p, lo) > 3 * S.Y && lo < S.X) lo += 0.01 * S.X; return lo; }
  var f610 = {
    key: 'f610', num: '6.6', book: 'Textbook Example 6.9', topic: 'Efficient scale', short: 'Efficient scale', model: M.scale, aspect: 0.8,
    axes: { xtitle: 'q (output)', ytitle: '$ per unit', xname: 'q', yname: 'LAC' },
    // rule 2: LAC and LMC at the pointer's q, Explore only (in the question a scan of LAC values finds the answer)
    hover: { snap: { x: 0.1, y: 0.1 }, when: function (f) { return f.exploring; }, text: function (f, x) { return x > 0 ? 'q = ' + fixed(x, 1) + '\nLAC ' + m2(M.scale.AC(f.p, x)) + ', LMC ' + m2(M.scale.MC(f.p, x)) : null; } },
    question: 'Where is this firm\'s efficient scale?',
    setup: function (f) {
      var p = f.p, c = M.scale.preset(p.key);
      return (c ? c.name.split(':')[0] + ': ' : '') + 'long-run average cost <b>' + acTxt(p, true) + '</b>, from ' + tcTxt(p, true) + '. The efficient scale q* is the output where LAC is lowest.';
    },
    steps: [{ kind: 'drag', label: 'The efficient scale', prompt: 'Slide the plum point along the LAC curve to the output where a unit is cheapest to make.',
      check: function (f) { return Math.abs(f.g.q - f.sol.start) > 0.05 ? true : 'Slide it along the curve first.'; } }],
    kbdHint: 'Keyboard: arrow keys slide the point along the curve (Shift for bigger steps), Enter confirms.',
    initGuess: function (f) { return { q: f.sol.start }; },
    handles: function (f, S) {
      var p = f.p, lo = acLo(p, S), ac = function (q) { return M.scale.AC(p, q); };
      var mk = function (q, put, o) {
        return { x: q, y: ac(q), c: o.c, step: o.step, active: o.active, kstep: { x: 0.1, y: 0 }, tag: o.tag,
          set: function (f, X, Y) { var x = nearX(f.S, ac, lo, 0.98 * f.S.X, X, Y); if (x != null) put(f, clamp(Math.round(x * 10) / 10, Math.ceil(lo * 10) / 10, 0.98 * f.S.X)); },
          key: function (f, dx, dy) { put(f, clamp(Math.round((q + (S.X / 100) * (dx + dy)) * 10) / 10, Math.ceil(lo * 10) / 10, 0.98 * f.S.X)); if (f.exploring) f.ex.touched = true; } };
      };
      if (f.predicting) return [mk(f.g.q, function (f, q) { f.g.q = q; }, { c: PLUM, step: 0, active: !f.done[0], tag: function (f) { return 'q = ' + fixed(f.g.q, 1); } })];
      if (f.exploring) return [mk(f.ex.q, function (f, q) { f.ex.q = q; }, { c: C.ink, active: true, tag: function (f) { var q = f.ex.q; return 'q = ' + fixed(q, 1) + '\nAC = ' + m2(M.scale.AC(f.p, q)) + ', MC = ' + m2(M.scale.MC(f.p, q)); } })];
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, ac = function (q) { return M.scale.AC(p, q); }, mc = function (q) { return M.scale.MC(p, q); };
      var lo = acLo(p, S), sh = f.t('shade'), mt = f.t('mc'), pk = f.t('pt'), lb = f.t('lab');
      if (sh > 0) {
        var left = [], right = [], N = 80, qs = s.qs;
        var a = lo, z = S.X, cut = qs == null ? (s.kind === 'falling' ? z : a) : qs;
        for (var i = 0; i <= N; i++) { var q = a + (cut - a) * i / N; left.push([q, Math.min(ac(q), S.Y)]); }
        for (var j = 0; j <= N; j++) { var q2 = cut + (z - cut) * j / N; right.push([q2, Math.min(ac(q2), S.Y)]); }
        if (s.kind !== 'flat') {
          if (cut > a + 1e-9) D.area([[a, 0]].concat(left, [[cut, 0]]), { fill: C.green, fo: 0.16, op: sh });
          if (z > cut + 1e-9) D.area([[cut, 0]].concat(right, [[z, 0]]), { fill: C.red, fo: 0.13, op: sh });
          var yl = Math.min(S.Y * 0.18, (s.acmin || ac(S.X * 0.5)) * 0.4);
          if (cut - a > S.X * 0.25) D.label(S.narrow ? 'economies' : 'economies of scale', [{ x: S.x((a + cut) / 2), y: S.y(yl), anchor: 'middle' }], { c: C.tGreen, op: sh, size: S.ss, ring: 30 });
          if (z - cut > S.X * 0.25) D.label(S.narrow ? 'diseconomies' : 'diseconomies of scale', [{ x: S.x((cut + z) / 2), y: S.y(yl), anchor: 'middle' }], { c: C.tRed, op: sh, size: S.ss, ring: 30 });
        }
      }
      D.fn(ac, lo, S.X, { c: C.blue, w: 5.5, pr: b });
      if (b > 0.9) D.curveLabel('LAC', ac, [0.95, 0.9, 0.85], { c: C.tBlue });
      if (f.predicting) {
        D.drop(g.q, ac(g.q), { c: PLUM, op: 0.5, y: false });
        if (!busyAny(f)) D.near(g.q, ac(g.q), 'q = ' + num(g.q, 1), { c: PLUM, d: 22, size: S.ls });
        return;
      }
      if (mt > 0) {
        D.fn(mc, 0.02, S.X, { c: MCC, w: 4.5, pr: mt });
        if (mt > 0.9) D.curveLabel('LMC', mc, [0.86, 0.8, 0.92, 0.7], { c: MCT, op: seg(mt, 0.9, 1) });
      }
      if (f.ghostOn()) { D.ghost(g.q, ac(g.q), { op: f.gOp() }); youTag(f, D, g.q, ac(g.q)); }
      if (pk > 0 && s.qs != null) {
        D.drop(s.qs, s.acmin, { pr: pk });
        D.dot(s.qs, s.acmin, { c: C.ink, r: 11, pr: pk });
        D.near(s.qs, s.acmin, 'q* = ' + num(s.qs, 2) + ', LAC = ' + money(s.acmin), { c: C.ink, op: lb, d: 24, prio: 0, ring: 110, size: S.ls });
      }
      if (lb > 0 && s.qs != null && !S.narrow) D.label('LMC = LAC at the minimum', [{ x: S.x1 - 6, y: S.y1 + 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y1 + 40, anchor: 'end' }], { c: C.soft, op: lb, prio: 0, size: S.ss });
      if (s.qs == null && f.exploring) D.label(s.kind === 'falling' ? 'LAC falls forever: no efficient scale' : s.kind === 'rising' ? 'LAC rises from the start' : 'every output is equally efficient', [{ x: S.x1 - 6, y: S.y1 + 10, anchor: 'end' }], { c: C.soft, prio: 0, fixed: true, size: S.ss });
      if (f.exploring) {
        var q = f.ex.q;
        D.drop(q, ac(q), { y: false });
        if ((s.qs == null || Math.abs(q - s.qs) > S.X * 0.04) && !f.ghostOn() && !busyAny(f)) D.near(q, ac(q), 'LAC ' + money(ac(q)) + ', LMC ' + money(mc(q)), { c: C.ink, d: 22, prio: 0, ring: 110, size: S.ss });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['mc', 300, 1100], ['pt', 1300, 600], ['shade', 1700, 600], ['lab', 2000, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      return {
        rows: [['Efficient scale q*', num(g.q, 1), num(s.qs, 2)], ['LAC there', money(M.scale.AC(p, g.q)), money(s.acmin)]],
        why: 'LAC falls while LMC is below it and rises once LMC is above it, so the lowest point is where they cross. Here ' + mcTxt(p, true) + '; setting dLAC/dq = 0 (or LMC = LAC) gives <b>q* = ' + num(s.qs, 2) + '</b>, where a unit costs <b>' + money(s.acmin) +
          '</b>' + (p.key === 'bakery' ? ' (Example 6.9)' : '') + '. Below q* LAC falls: economies of scale (green); above it LAC rises: diseconomies of scale (red). These are long-run ideas: a short-run ATC that falls only because fixed cost is spread over more units is not an economy of scale (&sect;6.8).'
      };
    },
    explore: {
      init: function (f) { f.ex.q = Math.round(f.sol.qs * 0.6 * 10) / 10; },
      hint: 'Drag the black point along LAC and compare LMC with LAC: below LAC it pulls LAC down, above it pulls LAC up. Try the other long-run cost curves from the chapter.',
      controls: [{ kind: 'seg', label: 'Long-run average cost', options: ['bakery', 'q17', 'cyu', 'const', 'dis'].map(function (k) { return [k, M.scale.preset(k).short]; }),
        get: function (f) { return f.p.key; },
        set: function (f, v) { f.p = M.scale.of(v); f.dom = M.scale.domain(f.p); var s = M.scale.solve(f.p); f.ex.q = Math.round((s.qs != null ? s.qs * 0.6 : f.dom.X * 0.5) * 10) / 10; } }],
      readout: function (f) {
        var p = f.p, s = f.sol, q = f.ex.q, a = M.scale.AC(p, q), m = M.scale.MC(p, q);
        var where = s.qs == null ? (s.kind === 'falling' ? 'LAC falls at every output (economies of scale throughout).' : s.kind === 'rising' ? 'LAC rises at every output (diseconomies throughout).' : 'LAC is flat (constant returns): every output is equally efficient.') :
          'Efficient scale q* = <b>' + num(s.qs, 2) + '</b>, min LAC <b>' + money(s.acmin) + '</b>.';
        return Kit.rich(acTxt(p, true)) + '. At q = ' + num(q, 2) + ': LAC ' + money(a) + ', LMC ' + money(m) + (Math.abs(m - a) < 0.005 ? ' (equal).' : m < a ? ' (LMC below LAC: LAC falling).' : ' (LMC above LAC: LAC rising).') + ' ' + where;
      }
    }
  };

  window.W6FIGS = [f61, f62, f68, f65, f66, f610];
})();
