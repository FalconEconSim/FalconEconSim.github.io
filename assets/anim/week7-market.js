/* Week 7 step animations, part 3: the market.
 *   7.7  A demand shock, panel by panel (typical firm, market, typical consumer)
 *   7.8  Add one more firm (market supply is the horizontal sum)
 *   7.9  Demand rises: firms enter (long-run entry and exit)
 * Every firm is the textbook's benchmark firm (Chapter 7): STC = 64 + 10q - 4q^2 + q^3, SMC = 10 - 8q + 3q^2, shutdown
 * $6 at q = 2, break-even $26 at q = 4, supply q = (4 + sqrt(3P - 14)) / 3 at or above $6. The market is the textbook's
 * honey market: 100 farms, 50 consumers, demand Q = 504 - 4P shifting to 680 - 4P; in the long run 144 farms.
 * All numbers come from assets/predict/week7/models.js (window.W7): W7.chain for 7.7, W7.market for 7.8, W7.longrun
 * for 7.9.
 *
 * Two or three graphs side by side are too small on a phone, so each spec has a wide and a stacked layout: the
 * engine sets H.narrow (graph narrower than 560 px) before every draw and redraws when the width crosses it, and
 * draw() sets the svg viewBox to match (spec.viewBox or spec.viewBoxNarrow). The stacked viewBox is already 640
 * wide, so these specs cap the engine's small-screen text scaling at maxTextScale 1.35.
 *
 * All three glide (see README, "Gliding"): at(k) describes a step as numbers (a price, a shift from 0 to 1, a
 * number of firms) and draw() works everything out from them on every frame, so curves slide, points travel along
 * their curves, rectangles grow and numbers in labels count. Labels that pick a spot from a list of candidates
 * pick it once per step, not per frame (spotSeq, which keeps the previous step's spot while it stays clear), and
 * cross-fade from one step's spot to the next (glideLabel), so they never jump. */
