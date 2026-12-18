/* Week 7 step animations, part 3: the market.
 *   7.7  A demand shock, panel by panel (typical firm, market, typical consumer)
 *   7.8  Add one more firm (market supply is the horizontal sum)
 *   7.9  Demand rises: firms enter (long-run entry and exit)
 * Every firm is the course firm from week7-viz.html: TC = q^3/3 - 2q^2 + 7q + 5, SMC = q^2 - 4q + 7, shutdown $4 at
 * q = 3, break-even $5.51 at q = 3.58, supply q = 2 + sqrt(P - 3) at or above $4. All numbers come from
 * assets/predict/week7/models.js (window.W7): W7.chain for 7.7, W7.market for 7.8, W7.longrun for 7.9.
 *
 * Two or three graphs side by side are too small on a phone, so each spec has a wide and a stacked layout:
 * draw() reads the width of the graph box, sets the svg viewBox to match (spec.viewBox or spec.viewBoxNarrow) and
 * redraws if the box crosses the breakpoint later. The stacked viewBox is already 640 wide, so these specs cap
 * the engine's small-screen text scaling at maxTextScale 1.35. */
(function () {
  'use strict';
  var W7 = window.W7, F = W7.firm, U = W7.util;
  function cp(c) { return { c: c, F: 5 }; }
  function smc(c, q) { return F.smc(cp(c), q); }
  function sac(c, q) { return F.sac(cp(c), q); }
  function qOf(c, P) { return F.supply(cp(c), P); }
  var BE = F.be(cp(7));   // q 3.584, P $5.509

  /* ---------------- shared drawing ---------------- */
  var NARROW = 600, TSCALE = 1.35;
  var watched = typeof WeakMap === 'function' ? new WeakMap() : null;
  /* the engine's small-screen text factor (anim.js wantScale), so label widths can be estimated */
  function textScale(svg, spec) {
    var w = svg.getBoundingClientRect ? svg.getBoundingClientRect().width : 0;
    return w ? Math.min(spec.maxTextScale || 1.8, Math.max(1, 640 / w)) : 1;
  }
  /* pick the wide or the stacked layout from the width of the graph box; returns true when stacked */
  function layout(svg, spec, k, P, H) {
    var host = svg.parentNode, w = host && host.clientWidth ? host.clientWidth : 1000, nar = w < NARROW;
    var vb = nar ? spec.viewBoxNarrow : spec.viewBox;
    svg.setAttribute('viewBox', '0 0 ' + vb[0] + ' ' + vb[1]);
    if (watched && host && window.ResizeObserver) {
      var rec = watched.get(svg);
      if (!rec) {
        rec = {}; watched.set(svg, rec);
        new ResizeObserver(function () {
          if (((host.clientWidth || 1000) < NARROW) === rec.nar) return;
          while (svg.firstChild) svg.removeChild(svg.firstChild);
          rec.spec.draw(svg, rec.k, rec.P, rec.H, 'stay');
          var f = textScale(svg, rec.spec);   // as the engine does after its own draws
          if (f !== 1) svg.querySelectorAll('text').forEach(function (t) {
            t.setAttribute('font-size', ((parseFloat(t.getAttribute('font-size')) || 16) * f).toFixed(1));
          });
        }).observe(host);
      }
      rec.spec = spec; rec.k = k; rec.P = P; rec.H = H; rec.nar = nar;
    }
    return nar;
  }

  /* one graph: axes, a title above it (plum and underlined when the step happens in this panel) */
  function panel(H, g, b, o) {
    var xs = H.lin(0, o.x1, b.L, b.R), ys = H.lin(0, o.y1, b.B, b.T);
    H.axes(g, { xs: xs, ys: ys, x0: 0, x1: o.x1, y0: 0, y1: o.y1, xTicks: o.xTicks, yTicks: o.yTicks, xFmt: o.xFmt, yFmt: o.yFmt,
                xLabel: o.xLabel, yLabel: o.yLabel });
    if (o.title) {
      var ty = b.T - 40 - 27 * (o.ts || 1);
      H.el('text', { x: b.L - 10, y: ty, 'font-size': 21, 'font-weight': 800, fill: o.active ? H.C.plum : H.C.soft }, g, o.title);
      if (o.active) H.el('rect', { x: b.L - 10, y: ty + 7, width: 34, height: 4, rx: 2, fill: H.C.plum }, g);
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
  /* n firms' supply with cost constant c: Q = n q(P), from the shutdown price c - 3 to the top of the panel or its
     right edge, whichever comes first. Returns the path and its top end (data units). */
  function supplyCurve(H, g, pan, n, c, attrs) {
    var p0 = c - 3, qm = pan.x1 / n, pTop = Math.min(pan.y1, c - 4 + (qm - 2) * (qm - 2));
    var e = para(H, g, pan, function (P) { return n * qOf(c, P); }, function (P) { return P; }, p0, pTop, attrs);
    return { el: e, top: [n * qOf(c, pTop), pTop] };
  }
  /* the demand line Q = a - bP, clipped to the panel. Returns the path and its two ends (data units). */
  function demandLine(H, g, pan, a, b, attrs) {
    var pLo = Math.max(0, (a - pan.x1) / b), pHi = Math.min(pan.y1, a / b);
    var lo = [a - b * pLo, pLo], hi = [a - b * pHi, pHi];
    return { el: path(H, g, [[pan.xs(lo[0]), pan.ys(lo[1])], [pan.xs(hi[0]), pan.ys(hi[1])]], attrs), lo: lo, hi: hi };
  }
  /* the firm's SMC (from q = 1, where it is $4 for c = 7) and SAC, cut off at the top of the panel */
  function smcCurve(H, g, pan, c, attrs) {
    var qt = 2 + Math.sqrt(pan.y1 - c + 4);
    return { el: para(H, g, pan, function (q) { return q; }, function (q) { return smc(c, q); }, 1, qt, attrs), top: [qt, pan.y1] };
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
  function rectBetween(H, g, pan, q, pA, pB, good) {
    var y0 = pan.ys(Math.max(pA, pB)), y1 = pan.ys(Math.min(pA, pB));
    return H.el('rect', { x: pan.xs(0), y: y0, width: pan.xs(q) - pan.xs(0), height: Math.max(0.5, y1 - y0),
      fill: good ? H.C.greenWash : H.C.redWash, stroke: good ? H.C.green : H.C.red, 'stroke-width': 2 }, g);
  }
  /* put a label at the first candidate spot (baseline x, y, anchor) whose box is clear of the given curves
     (data functions of x, null where not drawn), horizontal lines (data y) and rectangles ([x0, x1, y0, y1] data) */
  function placeLabel(H, g, pan, text, color, cands, curves, lines, rects, ts, size) {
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
    var pick = cands.filter(clear)[0] || cands[0];
    return H.label(g, pick.x, pick.y, text, color, { size: size, anchor: pick.anchor || 'start' });
  }
  function priceLabelSpots(pan, P, ts) {
    var y = pan.ys(P), up = y - 9, dn = y + 20 * ts, L = pan.xs(0.15), R = pan.b.R - 4, M = pan.xs(pan.x1 * 0.3);
    return [{ x: L, y: up }, { x: R, y: up, anchor: 'end' }, { x: R, y: dn, anchor: 'end' }, { x: L, y: dn }, { x: M, y: up }, { x: M, y: dn }];
  }
  function smcFn(c) { return function (q) { return q >= 1 ? smc(c, q) : null; }; }
  function sacFn(c) { return function (q) { return q > 0.2 ? sac(c, q) : null; }; }
  function q2(v) { return Math.abs(v).toFixed(2); }
  function n1(v) { return (+v).toFixed(1); }
  function m2(v) { return (v < -1e-9 && +Math.abs(v).toFixed(2) !== 0 ? '\u2212' : '') + '$' + Math.abs(v).toFixed(2); }
  function comma0(v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ================= 7.7  A demand shock, panel by panel ================= */
  var CH = W7.chain, CB = CH.base();
  var SH77 = { up: { sc: 'sub', m: 0.25 }, down: { sc: 'sub_fall', m: 0.25 }, cost: { sc: 'input', m: 1 } };
  function s77(key) {
    var s = CH.solve(SH77[key]);
    s.key = key;
    s.Dsh = s.sh * CB.Q0;                 // market demand shift, units at every price
    s.dsh = s.Dsh / CH.N;                 // one consumer's shift
    s.QdAt0 = CH.D(s.sh, s.P0);           // at the old price, after the shock
    s.QsAt0 = CH.S(s.c1, s.P0);
    s.qAt0 = qOf(s.c1, s.P0);             // one firm at the old price on its (new) SMC
    s.xAt0 = CH.d(s.sh, s.P0);            // one consumer at the old price on her (new) demand
    s.gap = s.QdAt0 - s.QsAt0;            // > 0 shortage, < 0 surplus
    s.beNew = F.be(cp(s.c1)).P;
    return s;
  }
  /* where each step happens */
  var ACT77 = { dem: [null, 'cons', 'mkt', 'mkt', 'mkt', 'firm', 'firm', 'cons'], cost: [null, 'firm', 'mkt', 'mkt', 'mkt', 'firm', 'firm', 'cons'] };
  function firmQ(s, k) { return k >= 5 ? s.q1 : (!s.dem && k >= 1 ? s.qAt0 : s.q0); }
  function consX(s, k) { return k >= 7 ? s.x1 : (s.dem && k >= 1 ? s.xAt0 : s.x0); }
  function rows77(s, H) {
    var up = s.P1 > s.P0, r = [{ c: ['All three', 'Start: long-run equilibrium', H.money(s.P0, 2) + ', profit $0'] }];
    if (s.dem) {
      var R = s.sh > 0;
      r.push({ c: ['Consumer', 'd shifts ' + (R ? 'right' : 'left'), (R ? '+' : '\u2212') + Math.abs(s.dsh).toFixed(3) + ' at every price'], tdc: [null, null, R ? 'up' : 'down'] });
      r.push({ c: ['Market', 'D shifts ' + (R ? 'right' : 'left'), (R ? '+' : '\u2212') + n1(Math.abs(s.Dsh)) + ' at every price'], tdc: [null, null, R ? 'up' : 'down'] });
      r.push({ c: ['Market', (s.gap > 0 ? 'Shortage' : 'Surplus') + ' at ' + H.money(s.P0, 2), n1(s.QdAt0) + ' wanted, ' + n1(s.QsAt0) + ' made'] });
    } else {
      r.push({ c: ['Firm', 'SMC and SAC up $1', 'q ' + q2(s.q0) + ' \u2192 ' + q2(s.qAt0) + ' at ' + H.money(s.P0, 2)], tdc: [null, null, 'down'] });
      r.push({ c: ['Market', 'S shifts left', n1(s.Q0) + ' \u2192 ' + n1(s.QsAt0) + ' at ' + H.money(s.P0, 2)], tdc: [null, null, 'down'] });
      r.push({ c: ['Market', 'Shortage at ' + H.money(s.P0, 2), n1(s.QdAt0) + ' wanted, ' + n1(s.QsAt0) + ' made'] });
    }
    r.push({ c: ['Market', 'Price ' + (up ? 'rises' : 'falls'), H.money(s.P0, 2) + ' \u2192 ' + H.money(s.P1, 2)], tdc: [null, null, up ? 'up' : 'down'] });
    r.push({ c: ['Firm', 'Moves ' + (up ? 'up' : 'down') + ' its SMC' + (s.dem ? '' : '\u2032'), 'q ' + q2(firmQ(s, 4)) + ' \u2192 ' + q2(s.q1)], tdc: [null, null, s.q1 > firmQ(s, 4) ? 'up' : 'down'] });
    r.push({ c: ['Firm', s.pi1 > 0 ? 'Profit' : 'Loss', H.money(Math.abs(s.pi1), 2) + ' a period'], tdc: [null, null, s.pi1 > 0 ? 'good' : 'bad'] });
    r.push({ c: ['Consumer', s.x1 > s.x0 ? 'Buys more' : 'Buys less', 'q ' + q2(s.x0) + ' \u2192 ' + q2(s.x1)], tdc: [null, null, s.x1 > s.x0 ? 'up' : 'down'] });
    return r;
  }

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.7',
    title: 'A demand shock, panel by panel',
    blurb: 'One shock, one link at a time: consumer demand, market demand, the price, then the price-taking firm and its profit.',
    sub: 'One market, three views: a typical firm (one of 100), the market and a typical consumer (one of 200). They start in long-run equilibrium at <i>P</i> = $5.51, the minimum of each firm\'s average cost. Follow one shock through, one link at a time.',
    params: [{ key: 'shock', label: 'The shock', value: 'up', options: [
      { v: 'up', label: 'Substitute costs more' }, { v: 'down', label: 'Substitute costs less' }, { v: 'cost', label: 'Input costs more' }] }],
    next: 'Next link', prev: 'Back one link',
    doneLabel: function () { return 'End of the chain'; },
    max: function () { return 7; },
    viewBox: [1000, 540],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'A demand shock starts with consumers and reaches firms through the price; a cost shock starts with firms and reaches consumers through the price. Each firm is a price taker: it never sees demand, only the price, and moves along its <i>SMC</i> to where <i>SMC</i> = <i>P</i>.',

    draw: function (svg, k, P, H, dir) {
      var s = s77(P.shock), nar = layout(svg, this, k, P, H), ts = textScale(svg, this), C = H.C, el = H.el, nw = dir === 'next';
      function fr(e, d) { if (nw) H.fresh(e, d); return e; }
      var act = ACT77[s.dem ? 'dem' : 'cost'][k];
      var B = nar ? [0, 1, 2].map(function (i) { return { L: 96, R: 560, T: i * 380 + 104, B: i * 380 + 310 }; })
                  : [70, 395, 720].map(function (L) { return { L: L, R: L + 240, T: 112, B: 462 }; });
      var gA = el('g', {}, svg), gR = el('g', {}, svg), gM = el('g', {}, svg), gC = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var pf = panel(H, gA, B[0], { x1: 6, y1: 10, xLabel: 'q', yLabel: 'Price, cost', title: 'Typical firm', active: act === 'firm', ts: ts });
      var pm = panel(H, gA, B[1], { x1: 600, y1: 10, xLabel: 'Q', yLabel: 'Price', title: 'Market', active: act === 'mkt', ts: ts });
      var pc = panel(H, gA, B[2], { x1: 4, y1: 10, xLabel: 'q', yLabel: 'Price', title: 'Typical consumer', active: act === 'cons', ts: ts });
      var Pnow = k >= 4 ? s.P1 : s.P0, moved = k >= 4;

      /* prices: one dashed line through all three panels when they sit side by side, one per panel when stacked */
      (nar ? [pf, pm, pc] : [null]).forEach(function (p) {
        var x0 = p ? p.b.L : pf.b.L, x1 = p ? p.b.R : pc.b.R, yp = (p || pf).ys;
        if (moved) H.hline(gM, yp(s.P0), x0, x1, C.mute, '5 6', 1.6);
        var ln = H.hline(gM, yp(Pnow), x0, x1, C.plum, '9 6', 2.4);
        if (k === 4) fr(ln);
      });
      (nar ? [pf, pm, pc] : [pf]).forEach(function (p) {
        var marks = [{ P: s.P0, text: H.money(s.P0, 2), color: moved ? C.mute : C.plum, bold: !moved }];
        if (moved) marks.push({ P: s.P1, text: H.money(s.P1, 2), color: C.plum, bold: true });
        priceMarks(H, gM, p, marks, ts);
      });

      /* ---- firm ---- */
      var cNow = !s.dem && k >= 1 ? s.c1 : 7, pr = cNow !== 7 ? '\u2032' : '';
      if (cNow !== 7) smcCurve(H, gC, pf, 7, FAINT);   // the old SMC stays as a trace (the old SAC would crowd the panel)
      var cm = smcCurve(H, gC, pf, cNow, { stroke: C.orange }), ca = sacCurve(H, gC, pf, cNow, 6, { stroke: C.gold, 'stroke-width': 3.2 });
      var lm = H.label(gL, pf.xs(cm.top[0]) + (pr ? -10 : 8), pf.ys(cm.top[1]) + 18 * ts, 'SMC' + pr, C.orange, { anchor: pr ? 'end' : 'start' });
      var la = H.label(gL, pf.xs(ca.end[0]) + 6, pf.ys(ca.end[1]) + 6 * ts, 'SAC' + pr, C.gold);
      if (k === 1 && !s.dem) [cm.el, ca.el, lm, la].forEach(function (e) { fr(e); });
      var loss = s.pi1 < 0;
      var fc = [smcFn(cNow), sacFn(cNow)].concat(cNow !== 7 ? [smcFn(7)] : []);
      placeLabel(H, gL, pf, 'P = MR', C.plum, priceLabelSpots(pf, Pnow, ts), fc, moved ? [s.P0] : [], k >= 6 ? [[0, s.q1, s.P1, s.sac1]] : [], ts);
      if (k >= 6) {
        var rc = rectBetween(H, gR, pf, s.q1, s.P1, s.sac1, !loss);
        var cap = H.label(gL, pf.b.R, pf.ys(0.9), (loss ? 'loss ' : 'profit ') + H.money(Math.abs(s.pi1), 2), loss ? C.red : C.green, { anchor: 'end', size: 19 });
        if (k === 6) { fr(rc); fr(cap, 150); }
      }
      var qf = firmQ(s, k), Pf = k >= 5 ? s.P1 : s.P0, qPrev = firmQ(s, 4);
      if (k === 5) fr(para(H, gD, pf, function (q) { return q; }, function (q) { return smc(cNow, q); }, qPrev, s.q1, { stroke: C.plum, 'stroke-width': 6 }, 20));
      if (Math.abs(qf - s.q0) > 1e-9 || Pf !== s.P0) H.dot(gD, pf.xs(s.q0), pf.ys(s.P0), C.mute, 5);
      var df = H.dot(gD, pf.xs(qf), pf.ys(Pf), C.plum, 7);
      var mf = qMark(H, gL, pf, s.q0, qf, q2, 28 * ts);
      if ((k === 1 && !s.dem) || k === 5) { fr(df, 200); mf.forEach(function (e) { fr(e, 200); }); }

      /* ---- market ---- */
      var dShift = s.dem && k >= 2, sShift = !s.dem && k >= 2;
      var D0 = demandLine(H, gC, pm, CB.A, CH.B, dShift ? FAINT : { stroke: C.blue });
      H.label(gL, pm.xs(D0.hi[0]) + 16, pm.ys(D0.hi[1]) + 18 * ts, 'D', dShift ? C.mute : C.blue);
      if (dShift) {
        var D1 = demandLine(H, gC, pm, CB.A + s.Dsh, CH.B, { stroke: C.blue });
        var lD1 = s.sh > 0 ? H.label(gL, pm.xs(D1.hi[0]) + 16, pm.ys(D1.hi[1]) + 18 * ts, 'D\u2032', C.blue)   // a left shift: label at its foot, clear of D
                         : H.label(gL, pm.xs(D1.lo[0]) - 22, pm.ys(D1.lo[1]) - 12, 'D\u2032', C.blue, { anchor: 'end' });
        if (k === 2) { fr(D1.el); fr(lD1, 100); }
      }
      var S0 = supplyCurve(H, gC, pm, CH.n, 7, sShift ? FAINT : { stroke: C.orange });
      H.label(gL, pm.xs(S0.top[0]) + 8, pm.ys(S0.top[1]) + 18 * ts, 'S', sShift ? C.mute : C.orange);
      if (sShift) {
        var S1 = supplyCurve(H, gC, pm, CH.n, s.c1, { stroke: C.orange });
        var lS1 = H.label(gL, pm.xs(S1.top[0]) - 10, pm.ys(S1.top[1]) + 18 * ts, 'S\u2032', C.orange, { anchor: 'end' });
        if (k === 2) { fr(S1.el); fr(lS1, 100); }
      }
      if (k === 3) {
        var ga = Math.min(s.QsAt0, s.QdAt0), gb = Math.max(s.QsAt0, s.QdAt0), yy = pm.ys(s.P0);
        [el('line', { x1: pm.xs(ga), y1: yy, x2: pm.xs(gb), y2: yy, stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, gD),
          H.dot(gD, pm.xs(s.QsAt0), yy, C.orange, 6), H.dot(gD, pm.xs(s.QdAt0), yy, C.blue, 6),
          H.label(gL, pm.xs(270), pm.ys(1.0), (s.gap > 0 ? 'shortage: ' : 'surplus: ') + n1(Math.abs(s.gap)), C.red, { anchor: 'middle' })
        ].forEach(function (e) { fr(e); });
      } else {
        if (moved) H.dot(gD, pm.xs(s.Q0), pm.ys(s.P0), C.mute, 5);
        var dm = H.dot(gD, pm.xs(k >= 4 ? s.Q1 : s.Q0), pm.ys(Pnow), C.plum, 7);
        if (k === 4) fr(dm, 200);
      }
      var mm = qMark(H, gL, pm, s.Q0, k >= 4 ? s.Q1 : null, n1, 28 * ts);
      if (k === 4) mm.forEach(function (e) { fr(e, 200); });

      /* ---- consumer ---- */
      var cShift = s.dem && k >= 1;
      var d0 = demandLine(H, gC, pc, CB.A / CH.N, CH.B / CH.N, cShift ? FAINT : { stroke: C.blue });
      H.label(gL, pc.xs(d0.hi[0]) + 13, pc.ys(d0.hi[1]) + 18 * ts, 'd', cShift ? C.mute : C.blue);
      if (cShift) {
        var d1 = demandLine(H, gC, pc, (CB.A + s.Dsh) / CH.N, CH.B / CH.N, { stroke: C.blue });
        var ld1 = s.sh > 0 ? H.label(gL, pc.xs(d1.hi[0]) + 13, pc.ys(d1.hi[1]) + 18 * ts, 'd\u2032', C.blue)
                         : H.label(gL, pc.xs(d1.lo[0]) - 20, pc.ys(d1.lo[1]) - 12, 'd\u2032', C.blue, { anchor: 'end' });
        if (k === 1) { fr(d1.el); fr(ld1, 100); }
      }
      var xc = consX(s, k), Pc = k >= 7 ? s.P1 : s.P0;
      if (Math.abs(xc - s.x0) > 1e-9 || Pc !== s.P0) H.dot(gD, pc.xs(s.x0), pc.ys(s.P0), C.mute, 5);
      var dc = H.dot(gD, pc.xs(xc), pc.ys(Pc), C.plum, 7);
      var mc = qMark(H, gL, pc, s.x0, xc, q2, 28 * ts);
      if ((k === 1 && s.dem) || k === 7) { fr(dc, 200); mc.forEach(function (e) { fr(e, 200); }); }
    },

    table: function (k, P, H) {
      var rows = rows77(s77(P.shock), H).slice(0, k + 1);
      rows.forEach(function (r, i) { r.cls = i === k && k > 0 ? 'new' : ''; });
      return { head: ['Panel', 'What happens', 'Numbers'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var s = s77(P.shock), M = function (v) { return H.money(v, 2); }, up = s.P1 > s.P0;
      if (k === 0) {
        var what = { up: 'the price of a substitute rises', down: 'the price of a substitute falls', cost: 'the price of an input rises' }[s.key];
        return 'The market starts in long-run equilibrium at <b>' + M(s.P0) + '</b>: each firm makes ' + q2(s.q0) + ' units at zero profit, the market sells ' +
          n1(s.Q0) + ' and each consumer buys ' + q2(s.x0) + '. Then ' + what + '. Press <b>Next link</b>.';
      }
      if (s.dem) {
        var right = s.sh > 0;
        if (k === 1) return 'The price of a substitute ' + (right ? 'rises' : 'falls') + ', so each consumer wants ' + (right ? 'more' : 'less') +
          ' of this good at every price: her demand shifts ' + (right ? 'right' : 'left') + ', from d to d\u2032, by ' + Math.abs(s.dsh).toFixed(3) +
          ' units. At ' + M(s.P0) + ' she would now buy ' + q2(s.xAt0) + '.';
        if (k === 2) return 'Market demand adds up all 200 consumers, so D shifts ' + (right ? 'right' : 'left') + ' too: by 200 \u00d7 ' + Math.abs(s.dsh).toFixed(3) +
          ' = <b>' + n1(Math.abs(s.Dsh)) + ' units</b> at every price.';
        if (k === 3) return 'At the old price of ' + M(s.P0) + ' consumers now want ' + n1(s.QdAt0) + ' units but firms still make ' + n1(s.QsAt0) + ': a <b>' +
          (right ? 'shortage' : 'surplus') + ' of ' + n1(Math.abs(s.gap)) + '</b>. The price has to ' + (right ? 'rise' : 'fall') + '.';
      } else {
        if (k === 1) return 'An input gets dearer, so every unit costs each firm $1 more: <b>SMC and SAC shift up by $1</b>, and the break-even price rises to ' +
          M(s.beNew) + '. At the old price of ' + M(s.P0) + ' each firm now makes only ' + q2(s.qAt0) + ' units.';
        if (k === 2) return 'Market supply adds up the 100 firms, so S shifts up (to the left) too: at ' + M(s.P0) + ' the market now supplies ' + n1(s.QsAt0) +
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
        if (s.pi1 > 0) return 'At ' + q2(s.q1) + ' units its average cost is ' + M(s.sac1) + ', below the ' + M(s.P1) + ' price, so each firm makes a <b>profit of ' +
          M(s.pi1) + '</b> a period (the green rectangle). In the long run that profit draws new firms in.';
        return 'At ' + q2(s.q1) + ' units its average cost is ' + M(s.sac1) + ', above the ' + M(s.P1) + ' price, so each firm <b>loses ' + M(-s.pi1) +
          '</b> a period (the red rectangle). The price is above the $4 shutdown price, so it keeps producing for now; in the long run some firms leave.';
      }
      if (s.dem) return 'Back to the consumer: at ' + M(s.P1) + ' she buys <b>' + q2(s.x1) + ' units</b> on d\u2032, ' + (s.x1 > s.x0 ? 'up' : 'down') + ' from ' + q2(s.x0) +
        '. The price ' + (up ? 'rose' : 'fell') + ' and yet she buys ' + (s.x1 > s.x0 ? 'more' : 'less') + ', because her demand shifted. Together the 200 consumers buy ' + n1(s.Q1) + ', what the market sells.';
      return 'Back to the consumer: her demand did not move, so at the higher price of ' + M(s.P1) + ' she moves up along d and buys <b>' + q2(s.x1) +
        ' units</b> instead of ' + q2(s.x0) + '. Together the 200 consumers buy ' + n1(s.Q1) + ', what the market sells.';
    }
  });

  /* ================= 7.8  Add one more firm ================= */
  var MK = W7.market;
  function fq(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(3); }
  function fQ(v) { return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1); }
  var NAMES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  var STRIPE = ['#a8431f', '#d4875f'];

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.8',
    title: 'Add one more firm',
    blurb: 'Market supply built one identical firm at a time: at every price, add the quantities. Q = n \u00d7 q.',
    sub: 'Every firm has the course\'s costs, so each one supplies <i>q</i> = 2 + &radic;(<i>P</i> &minus; 3) units at any price from $4 (its shutdown price) up, and nothing below $4. Add identical firms one at a time and watch market supply, the horizontal sum, move out.',
    params: [{ key: 'P', label: 'Price line', value: 8, options: [{ v: 7, label: '$7' }, { v: 8, label: '$8' }, { v: 12, label: '$12' }] }],
    next: 'Add one more firm', prev: 'One firm fewer',
    doneLabel: function () { return 'Ten firms'; },
    min: function () { return 1; },
    max: function () { return 10; },
    keepStep: true,
    viewBox: [1000, 560],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'Market supply is the horizontal sum: at each price, add the quantities of all the firms (<i>Q</i> = <i>n</i> &times; <i>q</i>); never add prices. With more firms the curve starts further out (at <i>Q</i> = 3<i>n</i>, $4) and is flatter, because each $1 rise in price adds <i>n</i> times as many units.',

    draw: function (svg, k, P, H, dir) {
      var nar = layout(svg, this, k, P, H), ts = textScale(svg, this), C = H.C, el = H.el, nw = dir === 'next', p = P.P, n = k, q = MK.q(p);
      function fr(e, d) { if (nw) H.fresh(e, d); return e; }
      var B = nar ? [0, 1].map(function (i) { return { L: 96, R: 560, T: i * 570 + 106, B: i * 570 + 480 }; })
                  : [{ L: 90, R: 330, T: 98, B: 480 }, { L: 470, R: 910, T: 98, B: 480 }];
      var gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var pxPer = (B[0].B - B[0].T) / 14, yT = [2, 4, 6, 8, 10, 12, 14].filter(function (v) { return Math.abs(v - p) * pxPer > 21 * ts; });
      var xT1 = nar ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5, 6], xT2 = nar ? [10, 20, 30, 40, 50] : [10, 20, 30, 40, 50, 60];
      var yF = function (v) { return '$' + v; };
      var pf = panel(H, gA, B[0], { x1: 6, y1: 14, xTicks: xT1, yTicks: yT, yFmt: yF, xLabel: 'q', yLabel: 'Price', title: 'One firm', ts: ts });
      var pm = panel(H, gA, B[1], { x1: 60, y1: 14, xTicks: xT2, yTicks: yT, yFmt: yF, xLabel: 'Q', yLabel: 'Price', title: 'Market: ' + n + (n === 1 ? ' firm' : ' firms'), active: true, ts: ts });
      [pf, pm].forEach(function (pp) { priceMarks(H, gA, pp, [{ P: p, text: '$' + p, color: C.plum, bold: true }], ts); });

      /* the price line: through both graphs when they sit side by side */
      (nar ? [pf, pm] : [null]).forEach(function (pp) {
        H.hline(gS, (pp || pf).ys(p), pp ? pp.b.L : pf.b.L, pp ? pp.b.R : pm.b.R, C.plum, '9 6', 2.2);
      });

      /* m firms' supply: nothing below $4 (on the price axis), then from (3m, $4) up */
      function sup(pp, m, attrs, isNew) {
        var out = [];
        out.push(el('line', { x1: pp.xs(0), y1: pp.ys(0), x2: pp.xs(0), y2: pp.ys(4), stroke: attrs.stroke, 'stroke-width': attrs['stroke-width'] || 4, opacity: attrs.opacity }, gC));
        if (!attrs.opacity) out.push(H.hline(gC, pp.ys(4), pp.xs(0), pp.xs(3 * m), C.mute, '4 5', 1.6));
        var sc = supplyCurve(H, gC, pp, m, 7, attrs); out.push(sc.el);
        if (!attrs.opacity) out.push(H.dot(gD, pp.xs(3 * m), pp.ys(4), C.orange, 6));
        if (isNew) out.forEach(function (e) { fr(e); });
        return sc;
      }
      var sf = sup(pf, 1, { stroke: C.orange });
      H.label(gL, pf.xs(sf.top[0]) + 8, pf.ys(sf.top[1]) + 18 * ts, 's', C.orange, { italic: true });
      for (var i = 1; i < n; i++) sup(pm, i, trace(C.orange), false);
      var sm = sup(pm, n, { stroke: C.orange }, n > 1);
      var sl = 'S: ' + n + (n === 1 ? ' firm' : ' firms');
      var sRight = pm.xs(sm.top[0]) + 10 + 8.8 * ts * sl.length < (nar ? 636 : 996);
      var lS = H.label(gL, pm.xs(sm.top[0]) + (sRight ? 10 : -10), pm.ys(sm.top[1]) + 18 * ts, sl, C.orange, { anchor: sRight ? 'start' : 'end' });
      var lStart = H.label(gL, pm.xs(3 * n) + 10, pm.ys(4) + 26 * ts, 'starts at Q = ' + 3 * n, C.orange, { size: 18 });
      if (n > 1) { fr(lS, 150); fr(lStart, 150); }

      /* the stripes: each firm's q, laid end to end along the price line */
      var h = 13;
      el('rect', { x: pf.xs(0), y: pf.ys(p) - h / 2, width: pf.xs(q) - pf.xs(0), height: h, fill: STRIPE[0], stroke: '#fff', 'stroke-width': 1.5 }, gD);
      H.label(gL, pf.xs(q / 2), pf.ys(p) - 13, 'q = ' + fq(q), C.ink, { size: 18, anchor: 'middle' });
      for (i = 0; i < n; i++) {
        var r = el('rect', { x: pm.xs(i * q), y: pm.ys(p) - h / 2, width: pm.xs(q) - pm.xs(0), height: h, fill: STRIPE[i % 2], stroke: '#fff', 'stroke-width': 1.5 }, gD);
        if (i === n - 1 && n > 1) fr(r, 250);
      }
      var txt = n === 1 ? 'Q = ' + fq(q) : 'Q = ' + n + ' \u00d7 ' + fq(q) + ' = ' + fQ(n * q), xe = pm.xs(n * q);
      var fits = xe + 14 + 8.8 * ts * txt.length < (nar ? 636 : 996);
      var lQ = H.label(gL, fits ? xe + 14 : xe - 4, pm.ys(p) + (fits ? 6 * ts : h / 2 + 20 * ts), txt, C.plum, { anchor: fits ? 'start' : 'end', weight: 750 });
      if (n > 1) fr(lQ, 350);
    },

    table: function (k, P, H) {
      var q = MK.q(P.P), rows = [];
      for (var n = 1; n <= k; n++) rows.push({ cls: n === k ? 'new' : '', c: [n, 'Q = ' + 3 * n, n === 1 ? fq(q) : fQ(n * q)], tdc: [null, null, n === k ? 'up' : null] });
      return { head: ['Firms (<i>n</i>)', 'Supply starts at $4', '<i>Q</i> supplied at $' + P.P], rows: rows };
    },

    say: function (k, P, dir, H) {
      var p = P.P, q = MK.q(p), n = k, Q = fQ(n * q);
      var each = 'At $' + p + ' each firm supplies ' + fq(q) + ' units, where its SMC is $' + p;
      if (dir === 'param') return 'The price line is now at <b>$' + p + '</b>. ' + each + ', so ' + (n === 1 ? 'one firm supplies ' + fq(q) : n + ' firms supply ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + '</b>') + '.';
      if (n === 1) return 'Start with <b>one firm</b>. ' + each + '. Below $4, its shutdown price, it supplies nothing. With one firm, market supply is just this firm\'s supply.';
      if (dir === 'prev') return 'One firm leaves, so ' + NAMES[n] + ' are left. At $' + p + ' the market supplies ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + '</b> units, and its supply starts at Q = ' + 3 * n + ' at $4.';
      var s = 'Firm ' + n + ' joins, with the same costs. At $' + p + ' it also supplies ' + fq(q) + (Math.abs(q - Math.round(q)) < 1e-9 ? ' units' : '') + ', so the market supplies ' + n + ' \u00d7 ' + fq(q) + ' = <b>' + Q + ' units</b>, and market supply now starts at Q = ' + 3 * n + ' at $4.';
      if (n === 10) s += ' Same price, ' + NAMES[n] + ' times the quantity: add quantities across firms at each price, never prices.';
      return s;
    }
  });

  /* ================= 7.9  Demand rises: firms enter ================= */
  var LR = W7.longrun, LP = LR.defaults(), LS = LR.solve(LP), NLR = LS.nLR;
  /* entry slows as profit shrinks; the last wave lands on the long-run firm count (297.16, "about 297") */
  var SEQ = { enter: [150, 200, 240, 270, 290, NLR], exit: [450, 400, 360, 330, 310, NLR] };
  /* the market at step k: n firms, price, one firm's q, SAC and profit, market Q */
  function st79(mode, k) {
    var o;
    if (mode === 'enter') {
      if (k <= 1) o = LR.at(LP, 150, LP.A0);
      else o = LR.at(LP, SEQ.enter[Math.min(k, 7) - 2], LP.A1);
      if (k === 1) { o.shortage = true; o.Qd = LP.A1 - LP.B * o.P; }
    } else o = LR.at(LP, SEQ.exit[Math.min(k, 5)], LP.A1);
    o.lrs = (mode === 'enter' && k === 8) || (mode === 'exit' && k === 6);
    return o;
  }
  function nTxt(n) { return n === NLR ? 'about ' + Math.round(n) : String(n); }

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.9',
    title: 'Demand rises: firms enter',
    blurb: 'Profit draws firms in, wave by wave, until price is back at minimum average cost: the long-run supply curve is flat.',
    sub: 'Every firm has the course\'s costs (minimum <i>SAC</i> = $5.51 at <i>q</i> = 3.58), and in the long run firms can enter or leave. Demand rises from <i>D</i> (<i>Q</i> = 3,558.6 &minus; 548.4<i>P</i>) to <i>D</i>&prime; (<i>Q</i> = 4,086 &minus; 548.4<i>P</i>). Step through the short run, then each wave of entry.',
    params: [{ key: 'mode', label: 'Case', value: 'enter', options: [{ v: 'enter', label: 'Demand rises: entry' }, { v: 'exit', label: 'Too many firms: exit' }] }],
    next: function (k, P) { return P.mode === 'exit' ? (k >= 5 ? 'Draw the long run' : 'Firms leave') : (k === 0 ? 'Demand rises' : k === 1 ? 'Short run' : k >= 7 ? 'Draw the long run' : 'Firms enter'); },
    prev: 'Back',
    doneLabel: function () { return 'Long run reached'; },
    max: function (P) { return P.mode === 'exit' ? 6 : 8; },
    viewBox: [1000, 560],
    viewBoxNarrow: [640, 1140],
    maxTextScale: TSCALE,
    note: 'Zero economic profit means each firm earns exactly its opportunity cost. With constant costs every new firm has the same cost curves, so entry or exit stops only at <i>P</i> = minimum <i>SAC</i>: the long-run supply curve (<i>LRS</i>) is flat at $5.51.',

    draw: function (svg, k, P, H, dir) {
      var mode = P.mode, nar = layout(svg, this, k, P, H), ts = textScale(svg, this), C = H.C, el = H.el, nw = dir === 'next';
      function fr(e, d) { if (nw) H.fresh(e, d); return e; }
      var s = st79(mode, k), prevS = k > 0 ? st79(mode, k - 1) : null, X = mode === 'exit' ? 2000 : 1600;
      var B = nar ? [0, 1].map(function (i) { return { L: 96, R: 560, T: i * 570 + 106, B: i * 570 + 480 }; })
                  : [{ L: 84, R: 344, T: 98, B: 470 }, { L: 486, R: 910, T: 98, B: 470 }];
      var gA = el('g', {}, svg), gR = el('g', {}, svg), gS = el('g', {}, svg), gC = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var yF = function (v) { return '$' + v; };
      var firmAct = (mode === 'enter' && k === 2) || (mode === 'exit' && k === 0);
      var pf = panel(H, gA, B[0], { x1: 6.5, y1: 8, xTicks: [1, 2, 3, 4, 5, 6], yTicks: [2, 4, 6, 8], yFmt: yF, xLabel: 'q', yLabel: 'Price, cost', title: 'Typical firm', active: firmAct, ts: ts });
      var xt = mode === 'exit' ? [500, 1000, 1500, 2000] : [400, 800, 1200, 1600];
      if (nar) xt = xt.slice(0, 3);   // the last tick would meet the axis name
      var pm = panel(H, gA, B[1], { x1: X, y1: 8, xTicks: xt, yTicks: [2, 4, 6, 8], yFmt: yF, xLabel: 'Q', yLabel: 'Price', title: 'Market', active: !firmAct, ts: ts });

      /* price lines: the previous step's price faint, this step's plum */
      var showPrev = prevS && Math.abs(prevS.P - s.P) > 1e-6;
      (nar ? [pf, pm] : [null]).forEach(function (pp) {
        var x0 = pp ? pp.b.L : pf.b.L, x1 = pp ? pp.b.R : pm.b.R, yp = (pp || pf).ys;
        if (showPrev) H.hline(gS, yp(prevS.P), x0, x1, C.mute, '5 6', 1.5);
        var ln = H.hline(gS, yp(s.P), x0, x1, C.plum, '9 6', 2.4);
        if (showPrev) fr(ln);
      });

      /* ---- firm ---- */
      var cm = smcCurve(H, gC, pf, 7, { stroke: C.orange }), ca = sacCurve(H, gC, pf, 7, 6, { stroke: C.gold, 'stroke-width': 3.2 });
      H.label(gL, pf.xs(cm.top[0]) + 8, pf.ys(cm.top[1]) + 18 * ts, 'SMC', C.orange);
      H.label(gL, pf.xs(ca.end[0]) + 6, pf.ys(ca.end[1]) + 22 * ts, 'SAC', C.gold);
      var good = s.pi > 0.005, bad = s.pi < -0.005;
      placeLabel(H, gL, pf, 'P = MR', C.plum, priceLabelSpots(pf, s.P, ts), [smcFn(7), sacFn(7)], showPrev ? [prevS.P] : [], (good || bad) ? [[0, s.q, s.P, s.sac]] : [], ts);
      var newRect = nw && !(mode === 'enter' && k === 1) && !s.lrs;
      if (good || bad) { var rc = rectBetween(H, gR, pf, s.q, s.P, s.sac, good); if (newRect) fr(rc, 150); }
      if (!s.shortage) {
        var cap = H.label(gL, pf.b.R + 10, pf.ys(0.9), good ? 'profit ' + m2(s.pi) + ' per firm' : bad ? 'loss ' + m2(-s.pi) + ' per firm' : 'zero profit',
          good ? C.green : bad ? C.red : C.ink, { anchor: 'end', size: 19 });
        if (newRect) fr(cap, 250);
      }
      if (showPrev) H.dot(gD, pf.xs(prevS.q), pf.ys(prevS.P), C.mute, 5);
      var df = H.dot(gD, pf.xs(s.q), pf.ys(s.P), C.plum, 7);
      var mf = qMark(H, gL, pf, s.q, null, q2, 50 * ts);
      if (showPrev) { fr(df, 200); mf.forEach(function (e) { fr(e, 200); }); }

      /* ---- market ---- */
      var dUp = mode === 'enter' && k >= 1;
      if (mode === 'enter') {
        var D0 = demandLine(H, gC, pm, LP.A0, LP.B, dUp ? FAINT : { stroke: C.blue });
        H.label(gL, pm.xs(D0.lo[0]) + 8, pm.ys(D0.lo[1]) + 6 * ts, 'D', dUp ? C.mute : C.blue);
      }
      if (dUp || mode === 'exit') {
        var D1 = demandLine(H, gC, pm, LP.A1, LP.B, { stroke: C.blue });
        var lD1 = H.label(gL, pm.xs(D1.lo[0]) + 8, pm.ys(D1.lo[1]) + 6 * ts, mode === 'exit' ? 'D' : 'D\u2032', C.blue);
        if (k === 1 && mode === 'enter') { fr(D1.el); fr(lD1, 100); }
      }
      var seq = SEQ[mode], upto = mode === 'enter' ? (k <= 2 ? 0 : Math.min(k, 7) - 2) : Math.min(k, 5);
      for (var i = 0; i < upto; i++) supplyCurve(H, gC, pm, seq[i], 7, trace(C.orange));
      var sm = supplyCurve(H, gC, pm, s.n, 7, { stroke: C.orange });
      var sl = 'S: ' + nTxt(s.n) + ' firms', sx = pm.xs(sm.top[0]), atTop = sm.top[1] >= pm.y1 - 1e-6;
      var lS = atTop ? H.label(gL, Math.min(sx, pm.b.R + 30 - 5.2 * ts * sl.length), pm.ys(sm.top[1]) - 10, sl, C.orange, { anchor: 'middle' })
                     : H.label(gL, sx + 8, pm.ys(sm.top[1]) + 6, sl, C.orange);
      if (prevS && prevS.n !== s.n) { fr(sm.el); fr(lS, 100); }

      var invD = function (A) { return function (Q) { return (A - Q) / LP.B; }; };
      var invS = function (n) { return function (Q) { return Q >= 3 * n ? 3 + (Q / n - 2) * (Q / n - 2) : null; }; };
      var mCurves = [invD(LP.A1), invS(s.n)].concat(mode === 'enter' ? [invD(LP.A0)] : []);
      if (s.shortage) {
        var yy = pm.ys(s.P);
        [el('line', { x1: pm.xs(s.Q), y1: yy, x2: pm.xs(s.Qd), y2: yy, stroke: C.red, 'stroke-width': 6, 'stroke-linecap': 'round' }, gD),
          H.dot(gD, pm.xs(s.Q), yy, C.orange, 6), H.dot(gD, pm.xs(s.Qd), yy, C.blue, 6),
        ].forEach(function (e) { fr(e, 250); });
        /* its label: the first spot under the bar that no curve crosses */
        var cands = [];
        [28, 48, 68, 88].forEach(function (dy) { [0.5, 0.65, 0.35, 0.8, 0.2].forEach(function (f) {
          cands.push({ x: pm.xs(s.Q + f * (s.Qd - s.Q)), y: yy + dy * ts, anchor: 'middle' }); }); });
        var wl = 0.56 * 19 * ts * 13;
        cands.forEach(function (c) { c.x -= wl / 2; c.anchor = 'start'; });
        fr(placeLabel(H, gL, pm, 'shortage: ' + comma0(s.Qd - s.Q), C.red, cands, [invD(LP.A0), invD(LP.A1), invS(150)], [], [], ts, 19), 250);
      } else {
        if (showPrev) H.dot(gD, pm.xs(prevS.Q), pm.ys(prevS.P), C.mute, 5);
        var dm = H.dot(gD, pm.xs(s.Q), pm.ys(s.P), C.plum, 7);
        if (showPrev) fr(dm, 200);
      }
      var mq = qMark(H, gL, pm, s.Q, null, comma0, 50 * ts);
      if (showPrev) mq.forEach(function (e) { fr(e, 200); });
      var yP = pm.ys(s.P), lpS = [{ x: pm.b.R, y: yP - 10, anchor: 'end' }, { x: pm.b.R, y: yP + 24 * ts, anchor: 'end' },
        { x: pm.xs(0.72 * X), y: yP - 10, anchor: 'end' }, { x: pm.xs(0.72 * X), y: yP + 24 * ts, anchor: 'end' }, { x: pm.b.L + 10, y: yP - 10 }, { x: pm.b.L + 10, y: yP + 24 * ts }];
      var lp = placeLabel(H, gL, pm, 'P = ' + H.money(s.P, 2), C.plum, lpS, mCurves, s.lrs ? [] : [], [], ts, 19);
      if (showPrev) fr(lp, 200);

      /* ---- the long run ---- */
      if (s.lrs) {
        var bits = [path(H, gS, [[pm.xs(0), pm.ys(LS.Pstar)], [pm.xs(X), pm.ys(LS.Pstar)]], { stroke: C.purple, 'stroke-width': 5 }),
          H.label(gL, pm.b.L + 10, pm.ys(LS.Pstar) + 26 * ts, 'LRS', C.purple, { weight: 800 })];
        if (mode === 'enter') bits.push(H.dot(gD, pm.xs(LS.Q0), pm.ys(LS.Pstar), C.purple, 7), H.dot(gD, pm.xs(LS.QLR), pm.ys(LS.Pstar), C.purple, 7));
        bits.forEach(function (e) { fr(e); });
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
        if (k === 0) return 'The industry starts in long-run equilibrium: <b>150 firms</b>, each making ' + q2(s.q) + ' units at <b>' + M(s.P) +
          '</b>, the minimum of its average cost, so profit is zero. The market sells ' + comma0(s.Q) + ' units.';
        if (k === 1) return 'Demand rises from D to D\u2032. At ' + M(s.P) + ' buyers now want ' + comma0(s.Qd) + ' units but the 150 firms make only ' +
          comma0(s.Q) + ': a <b>shortage of ' + comma0(s.Qd - s.Q) + '</b>.';
        if (k === 2) return 'In the short run no firm can enter, so the price jumps to <b>' + M(s.P) + '</b>. Each firm moves up its SMC to ' + q2(s.q) +
          ' units and earns a <b>profit of ' + M(s.pi) + '</b> a period (the green rectangle).';
        if (k <= 6) return 'Profit draws in <b>' + (s.n - p.n) + ' new firms</b> (' + s.n + ' in all). Market supply shifts right, the price falls to ' + M(s.P) +
          ' and profit per firm shrinks to ' + M(s.pi) + '.';
        if (k === 7) return 'About ' + Math.round(s.n - p.n) + ' more firms enter, <b>about ' + Math.round(s.n) + '</b> in all. The price is back at <b>' + M(s.P) +
          '</b>, the minimum of SAC, so profit is zero and entry stops. The market now sells ' + comma0(s.Q) + ' units instead of ' + comma0(LS.Q0) + '.';
        return 'Join the two long-run equilibria, ' + comma0(LS.Q0) + ' units and ' + comma0(LS.QLR) + ' units, both at ' + M(LS.Pstar) +
          ': that is the <b>long-run supply curve, LRS</b>. With constant costs it is flat. In the long run, more demand means more firms, not a higher price.';
      }
      if (k === 0) return 'Too many firms: <b>450</b> share demand D, so the price is only <b>' + M(s.P) + '</b>, below average cost (' + M(s.sac) +
        '). Each firm <b>loses ' + M(-s.pi) + '</b> a period (the red rectangle). The price is above the $4 shutdown price, so in the short run each keeps producing.';
      if (k <= 4) return 'Losses drive <b>' + (p.n - s.n) + ' firms</b> out (' + s.n + ' left). Market supply shifts left, the price rises to ' + M(s.P) +
        ' and the loss per firm shrinks to ' + M(-s.pi) + '.';
      if (k === 5) return 'About ' + Math.round(p.n - s.n) + ' more firms leave, <b>about ' + Math.round(s.n) + '</b> are left. The price is back at <b>' + M(s.P) +
        '</b>, the minimum of SAC, so profit is zero and exit stops. The market sells ' + comma0(s.Q) + ' units.';
      return 'Too many firms or too few, the industry ends at ' + M(LS.Pstar) + ', the minimum of average cost: the <b>long-run supply curve, LRS</b>, is flat at that price. Only the number of firms adjusts.';
    }
  });
})();