(function () {
  'use strict';
  var W7 = window.W7, F = W7.firm, U = W7.util;
  /* a firm is named by its cost constant a (SMC = a - 8q + 3q^2); the textbook firm is a = 10 */
  var A0 = 10;
  function cp(c) { return { a: c, b: 4, F: 64 }; }
  function smc(c, q) { return F.smc(cp(c), q); }
  function sac(c, q) { return F.atc(cp(c), q); }     // ATC (the old name stays inside this file)
  function qOf(c, P) { return F.supply(cp(c), P); }
  var BE = F.be(cp(A0));   // q 4, P $26

  /* ---------------- shared drawing ---------------- */
  var TSCALE = 1.35;
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rgb(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  /* colour a to colour b (both #rrggbb), t from 0 to 1 */
  function mix(a, b, t) {
    if (t <= 0) return a; if (t >= 1) return b;
    var x = rgb(a), y = rgb(b);
    return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')';
  }
  /* fade an element (multiplies any opacity it already has) */
  function op(e, o) {
    if (o >= 0.999) return e;
    var cur = parseFloat(e.getAttribute('opacity')); if (isNaN(cur)) cur = 1;
    e.setAttribute('opacity', (cur * Math.max(0, o)).toFixed(3));
    return e;
  }
  /* the wide or the stacked layout (the engine decides H.narrow from the graph's width); returns true when stacked */
  function layout(svg, spec, H) {
    var nar = !!H.narrow, vb = nar ? spec.viewBoxNarrow : spec.viewBox;
    svg.setAttribute('viewBox', '0 0 ' + vb[0] + ' ' + vb[1]);
    return nar;
  }
  /* which candidate spot a label takes at each step 0..kmax: the previous step's spot while it is still clear, else
     the first clear one. Worked out once per chip and layout, not per frame */
  var seqCache = {};
  function spotSeq(key, kmax, flagsAt) {
    if (!seqCache[key]) {
      var out = [], prev = -1;
      for (var j = 0; j <= kmax; j++) {
        var f = flagsAt(j), pick = prev >= 0 && f[prev] ? prev : f.indexOf(true);
        if (pick < 0) pick = prev >= 0 ? prev : 0;
        out.push(pick); prev = pick;
      }
      seqCache[key] = out;
    }
    return seqCache[key];
  }
  /* a label at its step's spot; while gliding between two steps whose spots differ it fades out of the old spot and
     into the new one (both ride the moving line), rather than sliding across the curves in between */
  function glideLabel(H, g, cands, seq, st, text, color, size) {
    var a = cands[seq[st.from]], b = cands[seq[st.k]], t = st.t == null ? 1 : st.t;
    if (a === b || t >= 1) return H.label(g, b.x, b.y, text, color, { size: size, anchor: b.anchor || 'start' });
    op(H.label(g, a.x, a.y, text, color, { size: size, anchor: a.anchor || 'start' }), clamp01(1 - 2 * t));
    return op(H.label(g, b.x, b.y, text, color, { size: size, anchor: b.anchor || 'start' }), clamp01(2 * t - 1));
  }

  /* one graph: axes, a title above it (plum and underlined when the step happens in this panel; `active` is a
     number from 0 to 1, so the highlight fades from one panel to the next) */
  function panel(H, g, b, o) {
    var xs = H.lin(0, o.x1, b.L, b.R), ys = H.lin(0, o.y1, b.B, b.T);
    H.axes(g, { xs: xs, ys: ys, x0: 0, x1: o.x1, y0: 0, y1: o.y1, xTicks: o.xTicks, yTicks: o.yTicks, xFmt: o.xFmt, yFmt: o.yFmt,
                xLabel: o.xLabel, yLabel: o.yLabel });
    if (o.title) {
      var ty = b.T - 40 - 27 * (o.ts || 1), w = +o.active || 0;
      H.el('text', { x: b.L - 10, y: ty, 'font-size': 21, 'font-weight': 800, fill: mix(H.C.soft, H.C.plum, w) }, g, o.title);
      if (w > 0.01) op(H.el('rect', { x: b.L - 10, y: ty + 7, width: 34, height: 4, rx: 2, fill: H.C.plum }, g), w);
    }
    return { xs: xs, ys: ys, b: b, x1: o.x1, y1: o.y1 };
  }
  function path(H, g, pts, attrs) {
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
    var at = { d: d, fill: 'none', stroke: H.C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
    for (var a in attrs) at[a] = attrs[a];
    return H.el('path', at, g);
  }
  /* a curve through the data points (fx(t), fy(t)), t from t0 to t1 */
  function para(H, g, pan, fx, fy, t0, t1, attrs, n) {
    n = n || 80; var pts = [];
    for (var i = 0; i <= n; i++) { var t = t0 + (t1 - t0) * i / n; pts.push([pan.xs(fx(t)), pan.ys(fy(t))]); }
    return path(H, g, pts, attrs);
  }
  /* n firms' supply with cost constant c: Q = n q(P), from the shutdown price (min AVC) to the top of the panel or
     its right edge, whichever comes first. Returns the path and its top end (data units). */
  function supplyCurve(H, g, pan, n, c, attrs) {
    var p0 = F.psd(cp(c)), qm = pan.x1 / n, pTop = Math.min(pan.y1, smc(c, Math.max(qm, F.qsd(cp(c)))));
    var e = para(H, g, pan, function (P) { return n * qOf(c, P); }, function (P) { return P; }, p0, pTop, attrs);
    return { el: e, top: [n * qOf(c, pTop), pTop] };
  }
  /* the demand line Q = a - bP, clipped to the panel. Returns the path and its two ends (data units). */
  function demandLine(H, g, pan, a, b, attrs) {
    var pLo = Math.max(0, (a - pan.x1) / b), pHi = Math.min(pan.y1, a / b);
    var lo = [a - b * pLo, pLo], hi = [a - b * pHi, pHi];
    return { el: path(H, g, [[pan.xs(lo[0]), pan.ys(lo[1])], [pan.xs(hi[0]), pan.ys(hi[1])]], attrs), lo: lo, hi: hi };
  }
  /* the firm's SMC (from q = 0.5, near its bottom) and ATC, cut off at the top of the panel */
  function smcCurve(H, g, pan, c, attrs) {
    var qt = qOf(c, pan.y1);
    return { el: para(H, g, pan, function (q) { return q; }, function (q) { return smc(c, q); }, 0.5, qt, attrs), top: [qt, pan.y1] };
  }
  function sacCurve(H, g, pan, c, qEnd, attrs) {
    var qa = U.bisect(function (q) { return sac(c, q) - pan.y1; }, 0.2, BE.q);
    var qb = sac(c, qEnd) > pan.y1 ? U.bisect(function (q) { return sac(c, q) - pan.y1; }, BE.q, qEnd) : qEnd;
    return { el: para(H, g, pan, function (q) { return q; }, function (q) { return sac(c, q); }, qa, qb, attrs, 90), end: [qb, sac(c, qb)] };
  }
  var FAINT = { stroke: '#8b9396', 'stroke-width': 2.5, opacity: 0.6 };
  function trace(color) { return { stroke: color, 'stroke-width': 2.5, opacity: 0.3 }; }

  /* price marks on a panel's axis: a tick and the value; two close marks are pushed apart */
  function priceMarks(H, g, pan, marks, ts) {
    var ys = marks.map(function (m) { return pan.ys(m.P); }), gap = 21 * ts;
    if (marks.length === 2 && Math.abs(ys[0] - ys[1]) < gap) {
      var mid = (ys[0] + ys[1]) / 2, hi = ys[0] < ys[1] ? 0 : 1;
      ys[hi] = mid - gap / 2; ys[1 - hi] = mid + gap / 2;
    }
    marks.forEach(function (m, i) {
      var x = pan.b.L;
      H.el('line', { x1: x - 7, y1: pan.ys(m.P), x2: x, y2: pan.ys(m.P), stroke: m.color, 'stroke-width': 2.4 }, g);
      H.el('text', H.halo({ x: x - 11, y: ys[i] + 6 * ts, 'font-size': 18, 'font-weight': m.bold ? 750 : 500, 'text-anchor': 'end', fill: m.color }), g, m.text);
    });
  }
  /* a quantity mark under the x axis: ticks at the old and new values and one label "old → new" */
  function qMark(H, g, pan, v0, v1, fmt, row) {
    var y = pan.b.B, out = [];
    [v0, v1].forEach(function (v, i) {
      if (v == null || (i === 1 && Math.abs(v1 - v0) < 1e-9)) return;
      out.push(H.el('line', { x1: pan.xs(v), y1: y, x2: pan.xs(v), y2: y + 9, stroke: i ? H.C.plum : H.C.soft, 'stroke-width': 2.6 }, g));
    });
    var moved = v1 != null && Math.abs(v1 - v0) > 1e-9, x = moved ? (pan.xs(v0) + pan.xs(v1)) / 2 : pan.xs(v0);
    out.push(H.label(g, x, y + (row || 28), moved ? fmt(v0) + ' \u2192 ' + fmt(v1) : fmt(v0), moved ? H.C.plum : H.C.ink, { size: 18, anchor: 'middle', weight: 650 }));
    return out;
  }
  /* a sliding price on a panel's axis: the old price P0 stays (plum, turning grey once the price leaves it), the
     new price's tick slides with the line and its value counts; the value fades in as it moves clear of P0 */
  /* the axis shows whole dollars (the textbook's prices are whole: $26, $45); the sentences and tables give cents */
  function axP(v) { return '$' + Math.round(v); }
  function priceSlide(H, g, pan, P0, p, ts) {
    var C = H.C, x = pan.b.L, y0 = pan.ys(P0), y = pan.ys(p), dy = y - y0, gap = 21 * ts, mv = clamp01(Math.abs(dy) / (gap * 0.6));
    var c0 = mix(C.plum, C.mute, mv);
    H.el('line', { x1: x - 7, y1: y0, x2: x, y2: y0, stroke: c0, 'stroke-width': 2.4 }, g);
    H.el('text', H.halo({ x: x - 11, y: y0 + 6 * ts, 'font-size': 18, 'font-weight': mv > 0.5 ? 500 : 750, 'text-anchor': 'end', fill: c0 }), g, axP(P0));
    if (mv <= 0) return;
    H.el('line', { x1: x - 7, y1: y, x2: x, y2: y, stroke: C.plum, 'stroke-width': 2.4 }, g);
    var ty = y0 + (dy < 0 ? -1 : 1) * Math.max(Math.abs(dy), gap);
    op(H.el('text', H.halo({ x: x - 11, y: ty + 6 * ts, 'font-size': 18, 'font-weight': 750, 'text-anchor': 'end', fill: C.plum }), g, axP(p)), mv);
  }
  /* qMark for a moving value: as w goes from 0 to 1 the plain "v0" (centred on its tick) grows a fading-in " → v1"
     and slides to centre itself between the two ticks; v1 counts as it moves. One text, so nothing overlaps */
  function qSlide(H, g, pan, v0, v1, fmt, row, w, ts) {
    var y = pan.b.B, C = H.C, a = fmt(v0), x0 = pan.xs(v0);
    H.el('line', { x1: x0, y1: y, x2: x0, y2: y + 9, stroke: C.soft, 'stroke-width': 2.6 }, g);
    if (w <= 0) { H.label(g, x0, y + row, a, C.ink, { size: 18, anchor: 'middle', weight: 650 }); return; }
    op(H.el('line', { x1: pan.xs(v1), y1: y, x2: pan.xs(v1), y2: y + 9, stroke: C.plum, 'stroke-width': 2.6 }, g), w);
    var b = ' \u2192 ' + fmt(v1), cw = 0.55 * 18 * (ts || 1), wa = cw * a.length, wt = wa + cw * b.length;
    var left = (x0 - wa / 2) + ((x0 + pan.xs(v1)) / 2 - wt / 2 - (x0 - wa / 2)) * w;
    var tx = H.label(g, left, y + row, '', mix(C.ink, C.plum, w), { size: 18, weight: 650 });
    H.el('tspan', {}, tx, a);
    H.el('tspan', { 'fill-opacity': w.toFixed(3) }, tx, b);
  }
  /* how far a new curve's label has come out from under the old one's: 0 while they would collide, 1 once clear */
  function apart(px) { return clamp01((Math.abs(px) - 14) / 10); }
  /* a grey dot left at an earlier point, fading in as the live point moves away from it */
  function ghost(H, g, pan, q, p, qNow, pNow) {
    var d = Math.hypot(pan.xs(q) - pan.xs(qNow), pan.ys(p) - pan.ys(pNow));
    if (d > 1) op(H.dot(g, pan.xs(q), pan.ys(p), H.C.mute, 5), clamp01(d / 12));
  }
  function rectBetween(H, g, pan, q, pA, pB, good) {
    var y0 = pan.ys(Math.max(pA, pB)), y1 = pan.ys(Math.min(pA, pB));
    return H.el('rect', { x: pan.xs(0), y: y0, width: pan.xs(q) - pan.xs(0), height: Math.max(0.5, y1 - y0),
      fill: good ? H.C.greenWash : H.C.redWash, stroke: good ? H.C.green : H.C.red, 'stroke-width': 2 }, g);
  }
  /* put a label at the first candidate spot (baseline x, y, anchor) whose box is clear of the given curves
     (data functions of x, null where not drawn), horizontal lines (data y) and rectangles ([x0, x1, y0, y1] data) */
  function placeLabel(H, g, pan, text, color, cands, curves, lines, rects, ts, size) {
    var fl = clearFlags(pan, text, cands, curves, lines, rects, ts, size), i = fl.indexOf(true), pick = cands[Math.max(0, i)];
    return H.label(g, pick.x, pick.y, text, color, { size: size || 18, anchor: pick.anchor || 'start' });
  }
  /* for each candidate spot: is the label's box clear there? */
  function clearFlags(pan, text, cands, curves, lines, rects, ts, size) {
    size = size || 18;
    var w = 0.56 * size * ts * text.length, hgt = 0.78 * size * ts;
    function clear(c) {
      var x0 = c.anchor === 'end' ? c.x - w : c.x, x1 = x0 + w, y0 = c.y - hgt - 2, y1 = c.y + 4;
      if (x0 < pan.b.L + 2 || x1 > pan.b.R + 4) return false;
      for (var i = 0; i < curves.length; i++) for (var j = 0; j <= 24; j++) {
        var v = curves[i](pan.xs.inv(x0 + (x1 - x0) * j / 24));
        if (v != null && isFinite(v)) { var py = pan.ys(v); if (py > y0 - 3 && py < y1 + 3) return false; }
      }
      for (i = 0; i < lines.length; i++) { var ly = pan.ys(lines[i]); if (ly > y0 - 2 && ly < y1 + 2) return false; }
      for (i = 0; i < rects.length; i++) {
        var r = rects[i], rx0 = pan.xs(r[0]), rx1 = pan.xs(r[1]), ry0 = pan.ys(Math.max(r[2], r[3])), ry1 = pan.ys(Math.min(r[2], r[3]));
        if (x0 < rx1 && x1 > rx0 && y0 < ry1 && y1 > ry0) return false;
      }
      return true;
    }
    return cands.map(clear);
  }
  function priceLabelSpots(pan, P, ts) {
    var y = pan.ys(P), up = y - 9, dn = y + 20 * ts, L = pan.xs(0.15), R = pan.b.R - 4, M = pan.xs(pan.x1 * 0.3);
    return [{ x: L, y: up }, { x: R, y: up, anchor: 'end' }, { x: R, y: dn, anchor: 'end' }, { x: L, y: dn }, { x: M, y: up }, { x: M, y: dn }];
  }
  function smcFn(c) { return function (q) { return q >= 0.5 ? smc(c, q) : null; }; }
  function sacFn(c) { return function (q) { return q > 0.2 ? sac(c, q) : null; }; }
  /* a quantity: whole numbers plain (the textbook's 4, 5, 8, 10), others to two places */
  function q2(v) { v = Math.abs(v); return Math.abs(v - Math.round(v)) < 5e-7 ? String(Math.round(v)) : v.toFixed(2); }
  function n1(v) { v = +v; return Math.abs(v - Math.round(v)) < 5e-6 ? String(Math.round(v)) : v.toFixed(1); }
  function m2(v) { return (v < -1e-9 && +Math.abs(v).toFixed(2) !== 0 ? '\u2212' : '') + '$' + Math.abs(v).toFixed(2); }
  function comma0(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ================= 7.7  A demand shock, panel by panel ================= */
  var CH = W7.chain, CB = CH.base();
  /* where the shortage (or surplus) label sits in the market panel: the clear spot nearest the gap bar, clear of all
     four curves (D, D', S, S'), both price lines and the D' label at its foot. Worked out once per shock and size. */
  var gapCache = {};
  function gapSpot77(pm, s, text, ts, nar) {
    var key = s.key + '|' + nar + '|' + ts.toFixed(2) + '|' + Math.round(pm.b.R - pm.b.L);
    if (gapCache[key]) return gapCache[key];
    var w = 0.62 * 19 * ts * text.length, h = 0.78 * 19 * ts, A1 = CB.A + s.sh * CB.Q0;
    var curves = [function (Q) { return (CB.A - Q) / CH.B; }, function (Q) { return (A1 - Q) / CH.B; },
                  function (Q) { return Q >= F.qsd(cp(A0)) * CH.n ? smc(A0, Q / CH.n) : null; },
                  function (Q) { return Q >= F.qsd(cp(s.a1)) * CH.n ? smc(s.a1, Q / CH.n) : null; }];
    var foot = s.sh < 0 ? [pm.xs(Math.max(0, A1 - CH.B * 0)) - 40, pm.ys(0) - 40, pm.xs(Math.max(0, A1)) + 40, pm.ys(0) + 4] : null;
    var bx = (pm.xs(s.QsAt0) + pm.xs(s.QdAt0)) / 2, by = pm.ys(s.P0), best = null, bd = 1e9;
    for (var fx = 0; fx <= 1.0001; fx += 0.04) for (var fy = 0.06; fy <= 0.97; fy += 0.03) {
      var x0 = pm.b.L + 8 + fx * (pm.b.R - pm.b.L - w - 8), yb = pm.b.T + fy * (pm.b.B - pm.b.T), y0 = yb - h - 3, y1 = yb + 5, ok = true;
      for (var i = 0; i < curves.length && ok; i++) for (var j = 0; j <= 60; j++) {
        var v = curves[i](pm.xs.inv(x0 - 4 + (w + 8) * j / 60));
        if (v != null && isFinite(v)) { var py = pm.ys(v); if (py > y0 - 4 && py < y1 + 4) { ok = false; break; } }
      }
      [s.P0, s.P1].forEach(function (P) { var ly = pm.ys(P); if (ly > y0 - 4 && ly < y1 + 4) ok = false; });
      if (ok && foot && x0 < foot[2] && x0 + w > foot[0] && y0 < foot[3] && y1 > foot[1]) ok = false;
      if (!ok) continue;
      var d = Math.hypot(x0 + w / 2 - bx, (yb - by) * 1.5);
      if (d < bd) { bd = d; best = { x: x0, y: yb }; }
    }
    return (gapCache[key] = best || { x: pm.b.L + 8, y: pm.b.B - 10 });
  }
  var SH77 = { up: { sc: 'sub', m: 0.44 }, down: { sc: 'comp', m: 0.3 }, cost: { sc: 'input', m: 4 } };   // up: the textbook's 504 - 4P to 680 - 4P
  function s77(key) {
    var s = CH.solve(SH77[key]);
    s.key = key;
    s.Dsh = s.sh * CB.Q0;                 // market demand shift, units at every price
    s.dsh = s.Dsh / CH.N;                 // one consumer's shift
    s.QdAt0 = CH.D(s.sh, s.P0);           // at the old price, after the shock
    s.QsAt0 = CH.S(s.a1, s.P0);
    s.qAt0 = qOf(s.a1, s.P0);             // one firm at the old price on its (new) SMC
    s.xAt0 = CH.d(s.sh, s.P0);            // one consumer at the old price on her (new) demand
    s.gap = s.QdAt0 - s.QsAt0;            // > 0 shortage, < 0 surplus
    s.beNew = F.be(cp(s.a1)).P;
    return s;
  }
  /* where each step happens */
  var ACT77 = { dem: [null, 'cons', 'mkt', 'mkt', 'mkt', 'firm', 'firm', 'cons'], cost: [null, 'firm', 'mkt', 'mkt', 'mkt', 'firm', 'firm', 'cons'] };
  function firmQ(s, k) { return k >= 5 ? s.q1 : (!s.dem && k >= 1 ? s.qAt0 : s.q0); }
  function consX(s, k) { return k >= 7 ? s.x1 : (s.dem && k >= 1 ? s.xAt0 : s.x0); }
  function rows77(s, H) {
    var up = s.P1 > s.P0, r = [{ c: ['All three', 'Start: long-run equilibrium', H.money(s.P0) + ', profit $0'] }];
    if (s.dem) {
      var R = s.sh > 0;
      r.push({ c: ['Consumer', 'd shifts ' + (R ? 'right' : 'left'), (R ? '+' : '\u2212') + Math.abs(s.dsh).toFixed(2) + ' at every price'], tdc: [null, null, R ? 'up' : 'down'] });
      r.push({ c: ['Market', 'D shifts ' + (R ? 'right' : 'left'), (R ? '+' : '\u2212') + n1(Math.abs(s.Dsh)) + ' at every price'], tdc: [null, null, R ? 'up' : 'down'] });
      r.push({ c: ['Market', (s.gap > 0 ? 'Shortage' : 'Surplus') + ' at ' + H.money(s.P0), n1(s.QdAt0) + ' wanted, ' + n1(s.QsAt0) + ' made'] });
    } else {
      r.push({ c: ['Firm', 'SMC and ATC up ' + H.money(s.a1 - A0), 'q ' + q2(s.q0) + ' \u2192 ' + q2(s.qAt0) + ' at ' + H.money(s.P0)], tdc: [null, null, 'down'] });
      r.push({ c: ['Market', 'S shifts left', n1(s.Q0) + ' \u2192 ' + n1(s.QsAt0) + ' at ' + H.money(s.P0)], tdc: [null, null, 'down'] });
      r.push({ c: ['Market', 'Shortage at ' + H.money(s.P0), n1(s.QdAt0) + ' wanted, ' + n1(s.QsAt0) + ' made'] });
    }
    r.push({ c: ['Market', 'Price ' + (up ? 'rises' : 'falls'), H.money(s.P0) + ' \u2192 ' + H.money(s.P1)], tdc: [null, null, up ? 'up' : 'down'] });
    r.push({ c: ['Firm', 'Moves ' + (up ? 'up' : 'down') + ' its SMC' + (s.dem ? '' : '\u2032'), 'q ' + q2(firmQ(s, 4)) + ' \u2192 ' + q2(s.q1)], tdc: [null, null, s.q1 > firmQ(s, 4) ? 'up' : 'down'] });
    r.push({ c: ['Firm', s.pi1 > 0 ? 'Profit' : 'Loss', H.money(Math.abs(s.pi1)) + ' a period'], tdc: [null, null, s.pi1 > 0 ? 'good' : 'bad'] });
    r.push({ c: ['Consumer', s.x1 > s.x0 ? 'Buys more' : 'Buys less', 'x ' + q2(s.x0) + ' \u2192 ' + q2(s.x1)], tdc: [null, null, s.x1 > s.x0 ? 'up' : 'down'] });
    return r;
  }

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.7', num: '7.6',
    title: 'A demand shock, panel by panel',
    blurb: 'One shock, one link at a time: consumer demand, market demand, the price, then the price-taking firm and its profit.',
    sub: 'The textbook\'s honey market, three views: a typical farm (one of 100), the market and a typical consumer (one of 50). They start in long-run equilibrium at <i>P</i> = $26, the minimum of each farm\'s <i>ATC</i>, with demand <i>Q</i> = 504 &minus; 4<i>P</i>. Follow one shock through, one link at a time.',
    params: [{ key: 'shock', label: 'The shock', value: 'up', options: [
      { v: 'up', label: 'Substitute costs more' }, { v: 'down', label: 'Complement costs more' }, { v: 'cost', label: 'Input costs more' }] }],
    next: 'Next link', prev: 'Back one link',
    doneLabel: function () { return 'End of the chain'; },
    max: function () { return 7; },
    viewBox: [1000, 540],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'A demand shock starts with consumers and reaches firms through the price; a cost shock starts with firms and reaches consumers through the price. Each firm is a price taker: it never sees demand, only the price, and moves along its <i>SMC</i> to where <i>SMC</i> = <i>P</i>.',

    /* gliding: a step is a handful of numbers. The shifts (dc consumer demand, dm market demand, cf firm costs,
       cm market supply) go from 0 to 1 of the shock, p is the market price, pf the price the firm has answered,
       pc the price the consumer has answered; gap, e0, e1, trail and rect fade pieces in and out. */
    dur: 1100,
    at: function (k, P) {
      var s = s77(P.shock), a = ACT77[s.dem ? 'dem' : 'cost'][k];
      return { dc: s.dem && k >= 1 ? 1 : 0, dm: s.dem && k >= 2 ? 1 : 0, cf: !s.dem && k >= 1 ? 1 : 0, cm: !s.dem && k >= 2 ? 1 : 0,
        gap: k === 3 ? 1 : 0, e0: k <= 2 ? 1 : 0, e1: k >= 4 ? 1 : 0, p: k >= 4 ? s.P1 : s.P0, pf: k >= 5 ? s.P1 : s.P0, trail: k === 5 ? 1 : 0,
        rect: k >= 6 ? 1 : 0, pc: k >= 7 ? s.P1 : s.P0, act: { firm: a === 'firm' ? 1 : 0, mkt: a === 'mkt' ? 1 : 0, cons: a === 'cons' ? 1 : 0 } };
    },

    draw: function (svg, st, P, H) {
      var s = s77(P.shock), nar = layout(svg, this, H), ts = H.textScale || 1, C = H.C, el = H.el, self = this;
      var B = nar ? [0, 1, 2].map(function (i) { return { L: 96, R: 560, T: i * 380 + 104, B: i * 380 + 310 }; })
                  : [70, 395, 720].map(function (L) { return { L: L, R: L + 240, T: 112, B: 462 }; });
      var gA = el('g', {}, svg), gR = el('g', {}, svg), gM = el('g', {}, svg), gC = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var pf = panel(H, gA, B[0], { x1: 7, y1: 60, xLabel: 'q', yLabel: 'Price, cost', title: 'Typical firm', active: st.act.firm, ts: ts });
      var pm = panel(H, gA, B[1], { x1: 700, y1: 60, xLabel: 'Q', yLabel: 'Price', title: 'Market', active: st.act.mkt, ts: ts });
      var pc = panel(H, gA, B[2], { x1: 14, y1: 60, xLabel: 'x', yLabel: 'Price', title: 'Typical consumer', active: st.act.cons, ts: ts });
      var p = st.p, moved = Math.abs(p - s.P0) > 1e-6, dP = s.P1 - s.P0;

      /* prices: one dashed line through all three panels when they sit side by side, one per panel when stacked.
         The line slides; the old price stays behind, grey */
      (nar ? [pf, pm, pc] : [null]).forEach(function (pp) {
        var x0 = pp ? pp.b.L : pf.b.L, x1 = pp ? pp.b.R : pc.b.R, yp = (pp || pf).ys;
        if (moved) H.hline(gM, yp(s.P0), x0, x1, C.mute, '5 6', 1.6);
        H.hline(gM, yp(p), x0, x1, C.plum, '9 6', 2.4);
      });
      (nar ? [pf, pm, pc] : [pf]).forEach(function (pp) { priceSlide(H, gM, pp, s.P0, p, ts); });

      /* ---- firm: a cost shock slides SMC and ATC up; the firm's point rides its SMC ---- */
      var cNow = A0 + st.cf * (s.a1 - A0);
      if (st.cf > 0) smcCurve(H, gC, pf, A0, FAINT);   // the old SMC stays as a trace (the old ATC would crowd the panel)
      var cm = smcCurve(H, gC, pf, cNow, { stroke: C.orange }), ca = sacCurve(H, gC, pf, cNow, 6.6, { stroke: C.gold, 'stroke-width': 3.2 });
      var xm = pf.xs(cm.top[0]), ym = pf.ys(cm.top[1]) + 18 * ts, xa = pf.xs(ca.end[0]) + 6, ya = pf.ys(ca.end[1]) + 6 * ts;
      if (st.cf < 1) { op(H.label(gL, xm + 8, ym, 'SMC', C.orange), 1 - st.cf); op(H.label(gL, xa, ya, 'ATC', C.gold), 1 - st.cf); }
      if (st.cf > 0) { op(H.label(gL, xm - 10, ym, 'SMC\u2032', C.orange, { anchor: 'end' }), st.cf); op(H.label(gL, xa, ya, 'ATC\u2032', C.gold), st.cf); }
      var loss = s.pi1 < 0;
      var seq = spotSeq('77|' + P.shock + '|' + nar + '|' + ts.toFixed(2), 7, function (j) {
        var t = self.at(j, P), c = A0 + t.cf * (s.a1 - A0);
        return clearFlags(pf, 'P = MR', priceLabelSpots(pf, t.p, ts), [smcFn(c), sacFn(c)].concat(t.cf > 0 ? [smcFn(A0)] : []),
          Math.abs(t.p - s.P0) > 1e-6 ? [s.P0] : [], t.rect ? [[0, s.q1, s.P1, s.atc1]] : [], ts);
      });
      glideLabel(H, gL, priceLabelSpots(pf, p, ts), seq, st, 'P = MR', C.plum, 18, ts);
      if (st.rect > 0.001) {   // the profit (or loss) rectangle grows out from the price axis
        rectBetween(H, gR, pf, s.q1 * st.rect, s.P1, s.atc1, !loss);
        op(H.label(gL, pf.b.R, pf.ys(5.4), (loss ? 'loss ' : 'profit ') + H.money(Math.abs(s.pi1)), loss ? C.red : C.green, { anchor: 'end', size: 19 }), st.rect);
      }
      var qf = qOf(cNow, st.pf), qPrev = firmQ(s, 4);
      if (st.trail > 0.001 && Math.abs(qf - qPrev) > 1e-4)
        op(para(H, gD, pf, function (q) { return q; }, function (q) { return smc(cNow, q); }, qPrev, qf, { stroke: C.plum, 'stroke-width': 6 }, 20), st.trail);
      var wf = s.dem ? clamp01(4 * Math.abs(st.pf - s.P0) / Math.abs(dP)) : st.cf;
      if (wf > 0) op(H.dot(gD, pf.xs(s.q0), pf.ys(s.P0), C.mute, 5), wf);
      H.dot(gD, pf.xs(qf), pf.ys(st.pf), C.plum, 7);
      qSlide(H, gL, pf, s.q0, qf, q2, 28 * ts, wf, ts);

      /* ---- market: D (or S) slides, the shortage bar grows at the old price, then the price rises until it closes ---- */
      var shM = s.sh * st.dm, cM = A0 + st.cm * (s.a1 - A0);
      if (st.dm > 0) demandLine(H, gC, pm, CB.A, CH.B, FAINT);
      var D0 = demandLine(H, gC, pm, CB.A + shM * CB.Q0, CH.B, { stroke: C.blue }), Dz = demandLine(H, null, pm, CB.A, CH.B, {});
      H.label(gL, pm.xs(Dz.hi[0]) + 16, pm.ys(Dz.hi[1]) + 18 * ts, 'D', mix(C.blue, C.mute, st.dm));
      if (st.dm > 0) op(s.sh > 0 ? H.label(gL, pm.xs(D0.hi[0]) + 16, pm.ys(D0.hi[1]) + 18 * ts, 'D\u2032', C.blue)   // a left shift: label at its foot, clear of D
                                 : H.label(gL, pm.xs(D0.lo[0]) - 22, pm.ys(D0.lo[1]) - 12, 'D\u2032', C.blue, { anchor: 'end' }), st.dm * apart(pm.xs(D0.hi[0]) - pm.xs(Dz.hi[0])));
      if (st.cm > 0) supplyCurve(H, gC, pm, CH.n, A0, FAINT);
      var S1 = supplyCurve(H, gC, pm, CH.n, cM, { stroke: C.orange }), S0top = [CH.n * qOf(A0, pm.y1), pm.y1];
      H.label(gL, pm.xs(S0top[0]) + 8, pm.ys(S0top[1]) + 18 * ts, 'S', mix(C.orange, C.mute, st.cm));
      if (st.cm > 0) op(H.label(gL, pm.xs(S1.top[0]) - 10, pm.ys(S1.top[1]) + 18 * ts, 'S\u2032', C.orange, { anchor: 'end' }), st.cm);   // S' sits left of its top, S right of its own: they never meet
      var Qs = CH.S(cM, p), Qd = CH.D(shM, p), yy = pm.ys(p);
      if (st.gap > 0.001 && Math.abs(Qd - Qs) > 1e-6) {
        var Qe = Qs + st.gap * (Qd - Qs);
        el('line', { x1: pm.xs(Qs), y1: yy, x2: pm.xs(Qe), y2: yy, stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, gD);
        op(H.dot(gD, pm.xs(Qs), yy, C.orange, 6), st.gap); op(H.dot(gD, pm.xs(Qe), yy, C.blue, 6), st.gap);
        var gtx = (s.gap > 0 ? 'shortage: ' : 'surplus: ') + n1(Math.abs(s.QdAt0 - s.QsAt0)), gsp = gapSpot77(pm, s, gtx, ts, nar);
        op(H.label(gL, gsp.x, gsp.y, (s.gap > 0 ? 'shortage: ' : 'surplus: ') + n1(Math.abs(Qd - Qs)), C.red), st.gap);
      }
      if (st.e1 > 0 && moved) op(H.dot(gD, pm.xs(s.Q0), pm.ys(s.P0), C.mute, 5), st.e1);
      if (st.e0 > 0) op(H.dot(gD, pm.xs(s.Q0), pm.ys(s.P0), C.plum, 7), st.e0);
      if (st.e1 > 0) op(H.dot(gD, pm.xs(Qs), yy, C.plum, 7), st.e1);   // the new equilibrium rides S up as the price rises
      qSlide(H, gL, pm, s.Q0, Qs, n1, 28 * ts, st.e1 * clamp01(Math.abs(pm.xs(Qs) - pm.xs(s.Q0)) / 6), ts);

      /* ---- consumer: d slides; her point rides d, then slides along d to the new price ---- */
      var shC = s.sh * st.dc;
      if (st.dc > 0) demandLine(H, gC, pc, CB.A / CH.N, CH.B / CH.N, FAINT);
      var d1 = demandLine(H, gC, pc, (CB.A + shC * CB.Q0) / CH.N, CH.B / CH.N, { stroke: C.blue }), dz = demandLine(H, null, pc, CB.A / CH.N, CH.B / CH.N, {});
      H.label(gL, pc.xs(dz.hi[0]) + 13, pc.ys(dz.hi[1]) + 18 * ts, 'd', mix(C.blue, C.mute, st.dc));
      if (st.dc > 0) op(s.sh > 0 ? H.label(gL, pc.xs(d1.hi[0]) + 13, pc.ys(d1.hi[1]) + 18 * ts, 'd\u2032', C.blue)
                                 : H.label(gL, pc.xs(d1.lo[0]) - 20, pc.ys(d1.lo[1]) - 12, 'd\u2032', C.blue, { anchor: 'end' }), st.dc * apart(pc.xs(d1.hi[0]) - pc.xs(dz.hi[0])));
      var xc = CH.d(shC, st.pc), wc = s.dem ? st.dc : clamp01(4 * Math.abs(st.pc - s.P0) / Math.abs(dP));
      if (wc > 0) op(H.dot(gD, pc.xs(s.x0), pc.ys(s.P0), C.mute, 5), wc);
      H.dot(gD, pc.xs(xc), pc.ys(st.pc), C.plum, 7);
      qSlide(H, gL, pc, s.x0, xc, q2, 28 * ts, wc, ts);
    },

    table: function (k, P, H) {
      var rows = rows77(s77(P.shock), H).slice(0, k + 1);
      rows.forEach(function (r, i) { r.cls = i === k && k > 0 ? 'new' : ''; });
      return { head: ['Panel', 'What happens', 'Numbers'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var s = s77(P.shock), M = function (v) { return H.money(v); }, up = s.P1 > s.P0;
      if (k === 0) {
        var what = { up: 'the price of a substitute rises', down: 'the price of a complement rises', cost: 'the price of an input rises' }[s.key];
        return 'The market starts in long-run equilibrium at <b>' + M(s.P0) + '</b>: each firm makes ' + q2(s.q0) + ' units at zero profit, the market sells ' +
          n1(s.Q0) + ' and each consumer buys ' + q2(s.x0) + '. Then ' + what + '. Press <b>Next link</b>.';
      }
      if (s.dem) {
        var right = s.sh > 0;
        if (k === 1) return 'The price of a ' + (s.key === 'down' ? 'complement' : 'substitute') + ' rises, so each consumer wants ' + (right ? 'more' : 'less') +
          ' of this good at every price: her demand shifts ' + (right ? 'right' : 'left') + ', from d to d\u2032, by ' + Math.abs(s.dsh).toFixed(2) +
          ' units. At ' + M(s.P0) + ' she would now buy ' + q2(s.xAt0) + '.';
        if (k === 2) return 'Market demand adds up all ' + CH.N + ' consumers, so D shifts ' + (right ? 'right' : 'left') + ' too: by ' + CH.N + ' \u00d7 ' + Math.abs(s.dsh).toFixed(2) +
          ' = <b>' + n1(Math.abs(s.Dsh)) + ' units</b> at every price' + (right ? ', from <i>Q</i> = 504 &minus; 4<i>P</i> to ' + n1(CB.A + s.Dsh) + ' &minus; 4<i>P</i>.' : '.');
        if (k === 3) return 'At the old price of ' + M(s.P0) + ' consumers now want ' + n1(s.QdAt0) + ' units but firms still make ' + n1(s.QsAt0) + ': a <b>' +
          (right ? 'shortage' : 'surplus') + ' of ' + n1(Math.abs(s.gap)) + '</b>. The price has to ' + (right ? 'rise' : 'fall') + '.';
      } else {
        if (k === 1) return 'An input gets dearer, so every unit costs each firm ' + M(s.a1 - A0) + ' more: <b>SMC and ATC shift up by ' + M(s.a1 - A0) + '</b>, and the break-even price rises to ' +
          M(s.beNew) + '. At the old price of ' + M(s.P0) + ' each firm now makes only ' + q2(s.qAt0) + ' units.';
        if (k === 2) return 'Market supply adds up the ' + CH.n + ' firms, so S shifts up (to the left) too: at ' + M(s.P0) + ' the market now supplies ' + n1(s.QsAt0) +
          ' units, not ' + n1(s.Q0) + '.';
        if (k === 3) return 'Consumers still want ' + n1(s.QdAt0) + ' units at ' + M(s.P0) + ' but firms make only ' + n1(s.QsAt0) + ': a <b>shortage of ' +
          n1(s.gap) + '</b>. The price has to rise.';
      }
      if (k === 4) return 'The price ' + (up ? 'rises' : 'falls') + ' until supply meets ' + (s.dem ? 'the new demand' : 'demand') + ': <b>' + M(s.P0) + ' to ' + M(s.P1) +
        '</b>, and the market sells ' + n1(s.Q1) + ' units.';
      if (k === 5) return 'Each firm is a price taker: it reads ' + M(s.P1) + ' as its marginal revenue and moves ' + (s.q1 > firmQ(s, 4) ? 'up' : 'down') + ' its SMC' +
        (s.dem ? '' : '\u2032') + ' to where SMC = ' + M(s.P1) + ': from ' + q2(firmQ(s, 4)) + ' to <b>' + q2(s.q1) + ' units</b>.' +
        (s.dem ? '' : ' That is still fewer than the ' + q2(s.q0) + ' it made before the shock.');
      if (k === 6) {
        if (s.pi1 > 0) return 'At ' + q2(s.q1) + ' units its average total cost is ' + H.money(s.atc1, 2) + ', below the ' + M(s.P1) + ' price, so each firm makes a <b>profit of ' +
          M(s.pi1) + '</b> a period (the green rectangle). In the long run that profit draws new firms in.';
        return 'At ' + q2(s.q1) + ' units its average total cost is ' + H.money(s.atc1, 2) + ', above the ' + M(s.P1) + ' price, so each firm <b>loses ' + H.money(-s.pi1, 2) +
          '</b> a period (the red rectangle). The price is above the ' + M(F.psd(cp(s.a1))) + ' shutdown price (min AVC), so it keeps producing for now; in the long run, if losses last, some firms exit.';
      }
      if (s.dem) return 'Back to the consumer: at ' + M(s.P1) + ' she buys <b>' + q2(s.x1) + ' units</b> on d\u2032, ' + (s.x1 > s.x0 ? 'up' : 'down') + ' from ' + q2(s.x0) +
        '. The price ' + (up ? 'rose' : 'fell') + ' and yet she buys ' + (s.x1 > s.x0 ? 'more' : 'less') + ', because her demand shifted. Together the ' + CH.N + ' consumers buy ' + n1(s.Q1) + ', what the market sells.';
      return 'Back to the consumer: her demand did not move, so at the higher price of ' + M(s.P1) + ' she moves up along d and buys <b>' + q2(s.x1) +
        ' units</b> instead of ' + q2(s.x0) + '. Together the ' + CH.N + ' consumers buy ' + n1(s.Q1) + ', what the market sells.';
    }
  });

  /* ================= 7.8  Add one more firm ================= */
  var MK = W7.market;
  function fq(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(3); }
  function fQ(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1); }
  var NAMES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  var STRIPE = ['#a8431f', '#d4875f'];

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.8', num: '7.5',
    title: 'Add one more firm',
    blurb: 'Market supply built one identical firm at a time: at every price, add the quantities. Q = n \u00d7 q.',
    sub: 'Every firm has the textbook\'s benchmark costs, so each one supplies <i>q</i> = (4 + &radic;(3<i>P</i> &minus; 14)) / 3 units at any price from $6 (its shutdown price) up, and nothing below $6. Add identical firms one at a time and watch market supply, the horizontal sum, move out.',
    params: [{ key: 'P', label: 'Price line', value: 45, options: [{ v: 13, label: '$13' }, { v: 26, label: '$26' }, { v: 45, label: '$45' }] }],
    next: 'Add one more firm', prev: 'One firm fewer',
    doneLabel: function () { return 'Ten firms'; },
    min: function () { return 1; },
    max: function () { return 10; },
    keepStep: true,
    viewBox: [1000, 560],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'Market supply is the horizontal sum: at each price, add the quantities of all the firms (<i>Q</i> = <i>n</i> &times; <i>q</i>); never add prices. With more firms the curve starts further out (at <i>Q</i> = 2<i>n</i>, $6) and is flatter, because each $1 rise in price adds <i>n</i> times as many units. The textbook\'s 100 honey farms supply 300 at $13, 400 at $26 and 500 at $45.',

    /* gliding: a step is the number of firms, n. Mid-glide n is fractional, so the market curve Q = n q(P) stretches
       out smoothly and the newest firm's stripe grows along the price line */
    dur: 950,
    at: function (k) { return { n: k }; },

    draw: function (svg, st, P, H) {
      var nar = layout(svg, this, H), ts = H.textScale || 1, C = H.C, el = H.el, p = P.P, n = st.n, nT = st.k, q = MK.q(p);
      var B = nar ? [0, 1].map(function (i) { return { L: 96, R: 560, T: i * 570 + 106, B: i * 570 + 480 }; })
                  : [{ L: 90, R: 330, T: 98, B: 480 }, { L: 470, R: 910, T: 98, B: 480 }];
      var gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var pxPer = (B[0].B - B[0].T) / 50, yT = [10, 20, 30, 40, 50].filter(function (v) { return Math.abs(v - p) * pxPer > 21 * ts; });
      var xT1 = nar ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6], xT2 = nar ? [10, 20, 30, 40, 50] : [10, 20, 30, 40, 50, 60];
      var yF = function (v) { return '$' + v; }, maxX = nar ? 636 : 996;
      var pf = panel(H, gA, B[0], { x1: 6, y1: 50, xTicks: xT1, yTicks: yT, yFmt: yF, xLabel: 'q', yLabel: 'Price', title: 'One firm', ts: ts });
      var pm = panel(H, gA, B[1], { x1: 60, y1: 50, xTicks: xT2, yTicks: yT, yFmt: yF, xLabel: 'Q', yLabel: 'Price', title: 'Market: ' + nT + (nT === 1 ? ' firm' : ' firms'), active: 1, ts: ts });
      [pf, pm].forEach(function (pp) { priceMarks(H, gA, pp, [{ P: p, text: '$' + p, color: C.plum, bold: true }], ts); });

      /* the price line: through both graphs when they sit side by side */
      (nar ? [pf, pm] : [null]).forEach(function (pp) {
        H.hline(gS, (pp || pf).ys(p), pp ? pp.b.L : pf.b.L, pp ? pp.b.R : pm.b.R, C.plum, '9 6', 2.2);
      });

      /* m firms' supply (m may be fractional mid-glide): nothing below $6 (on the price axis), then from (2m, $6) up */
      var PS0 = F.psd(cp(A0)), QS0 = F.qsd(cp(A0));
      function sup(pp, m, attrs) {
        el('line', { x1: pp.xs(0), y1: pp.ys(0), x2: pp.xs(0), y2: pp.ys(PS0), stroke: attrs.stroke, 'stroke-width': attrs['stroke-width'] || 4, opacity: attrs.opacity }, gC);
        if (!attrs.opacity) H.hline(gC, pp.ys(PS0), pp.xs(0), pp.xs(QS0 * m), C.mute, '4 5', 1.6);
        var sc = supplyCurve(H, gC, pp, m, A0, attrs);
        if (!attrs.opacity) H.dot(gD, pp.xs(QS0 * m), pp.ys(PS0), C.orange, 6);
        return sc;
      }
      var sf = sup(pf, 1, { stroke: C.orange });
      H.label(gL, pf.xs(sf.top[0]) + 8, pf.ys(sf.top[1]) + 18 * ts, 's', C.orange, { italic: true });
      for (var i = 1; i < n - 1e-6; i++) sup(pm, i, trace(C.orange));   // each smaller market stays behind as a trace
      var sm = sup(pm, n, { stroke: C.orange });
      /* labels ride the curve: its name above its top end (kept inside the graph), its start beside its foot */
      var sl = 'S: ' + nT + (nT === 1 ? ' firm' : ' firms'), wl = 9.3 * ts * sl.length;
      H.label(gL, Math.max(pm.b.L + 72 * ts + wl / 2, Math.min(pm.xs(sm.top[0]), maxX - wl / 2)), pm.ys(sm.top[1]) - 10, sl, C.orange, { anchor: 'middle' });
      H.label(gL, pm.xs(QS0 * n) + 10, pm.ys(PS0) + 26 * ts, 'starts at Q = ' + Math.round(QS0 * n), C.orange, { size: 18 });

      /* the stripes: each firm's q, laid end to end along the price line; the newest one grows in */
      var h = 13, full = Math.floor(n + 1e-9), frac = n - full;
      el('rect', { x: pf.xs(0), y: pf.ys(p) - h / 2, width: pf.xs(q) - pf.xs(0), height: h, fill: STRIPE[0], stroke: '#fff', 'stroke-width': 1.5 }, gD);
      H.label(gL, pf.xs(q / 2), pf.ys(p) - 13, 'q = ' + fq(q), C.ink, { size: 18, anchor: 'middle' });
      for (i = 0; i < full + (frac > 1e-4 ? 1 : 0); i++)
        el('rect', { x: pm.xs(i * q), y: pm.ys(p) - h / 2, width: (pm.xs(q) - pm.xs(0)) * (i < full ? 1 : frac), height: h, fill: STRIPE[i % 2], stroke: '#fff', 'stroke-width': 1.5 }, gD);
      /* the total sits just past the stripes' end, or, where that would run off the graph, under the stripes and
         ending at their end. If the two ends of a glide differ, the label travels from one spot to the other */
      var txt = nT === 1 ? 'Q = ' + fq(q) : 'Q = ' + nT + ' \u00d7 ' + fq(q) + ' = ' + fQ(nT * q), xe = pm.xs(n * q), wq = 10.4 * ts * txt.length;
      var fits = function (m) { return pm.xs(m * q) + 14 + wq <= maxX; };
      var spotQ = function (right) { return right ? [xe + 14, pm.ys(p) + 6 * ts] : [xe - 4 - wq, pm.ys(p) + h / 2 + 20 * ts]; };
      var qa = spotQ(fits(st.from)), qb = spotQ(fits(nT)), tq = st.t == null ? 1 : st.t;
      H.label(gL, qa[0] + (qb[0] - qa[0]) * tq, qa[1] + (qb[1] - qa[1]) * tq, txt, C.plum, { weight: 750 });
    },

    table: function (k, P, H) {
      var q = MK.q(P.P), rows = [];
      for (var n = 1; n <= k; n++) rows.push({ cls: n === k ? 'new' : '', c: [n, 'Q = ' + 2 * n, n === 1 ? fq(q) : fQ(n * q)], tdc: [null, null, n === k ? 'up' : null] });
      return { head: ['Firms (<i>n</i>)', 'Supply starts at $6', '<i>Q</i> supplied at $' + P.P], rows: rows };
    },

    say: function (k, P, dir, H) {
      var p = P.P, q = MK.q(p), n = k, Q = fQ(n * q);
      var each = 'At $' + p + ' each firm supplies ' + fq(q) + ' units, where its SMC is $' + p;
      if (dir === 'param') return 'The price line is now at <b>$' + p + '</b>. ' + each + ', so ' + (n === 1 ? 'one firm supplies ' + fq(q) : n + ' firms supply ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + '</b>') + '.';
      if (n === 1) return 'Start with <b>one firm</b>. ' + each + '. Below $6, its shutdown price, it supplies nothing. With one firm, market supply is just this firm\'s supply.';
      if (dir === 'prev') return 'One firm leaves, so ' + NAMES[n] + ' are left. At $' + p + ' the market supplies ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + '</b> units, and its supply starts at Q = ' + 2 * n + ' at $6.';
      var s = 'Firm ' + n + ' joins, with the same costs. At $' + p + ' it also supplies ' + fq(q) + (Math.abs(q - Math.round(q)) < 1e-9 ? ' units' : '') + ', so the market supplies ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + ' units</b>, and market supply now starts at Q = ' + 2 * n + ' at $6.';
      if (n === 10) s += ' Same price, ' + NAMES[n] + ' times the quantity: add quantities across firms at each price, never prices. The textbook\'s county has 100 such farms: ' + fQ(100 * q) + ' units at $' + p + '.';
      return s;
    }
  });

  /* ================= 7.9  Demand rises: firms enter ================= */
  var LR = W7.longrun, LP = LR.defaults(), LS = LR.solve(LP), NLR = LS.nLR;
  /* entry slows as profit shrinks; the last wave lands on the long-run firm count (the textbook's 144 farms) */
  var N0 = LP.n0, SEQ = { enter: [N0, 115, 127, 136, 141, NLR], exit: [200, 180, 166, 156, 149, NLR] };
  /* the market at step k: n firms, price, one firm's q, ATC and profit, market Q */
  function st79(mode, k) {
    var o;
    if (mode === 'enter') {
      if (k <= 1) o = LR.at(LP, N0, LP.A0);
      else o = LR.at(LP, SEQ.enter[Math.min(k, 7) - 2], LP.A1);
      if (k === 1) { o.shortage = true; o.Qd = LP.A1 - LP.B * o.P; }
    } else o = LR.at(LP, SEQ.exit[Math.min(k, 5)], LP.A1);
    o.sac = o.atc;   // ATC, under the name the drawing code uses
    o.lrs = (mode === 'enter' && k === 8) || (mode === 'exit' && k === 6);
    return o;
  }
  function whole(n) { return Math.abs(n - Math.round(n)) < 1e-6; }
  function nTxt(n) { return n === NLR && !whole(n) ? 'about ' + Math.round(n) : String(Math.round(n)); }
  /* the firm count on the S label while it slides: whole firms ("about" only if the long run is not a whole number) */
  function nCount(n) { return Math.abs(n - NLR) < 1e-6 && !whole(n) ? 'about ' + Math.round(n) : String(Math.round(n)); }
  var P0_79 = LR.srP(LP, N0, LP.A0);
  /* step k as gliding numbers (see the spec's at) */
  function at79(mode, k) {
    if (mode === 'exit') return { dUp: 1, n: SEQ.exit[Math.min(k, 5)], pw: 1, sh: 0, fa: k === 0 ? 1 : 0, lrs: k === 6 ? 1 : 0 };
    return { dUp: k >= 1 ? 1 : 0, n: k <= 2 ? N0 : SEQ.enter[Math.min(k, 7) - 2], pw: k >= 2 ? 1 : 0, sh: k === 1 ? 1 : 0, fa: k === 2 ? 1 : 0, lrs: k === 8 ? 1 : 0 };
  }
  /* the market for (possibly in-between) numbers t: demand Q = A - BP, the price (held at $26 until pw = 1, then
     the short-run price for n firms), one firm's q, ATC and profit, what the firms make (Q) and what buyers want (Qd) */
  function pt79(mode, t) {
    var A = mode === 'exit' ? LP.A1 : LP.A0 + t.dUp * (LP.A1 - LP.A0), Pe = LR.srP(LP, t.n, A);
    var P = t.pw >= 1 ? Pe : (1 - t.pw) * P0_79 + t.pw * Pe, q = qOf(A0, P), c = sac(A0, q);
    return { n: t.n, A: A, P: P, q: q, sac: c, pi: q * (P - c), Q: t.n * q, Qd: A - LP.B * P };
  }
  var steps79Cache = {};
  function steps79(mode) {
    if (!steps79Cache[mode]) { steps79Cache[mode] = []; for (var k = 0; k <= (mode === 'exit' ? 6 : 8); k++) steps79Cache[mode].push(pt79(mode, at79(mode, k))); }
    return steps79Cache[mode];
  }
  function invD(A) { return function (Q) { return (A - Q) / LP.B; }; }
  function invS(n) { return function (Q) { return Q >= F.qsd(cp(A0)) * n ? smc(A0, Q / n) : null; }; }
  /* where the shortage label sits under its bar: the first spot (worked out once, at the shortage step) that no
     curve crosses. Returns the fraction along the bar, the drop below it and the label's width */
  var shortCache = {};
  function shortSpot(pm, ts, nar) {
    var key = nar + '|' + ts.toFixed(2);
    if (!shortCache[key]) {
      var s = steps79('enter')[1], yy = pm.ys(s.P), wl = 0.56 * 19 * ts * 13, cands = [];
      [28, 48, 68, 88].forEach(function (dy) { [0.5, 0.65, 0.35, 0.8, 0.2].forEach(function (f) {
        cands.push({ x: pm.xs(s.Q + f * (s.Qd - s.Q)) - wl / 2, y: yy + dy * ts, f: f, dy: dy }); }); });
      var fl = clearFlags(pm, 'shortage: ' + comma0(s.Qd - s.Q), cands, [invD(LP.A0), invD(LP.A1), invS(N0)], [], [], ts, 19), c = cands[Math.max(0, fl.indexOf(true))];
      shortCache[key] = { f: c.f, dy: c.dy, w: wl };
    }
    return shortCache[key];
  }


  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.9', num: '7.7',
    title: 'Demand rises: firms enter',
    blurb: 'Profit draws firms in, wave by wave, until price is back at minimum average cost: the long-run supply curve is flat.',
    sub: 'The textbook\'s honey market (section 7.8): every farm has the benchmark costs (minimum <i>ATC</i> = minimum <i>LAC</i> = $26 at <i>q</i> = 4), and in the long run farms can enter or leave. Demand rises from <i>D</i> (<i>Q</i> = 504 &minus; 4<i>P</i>) to <i>D</i>&prime; (<i>Q</i> = 680 &minus; 4<i>P</i>). Step through the short run, then each wave of entry.',
    params: [{ key: 'mode', label: 'Case', value: 'enter', options: [{ v: 'enter', label: 'Demand rises: entry' }, { v: 'exit', label: 'Too many firms: exit' }] }],
    next: function (k, P) { return P.mode === 'exit' ? (k >= 5 ? 'Draw the long run' : 'Firms leave') : (k === 0 ? 'Demand rises' : k === 1 ? 'Short run' : k >= 7 ? 'Draw the long run' : 'Firms enter'); },
    prev: 'Back',
    doneLabel: function () { return 'Long run reached'; },
    max: function (P) { return P.mode === 'exit' ? 6 : 8; },
    viewBox: [1000, 560],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'Zero economic profit means each firm earns exactly its opportunity cost. With constant costs every new firm has the same cost curves, so entry or exit stops only at <i>P</i> = <i>LMC</i> = minimum <i>LAC</i>: the long-run supply curve (<i>LRS</i>) is flat at $26.',

    /* gliding: a step is dUp (how far demand has shifted, 0 to 1), n (firms, fractional mid-glide so S slides),
       pw (0: the price is held at $26, 1: the price clears the market), sh (the shortage on show), fa (the firm's
       panel is the active one) and lrs (how much of the long-run supply line is drawn). The price, each firm's q,
       its rectangle and the market point are all worked out from those, so they move together. */
    dur: 1100,
    at: function (k, P) { return at79(P.mode, k); },

    draw: function (svg, st, P, H) {
      var mode = P.mode, nar = layout(svg, this, H), ts = H.textScale || 1, C = H.C, el = H.el, self = this, X = mode === 'exit' ? 1200 : 1000;
      var B = nar ? [0, 1].map(function (i) { return { L: 96, R: 560, T: i * 570 + 106, B: i * 570 + 480 }; })
                  : [{ L: 84, R: 344, T: 98, B: 470 }, { L: 486, R: 910, T: 98, B: 470 }];
      var gA = el('g', {}, svg), gR = el('g', {}, svg), gS = el('g', {}, svg), gC = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var yF = function (v) { return '$' + v; };
      var pf = panel(H, gA, B[0], { x1: 7, y1: 60, xTicks: [1, 2, 3, 4, 5, 6], yTicks: [10, 20, 30, 40, 50, 60], yFmt: yF, xLabel: 'q', yLabel: 'Price, cost', title: 'Typical firm', active: st.fa, ts: ts });
      var xt = mode === 'exit' ? [300, 600, 900, 1200] : [250, 500, 750, 1000];
      if (nar) xt = xt.slice(0, 3);   // the last tick would meet the axis name
      var pm = panel(H, gA, B[1], { x1: X, y1: 60, xTicks: xt, yTicks: [10, 20, 30, 40, 50, 60], yFmt: yF, xLabel: 'Q', yLabel: 'Price', title: 'Market', active: 1 - st.fa, ts: ts });
      var m = pt79(mode, st), steps = steps79(mode), seen = Math.max(st.k, st.from);
      var prev = st.k > 0 ? steps[st.k - 1] : null;

      /* price lines: the previous step's price faint (fading in when stepping back), the live price plum */
      (nar ? [pf, pm] : [null]).forEach(function (pp) {
        var x0 = pp ? pp.b.L : pf.b.L, x1 = pp ? pp.b.R : pm.b.R, yp = (pp || pf).ys;
        if (prev && Math.abs(prev.P - m.P) > 1e-4) op(H.hline(gS, yp(prev.P), x0, x1, C.mute, '5 6', 1.5), st.from > st.k ? st.t : 1);
        H.hline(gS, yp(m.P), x0, x1, C.plum, '9 6', 2.4);
      });

      /* ---- firm: its point slides along SMC with the price, and the rectangle between P and ATC follows ---- */
      var cm = smcCurve(H, gC, pf, A0, { stroke: C.orange }), ca = sacCurve(H, gC, pf, A0, 6.6, { stroke: C.gold, 'stroke-width': 3.2 });
      H.label(gL, pf.xs(cm.top[0]) + 8, pf.ys(cm.top[1]) + 18 * ts, 'SMC', C.orange);
      H.label(gL, pf.xs(ca.end[0]) + 6, pf.ys(ca.end[1]) + 22 * ts, 'ATC', C.gold);
      var good = m.pi > 0.005, bad = m.pi < -0.005;
      var seq = spotSeq('79f|' + mode + '|' + nar + '|' + ts.toFixed(2), steps.length - 1, function (j) {
        var a = steps[j];
        return clearFlags(pf, 'P = MR', priceLabelSpots(pf, a.P, ts), [smcFn(A0), sacFn(A0)], [],
          Math.abs(a.pi) > 0.005 ? [[0, a.q, a.P, a.sac]] : [], ts);
      });
      glideLabel(H, gL, priceLabelSpots(pf, m.P, ts), seq, st, 'P = MR', C.plum, 18, ts);
      if (good || bad) rectBetween(H, gR, pf, m.q, m.P, m.sac, good);
      if (st.sh < 0.999) op(H.label(gL, pf.b.R + 10, pf.ys(5.4), good ? 'profit ' + m2(m.pi) + ' per firm' : bad ? 'loss ' + m2(-m.pi) + ' per firm' : 'zero profit',
        good ? C.green : bad ? C.red : C.ink, { anchor: 'end', size: 19 }), 1 - st.sh);
      for (var j = 0; j < st.k; j++) ghost(H, gD, pf, steps[j].q, steps[j].P, m.q, m.P);   // where the firm has been (earlier steps)
      H.dot(gD, pf.xs(m.q), pf.ys(m.P), C.plum, 7);
      qMark(H, gL, pf, m.q, null, q2, 50 * ts);

      /* ---- market: D slides to D'; S slides with the number of firms; earlier S curves stay as traces ---- */
      if (mode === 'enter') {
        demandLine(H, gC, pm, LP.A0, LP.B, st.dUp > 0 ? FAINT : { stroke: C.blue });
        var Dz = demandLine(H, null, pm, LP.A0, LP.B, {});
        H.label(gL, pm.xs(Dz.lo[0]) + 8, pm.ys(Dz.lo[1]) + 6 * ts, 'D', mix(C.blue, C.mute, st.dUp));
      }
      if (st.dUp > 0) {
        var D1 = demandLine(H, gC, pm, m.A, LP.B, { stroke: C.blue });
        op(H.label(gL, pm.xs(D1.lo[0]) + 8, pm.ys(D1.lo[1]) + 6 * ts, mode === 'exit' ? 'D' : 'D\u2032', C.blue), mode === 'exit' ? 1 : st.dUp);
      }
      var traced = {};
      for (j = 0; j <= seen; j++) {
        var nv = steps[j].n;
        if (!traced[nv] && (mode === 'enter' ? nv < m.n - 0.5 : nv > m.n + 0.5)) { traced[nv] = 1; supplyCurve(H, gC, pm, nv, A0, trace(C.orange)); }
      }
      var sm = supplyCurve(H, gC, pm, m.n, A0, { stroke: C.orange });
      var sl = 'S: ' + nCount(m.n) + ' firms', sx = pm.xs(sm.top[0]);
      H.label(gL, Math.min(sx, pm.b.R + 30 - 5.2 * ts * sl.length), pm.ys(sm.top[1]) - 10, sl, C.orange, { anchor: 'middle' });

      /* the shortage: at the held price, the gap between what the firms make and what buyers want. It opens as D
         slides and closes as the price rises */
      var yy = pm.ys(m.P), gpx = pm.xs(m.Qd) - pm.xs(m.Q), g = st.sh * clamp01(gpx / 12);
      if (st.sh > 0.001 && gpx > 1) {
        el('line', { x1: pm.xs(m.Q), y1: yy, x2: pm.xs(m.Qd), y2: yy, stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, gD);
        op(H.dot(gD, pm.xs(m.Q), yy, C.orange, 6), g); op(H.dot(gD, pm.xs(m.Qd), yy, C.blue, 6), g);
        var sl79 = shortSpot(pm, ts, nar), full = steps[1].Qd - steps[1].Q;
        op(H.label(gL, pm.xs(m.Q + sl79.f * (m.Qd - m.Q)) - sl79.w / 2, yy + sl79.dy * ts, 'shortage: ' + comma0(m.Qd - m.Q), C.red, { size: 19 }),
          st.sh * clamp01(((m.Qd - m.Q) / full - 0.7) / 0.25));
      }
      for (j = 0; j < st.k; j++) ghost(H, gD, pm, steps[j].Q, steps[j].P, m.Q, m.P);
      if (g < 1) op(H.dot(gD, pm.xs(m.Q), yy, C.plum, 7), 1 - g);
      qMark(H, gL, pm, m.Q, null, comma0, 50 * ts);
      var lpS = function (Pv) { var y = pm.ys(Pv); return [{ x: pm.b.R, y: y - 10, anchor: 'end' }, { x: pm.b.R, y: y + 24 * ts, anchor: 'end' },
        { x: pm.xs(0.72 * X), y: y - 10, anchor: 'end' }, { x: pm.xs(0.72 * X), y: y + 24 * ts, anchor: 'end' }, { x: pm.b.L + 10, y: y - 10 }, { x: pm.b.L + 10, y: y + 24 * ts }]; };
      var seqM = spotSeq('79m|' + mode + '|' + nar + '|' + ts.toFixed(2), steps.length - 1, function (j) {
        var a = steps[j];
        return clearFlags(pm, 'P = $0.00', lpS(a.P), [invD(LP.A1), invS(a.n)].concat(mode === 'enter' ? [invD(LP.A0)] : []), [], [], ts, 19);
      });
      glideLabel(H, gL, lpS(m.P), seqM, st, 'P = ' + H.money(m.P, 2), C.plum, 19, ts);

      /* ---- the long run: LRS draws itself along its length ---- */
      if (st.lrs > 0.001) {
        H.part(path(H, gS, [[pm.xs(0), pm.ys(LS.Pstar)], [pm.xs(X), pm.ys(LS.Pstar)]], { stroke: C.purple, 'stroke-width': 5 }), st.lrs);
        op(H.label(gL, pm.b.L + 10, pm.ys(LS.Pstar) + 26 * ts, 'LRS', C.purple, { weight: 800 }), st.lrs);
        if (mode === 'enter') { op(H.dot(gD, pm.xs(LS.Q0), pm.ys(LS.Pstar), C.purple, 7), st.lrs); op(H.dot(gD, pm.xs(LS.QLR), pm.ys(LS.Pstar), C.purple, 7), st.lrs); }
      }
    },

    table: function (k, P, H) {
      var mode = P.mode, rows = [], top = mode === 'exit' ? Math.min(k, 5) : Math.min(k, 7);
      for (var i = 0; i <= top; i++) {
        if (mode === 'enter' && i === 1) continue;   // demand moves, nothing settles yet
        var s = st79(mode, i);
        rows.push({ cls: i === k && k > 0 ? 'new' : '', c: [nTxt(s.n), H.money(s.P, 2), m2(s.pi), comma0(s.Q)],
          tdc: [null, null, s.pi > 0.005 ? 'good' : s.pi < -0.005 ? 'bad' : null, null] });
      }
      return { head: ['Firms (<i>n</i>)', 'Price', 'Profit per firm', 'Market <i>Q</i>'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var mode = P.mode, s = st79(mode, k), p = k > 0 ? st79(mode, k - 1) : null, M = function (v) { return H.money(v, 2); };
      if (mode === 'enter') {
        if (k === 0) return 'The industry starts in long-run equilibrium: <b>' + N0 + ' farms</b>, each making ' + q2(s.q) + ' units at <b>' + M(s.P) +
          '</b>, the minimum of its average total cost, so profit is zero. The market sells ' + comma0(s.Q) + ' units.';
        if (k === 1) return 'Demand rises from D to D\u2032. At ' + M(s.P) + ' buyers now want ' + comma0(s.Qd) + ' units but the ' + N0 + ' farms make only ' +
          comma0(s.Q) + ': a <b>shortage of ' + comma0(s.Qd - s.Q) + '</b>.';
        if (k === 2) return 'In the short run no firm can enter, so the price jumps to <b>' + M(s.P) + '</b>. Each firm moves up its SMC to ' + q2(s.q) +
          ' units and earns a <b>profit of ' + M(s.pi) + '</b> a period (the green rectangle).';
        if (k <= 6) return 'Profit draws in <b>' + (s.n - p.n) + ' new firms</b> (' + s.n + ' in all). Market supply shifts right, the price falls to ' + M(s.P) +
          ' and profit per firm shrinks to ' + M(s.pi) + '.';
        if (k === 7) return (whole(s.n) ? Math.round(s.n - p.n) + ' more firms enter, <b>' : 'About ' + Math.round(s.n - p.n) + ' more firms enter, <b>about ') + Math.round(s.n) + '</b> in all. The price is back at <b>' + M(s.P) +
          '</b>, the minimum of LAC (P = LMC = min LAC), so profit is zero and entry stops. The market now sells ' + comma0(s.Q) + ' units instead of ' + comma0(LS.Q0) + '.';
        return 'Join the two long-run equilibria, ' + comma0(LS.Q0) + ' units and ' + comma0(LS.QLR) + ' units, both at ' + M(LS.Pstar) +
          ': that is the <b>long-run supply curve, LRS</b>. With constant costs it is flat. In the long run, more demand means more firms, not a higher price.';
      }
      if (k === 0) return 'Too many firms: <b>' + SEQ.exit[0] + '</b> share demand D, so the price is only <b>' + M(s.P) + '</b>, below average total cost (' + M(s.sac) +
        '). Each firm <b>loses ' + M(-s.pi) + '</b> a period (the red rectangle). The price is above the $6 shutdown price, so in the short run each keeps producing; exit is a long-run choice.';
      if (k <= 4) return 'Losses drive <b>' + (p.n - s.n) + ' firms</b> out (' + s.n + ' left). Market supply shifts left, the price rises to ' + M(s.P) +
        ' and the loss per firm shrinks to ' + M(-s.pi) + '.';
      if (k === 5) return (whole(s.n) ? Math.round(p.n - s.n) + ' more firms leave, <b>' : 'About ' + Math.round(p.n - s.n) + ' more firms leave, <b>about ') + Math.round(s.n) + '</b> are left. The price is back at <b>' + M(s.P) +
        '</b>, the minimum of LAC, so profit is zero and exit stops. The market sells ' + comma0(s.Q) + ' units.';
      return 'Too many firms or too few, the industry ends at ' + M(LS.Pstar) + ', the minimum of average cost: the <b>long-run supply curve, LRS</b>, is flat at that price. Only the number of firms adjusts.';
    }
  });
})();
