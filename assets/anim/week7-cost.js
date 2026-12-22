/* Week 7 step animations, part 2: 7.2 (build the profit rectangle), 7.3 (the price falls: produce or shut down?)
 * and 7.5 (the price rises: the supply curve appears).
 * The textbook's benchmark firm (Chapter 7): STC = 64 + 10q - 4q^2 + q^3 (W7.firm with a = 10, b = 4, F = 64), so
 * SMC = 10 - 8q + 3q^2, AVC = 10 - 4q + q^2 (min $6 at q = 2, the shutdown point), ATC min $26 at q = 4
 * (break-even), supply q = (4 + sqrt(3P - 14)) / 3 for P >= $6, else 0. Every number comes from W7.firm.
 * Needs assets/predict/week7/models.js (window.W7) and assets/anim/anim.js. */
(function () {
  'use strict';
  var F = window.W7.firm, base = { a: 10, b: 4, F: 64 };
  var BE = F.be(base), PSD = F.psd(base), QSD = F.qsd(base);      // break-even {q: 4, P: 26}; shutdown $6 at q = 2
  function TC(q) { return F.tc(base, q); }
  function SMC(q) { return F.smc(base, q); }
  function SAC(q) { return F.atc(base, q); }     // ATC (the old name stays inside this file)
  function SAVC(q) { return F.avc(base, q); }    // AVC
  function supply(P) { return F.supply(base, P); }
  function profit(P) { var q = supply(P); return F.profit(base, P, q); }
  function bisect(fn, a, b) { return window.W7.util.bisect(fn, a, b); }
  /* where the rising SMC and the falling left arm of ATC reach the height y */
  function qSMC(y) { return (4 + Math.sqrt(Math.max(0, 3 * y - 14))) / 3; }
  function qSAC(y) { return bisect(function (q) { return SAC(q) - y; }, 0.2, BE.q); }

  /* the engine multiplies svg text by up to 1.8x on narrow screens; labels that must not touch space by it */
  function textScale(svg, spec) {
    var w = svg.getBoundingClientRect().width;
    return w ? Math.min(spec.maxTextScale || 1.8, Math.max(1, 640 / w)) : 1;
  }

  /* the three cost curves with their labels. o: { x1 (curves end), yTop, avoid: [px y of price lines], ts, xMid } */
  function costCurves(g, gL, H, xs, ys, o) {
    var C = H.C, yTop = o.yTop;
    H.curve(g, SAVC, 0, o.x1, xs, ys, { stroke: C.gold, 'stroke-width': 3.5 }, 80);
    H.curve(g, SAC, qSAC(yTop), o.x1, xs, ys, { stroke: C.purple, 'stroke-width': 4 }, 120);
    H.curve(g, SMC, 0, qSMC(yTop), xs, ys, { stroke: C.orange, 'stroke-width': 4 }, 100);
    var yl = yTop * 0.954;
    H.label(gL, xs(qSMC(yl)) + 12, ys(yl) + 7, 'SMC', C.orange);
    H.label(gL, xs(qSAC(yl)) + 12, ys(yl) + 7, 'ATC', C.purple);
    /* AVC: at the end of its curve, or under it, whichever sits further from the price line(s) */
    var cands = [{ x: xs(o.x1) + 8, y: ys(SAVC(o.x1)) + 7, a: 'start' },
                 { x: xs(o.xMid), y: ys(SAVC(o.xMid)) + 34 * o.ts, a: 'middle' }];
    function room(c) { return Math.min.apply(null, (o.avoid || []).map(function (y) { return Math.abs(y - (c.y - 7)); }).concat([1e9])); }
    if (o.fade) {
      /* gliding: as a sliding price line nears the end spot, the label fades there and fades in under the curve */
      var a = clamp01((room(cands[0]) - 24 * o.ts) / (14 * o.ts));
      if (a > 0) H.label(gL, cands[0].x, cands[0].y, 'AVC', C.gold, { anchor: cands[0].a }).setAttribute('opacity', a.toFixed(3));
      if (a < 1) H.label(gL, cands[1].x, cands[1].y, 'AVC', C.gold, { anchor: cands[1].a }).setAttribute('opacity', (1 - a).toFixed(3));
      return;
    }
    var best = room(cands[0]) >= 24 * o.ts ? cands[0] : cands[1];
    H.label(gL, best.x, best.y, 'AVC', C.gold, { anchor: best.a });
  }

  /* coloured value labels on the y axis (price, ATC, $6 ...), pushed apart so they never touch; the plain ticks
     that would crowd them are dropped. items: [{ v, text, color }] */
  function yValueLabels(gL, H, ys, L, items, ts, f) {
    /* an item may carry op (0 to 1, fading in): it pushes its neighbours only as far as it is visible, so they ease aside */
    var gap = 21 * ts, list = items.map(function (it) { return { y: ys(it.v), t: it.text, c: it.color, n: it.isNew, o: it.op == null ? 1 : it.op }; })
      .filter(function (l) { return l.o > 0; }).sort(function (a, b) { return a.y - b.y; });
    for (var it = 0; it < 6; it++) for (var i = 1; i < list.length; i++) {
      var d = list[i].y - list[i - 1].y, gp = gap * Math.min(list[i].o, list[i - 1].o);
      if (d < gp) { var m = (gp - d) / 2; list[i].y += m; list[i - 1].y -= m; }
    }
    list.forEach(function (l) {
      var at = H.halo({ x: L - 11, y: l.y + 6, 'font-size': 18, 'font-weight': 750, 'text-anchor': 'end', fill: l.c });
      if (l.o < 1) at.opacity = l.o.toFixed(3);
      var e = H.el('text', at, gL, l.t);
      if (l.n && f) f(e, 150);
    });
  }
  function plainTicks(ticks, ys, items, ts) {
    return ticks.filter(function (v) { return items.every(function (it) { return Math.abs(ys(v) - ys(it.v)) >= 24 * ts; }); });
  }
  /* gliding version: a plain tick fades out as a value label that would crowd it fades in (items carry op) */
  function fadeTicks(gA, ys, ticks, items, ts, fmt) {
    var hide = {};
    ticks.forEach(function (v) {
      var o = 0;
      items.forEach(function (it) { if (Math.abs(ys(v) - ys(it.v)) < 24 * ts) o = Math.max(o, it.op == null ? 1 : it.op); });
      if (o > 0) hide[fmt(v)] = 1 - o;
    });
    var tx = gA.getElementsByTagName('text');
    for (var i = 0; i < tx.length; i++) {
      var h = hide[tx[i].textContent];
      if (h != null && tx[i].getAttribute('text-anchor') === 'end') tx[i].setAttribute('opacity', Math.max(0, h).toFixed(3));
    }
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  /* 0 to 1 over the part [a, b] of a 0 to 1 number: pieces of one step that start and finish at different times */
  function seg(v, a, b) { return clamp01((v - a) / (b - a)); }
  function rect(g, H, x0, y0, x1, y1, fill, stroke) {
    return H.el('rect', { x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0),
                          fill: fill, stroke: stroke || 'none', 'stroke-width': stroke ? 2 : null }, g);
  }

  /* =========================================================================================== 7.2 */
  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.2',
    title: 'Build the profit rectangle',
    blurb: 'From the cost curves to profit in six reads: price, q*, average cost, revenue, cost, and the rectangle left over.',
    sub: 'The same firm: <i>SMC</i> = 10 &minus; 8<i>q</i> + 3<i>q</i>&sup2;, and average total cost <i>ATC</i> includes the $64 fixed cost. Read the graph one piece at a time and profit appears as a rectangle: height <i>P</i> &minus; <i>ATC</i>, width <i>q</i>* (the textbook\'s Figure 7.2: a profit at $45, a loss at $13).',
    params: [{ key: 'P', label: 'Market price (<i>P</i>)', value: 45, options: [{ v: 13, label: '$13' }, { v: 26, label: '$26' }, { v: 45, label: '$45' }] }],
    next: function (k) { return ['Add the price', 'Find q*', 'Read average cost', 'Shade revenue', 'Shade cost', 'Take cost from revenue', 'Done'][k]; },
    prev: 'Back one step',
    doneLabel: function () { return 'That is the profit'; },
    max: function () { return 6; },
    keepStep: true,
    maxTextScale: 1.4,
    viewBox: [1000, 650],
    note: 'Profit = <i>TR</i> &minus; <i>TC</i> = <i>P</i> &times; <i>q</i> &minus; <i>ATC</i> &times; <i>q</i> = (<i>P</i> &minus; <i>ATC</i>) &times; <i>q</i>. Use <i>ATC</i>, not <i>AVC</i>: <i>AVC</i> leaves out the $64 fixed cost.',

    nums: function (P) {
      var p = P.P, q = supply(p), sac = SAC(q);
      return { p: p, q: q, sac: sac, savc: SAVC(q), TR: p * q, TC: TC(q), pi: p * q - TC(q) };
    },

    /* gliding: each step is a set of 0/1 switches; draw() grows each piece by its number, so lines draw out,
       rectangles rise from the axis and labels fade in as their piece arrives. The price itself never changes
       inside the animation (the chips redraw at once). */
    dur: 1000,
    at: function (k) {
      return { price: k >= 1 ? 1 : 0, drop: k >= 2 ? 1 : 0, sac: k >= 3 ? 1 : 0,
               tr: k >= 4 ? 1 : 0, trFill: k === 4 ? 1 : 0, trLine: k === 4 || k === 5 ? 1 : 0,
               tc: k >= 5 ? 1 : 0, tcFill: k === 5 ? 0.16 : k >= 6 ? 0.07 : 0,
               pi: k >= 6 ? 1 : 0, l4: k === 4 ? 1 : 0, l5: k === 5 ? 1 : 0 };
    },

    draw: function (svg, s, P, H, dir) {
      var C = H.C, el = H.el, n = this.nums(P), ts = textScale(svg, this);
      var xs = H.lin(0, 7, 110, 790), ys = H.lin(0, 60, 585, 75);
      var gR = el('g', {}, svg), gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var X = xs(n.q), YP = ys(n.p), YS = ys(n.sac), Y0 = ys(0), L = xs(0), R = xs(7);
      function op(e, v) { if (v < 1) e.setAttribute('opacity', Math.max(0, v).toFixed(3)); return e; }

      /* the value labels on the y axis fade in when their line reaches the axis; the plain ticks they crowd fade out */
      var vals = [];
      if (s.price > 0) vals.push({ v: n.p, text: H.money(n.p), color: C.blue, op: seg(s.price, 0.45, 0.9) });
      if (s.sac > 0) vals.push({ v: n.sac, text: H.money(n.sac, 2), color: C.purple, op: seg(s.sac, 0.7, 1) });
      var yTicks = [10, 20, 30, 40, 50, 60], yFmt = function (v) { return '$' + v; };
      H.axes(gA, { xs: xs, ys: ys, x0: 0, x1: 7, y0: 0, y1: 60, xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: yTicks,
                   yFmt: yFmt, yLabel: 'Price, cost per unit', xLabel: 'Units, q', grid: true });
      fadeTicks(gA, ys, yTicks, vals, ts, yFmt);

      /* the rectangles sit under the curves and rise from the axis */
      if (s.tr > 0 && (s.trFill > 0 || s.trLine > 0)) {
        var rTR = rect(gR, H, L, Y0 - (Y0 - YP) * s.tr, X, Y0, 'rgba(20,86,140,' + (0.16 * s.trFill).toFixed(3) + ')', C.blue);
        if (s.trLine < 1) rTR.setAttribute('stroke-opacity', s.trLine.toFixed(3));
      }
      if (s.tc > 0) rect(gR, H, L, Y0 - (Y0 - YS) * s.tc, X, Y0, 'rgba(168,67,31,' + s.tcFill.toFixed(3) + ')', C.orange);
      var gain = n.pi >= 0, col = gain ? C.green : C.red;
      if (s.pi > 0) {
        /* the profit (or loss) band grows out of the top of the cost rectangle to the price line */
        var band = rect(gR, H, L, YS, X, YS + (YP - YS) * s.pi, gain ? C.greenWash : 'rgba(147,48,31,.30)', col);
        op(band, seg(s.pi, 0, 0.15));
      }

      costCurves(gC, gL, H, xs, ys, { x1: 6.5, xMid: 5.7, yTop: 60, avoid: [YP], ts: ts });

      if (s.price > 0) {
        /* the price line draws out from the price axis; its label arrives with its tip */
        el('line', { x1: L, y1: YP, x2: L + (R - L) * s.price, y2: YP, stroke: C.blue, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gS);
        op(H.label(gL, R + 10, YP + 7, ts < 1.25 ? 'P = MR' : 'P', C.blue), seg(s.price, 0.8, 1));
      }
      if (s.drop > 0) {
        /* the firm's point appears where P meets SMC, then the dashed line drops to the axis */
        var dd = seg(s.drop, 0.15, 0.85);
        if (dd > 0) H.vline(gS, X, YP, YP + (Y0 - YP) * dd, C.plum, '7 6', 1.8);
        H.dot(gD, X, YP, C.plum, 7.5 * seg(s.drop, 0, 0.2));
        op(el('text', H.halo({ x: X, y: Y0 + 52, 'font-size': 20, 'font-weight': 750, 'text-anchor': 'middle', fill: C.plum }), gL, 'q* = ' + H.num(n.q)),
           seg(s.drop, 0.7, 1));
      }
      if (s.sac > 0) {
        /* the reading on ATC, carried left from the curve to the price axis */
        var sd = seg(s.sac, 0.15, 0.8);
        if (sd > 0) H.hline(gS, YS, X, X - (X - L) * sd, C.purple, '7 6', 1.8);
        H.dot(gD, X, YS, C.purple, 7 * seg(s.sac, 0, 0.2));
      }
      yValueLabels(gL, H, ys, L, vals, ts, null);

      /* the labels of the rectangles sit low in the right margin, past the end of every curve and clear of the
         price label (with the textbook firm the curves leave no room under them inside the rectangle: AVC bottoms
         out at $6 on a $60 axis). Two labels share that spot, so the old one is gone before the new one fades in:
         they never overlap mid-motion. The rectangle itself carries the colour that ties it to its label. */
      var cx = 990, lh = 24 * ts;
      function two(y, a, b, color, o) {
        if (o <= 0) return null;
        var g = op(el('g', {}, gL), o);
        H.label(g, cx, y, a, color, { anchor: 'end', size: 18 });
        H.label(g, cx, y + lh, b, color, { anchor: 'end', size: 18 });
        return g;
      }
      var yLow = ys(8);
      two(yLow, 'Total revenue', H.money(n.p) + ' \u00d7 ' + H.num(n.q) + ' = ' + H.money(n.TR, 2), C.blue, 2 * s.l4 - 1);
      two(yLow, 'Total cost', H.money(n.sac, 2) + ' \u00d7 ' + H.num(n.q) + ' = ' + H.money(n.TC, 2), C.orange, 2 * s.l5 - 1);
      var pl = seg(s.pi, 0.55, 1);
      if (pl > 0) {
        var word = gain ? 'Profit' : 'Loss', amount = word + ' = ' + H.money(Math.abs(n.pi), 2);
        /* the curves cross the band, so the label sits in the margin with the others, in the band's colour */
        two(yLow, amount, 'height ' + H.money(Math.abs(n.p - n.sac), 2) + ', width ' + H.num(n.q), col, pl);
      }
    },

    table: function (k, P, H) {
      var n = this.nums(P), rows = [];
      var items = [
        [1, 'Price, <i>P</i> = <i>MR</i>', H.money(n.p, 2), 'up'],
        [2, 'Best output, <i>q</i>* (<i>P</i> = <i>SMC</i>)', H.num(n.q), 'tag'],
        [3, 'Average total cost, <i>ATC</i>(<i>q</i>*)', H.money(n.sac, 2), null],
        [4, 'Total revenue, <i>P</i> &times; <i>q</i>*', H.money(n.TR, 2), 'up'],
        [5, 'Total cost, <i>ATC</i> &times; <i>q</i>*', H.money(n.TC, 2), 'down'],
        [6, n.pi >= 0 ? 'Profit, <i>TR</i> &minus; <i>TC</i>' : 'Loss, <i>TR</i> &minus; <i>TC</i>', H.money(n.pi, 2), n.pi >= 0 ? 'good' : 'bad']
      ];
      items.forEach(function (it) {
        if (k >= it[0]) rows.push({ cls: (it[0] === k ? 'new' : '') + (it[0] === 6 ? ' best' : ''), c: [it[1], it[2]], tdc: [null, it[3]] });
      });
      if (!rows.length) return null;
      return { head: ['What we read', 'Value'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var n = this.nums(P), p = H.money(n.p), q = H.num(n.q), sac = H.money(n.sac, 2);
      var pre = dir === 'param' ? 'The market price is now <b>' + p + '</b>. ' : '';
      switch (k) {
        case 0: return pre + 'The firm\u2019s cost curves: marginal cost <i>SMC</i>, average variable cost <i>AVC</i>, and average total cost <i>ATC</i>, which adds the $64 fixed cost spread over the units. Press <b>Add the price</b>.';
        case 1: return pre + 'The market price is <span class="up">' + p + '</span>. The firm is a price taker, so every unit sells for ' + p + ': the price line is also its marginal revenue, <i>MR</i> = <i>P</i>.';
        case 2: return pre + 'The firm makes units until the next one costs more than ' + p + ': where <i>P</i> = <i>SMC</i>. Drop down to the axis: <b>q* = ' + q + '</b>.';
        case 3: return pre + 'At ' + q + ' units, the average total cost of a unit is <i>ATC</i>(' + q + ') = <b>' + sac + '</b>. (Not <i>AVC</i>(' + q + ') = ' + H.money(n.savc, 2) + ': that leaves out the fixed cost.)';
        case 4: return pre + 'Revenue is price times units: ' + p + ' &times; ' + q + ' = <span class="up">' + H.money(n.TR, 2) + '</span>. On the graph, the blue rectangle up to the price line.';
        case 5: return pre + 'Cost is average total cost times units: ' + sac + ' &times; ' + q + ' = <span class="down">' + H.money(n.TC, 2) + '</span>, the orange rectangle up to <i>ATC</i>.' +
          (n.pi < 0 ? ' It is taller than the revenue rectangle.' : '');
        default:
          return pre + (n.pi >= 0
            ? (Math.abs(n.pi) < 1e-9
              ? 'Revenue and cost are the same rectangle: the price sits exactly at the bottom of <i>ATC</i>, so profit is <b>$0</b>. ' + p + ' is the <b>break-even price</b>, min <i>ATC</i>.'
              : 'What is left is the <span class="good">profit</span>: height ' + p + ' &minus; ' + sac + ' = ' + H.money(n.p - n.sac, 2) + ' per unit, width ' + q + ' units, area <b>' + H.money(n.pi, 2) + '</b>. The same as ' + H.money(n.TR, 2) + ' &minus; ' + H.money(n.TC, 2) + '.')
            : 'Cost is bigger than revenue, so the rectangle is a <span class="bad">loss</span>: height ' + sac + ' &minus; ' + p + ' = ' + H.money(n.sac - n.p, 2) + ' per unit, width ' + q + ', area <b>' + H.money(-n.pi, 2) + '</b>. That still beats shutting down, which loses the $64 fixed cost, because the price covers <i>AVC</i>(' + q + ') = ' + H.money(n.savc, 2) + '.');
      }
    }
  });

  /* =========================================================================================== 7.3 */
  var DOWN = [45, 35, 30, BE.P, 20, 13, PSD, 3];   // $26 is the break-even step, $6 the shutdown step
  function zoneOf(p) { return p < PSD - 1e-9 ? 'shut' : p < BE.P - 1e-9 ? 'loss' : 'profit'; }

  window.ANIMS.push({
    fig: '7.3',
    title: 'The price falls: produce or shut down?',
    blurb: 'Lower the price step by step. Above $26 the firm profits, from $6 to $26 it loses money but keeps producing, below $6 it shuts down.',
    sub: 'The market price falls, step by step. At each price the firm compares two numbers: its profit if it produces where <i>P</i> = <i>SMC</i>, and the &minus;&#8288;$64 it loses if it shuts down (it still pays the $64 fixed cost).',
    next: 'Lower the price', prev: 'Raise it back',
    doneLabel: function () { return 'The firm has shut down'; },
    max: function () { return DOWN.length - 1; },
    maxTextScale: 1.4,
    viewBox: [1000, 650],
    note: 'Produce when profit is at least &minus;<i>TFC</i>: <i>TR</i> &minus; <i>TVC</i> &minus; <i>TFC</i> &ge; &minus;<i>TFC</i>, so <i>TR</i> &ge; <i>TVC</i>, so <b><i>P</i> &ge; <i>AVC</i></b>. The fixed cost cancels. The shutdown price is the lowest <i>AVC</i>, $6. The break-even price is the lowest <i>ATC</i>, $26.',

    row: function (i) {
      var p = DOWN[i], z = zoneOf(p), q = supply(p);
      return { p: p, z: z, q: q, pi: z === 'shut' ? null : F.profit(base, p, q), savc: z === 'shut' ? null : SAVC(q) };
    },
    pTxt: function (H, p) { return H.money(Math.round(p * 100) / 100); },

    /* gliding: a step is just its price; everything on the graph is worked out from the price as it slides */
    dur: 1000,
    at: function (k) { return { p: DOWN[k] }; },

    draw: function (svg, s, P, H, dir) {
      var C = H.C, el = H.el, ts = textScale(svg, this), p = s.p;
      var xs = H.lin(0, 7, 100, 680), ys = H.lin(0, 50, 585, 80);
      var gZ = el('g', {}, svg), gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var L = xs(0), R = xs(7), Y0 = ys(0), YP = ys(p);
      function clamp01(v) { return Math.max(0, Math.min(1, v)); }
      var z = p < PSD - 1e-6 ? 'shut' : p < BE.P - 1e-6 ? 'loss' : 'profit';

      /* zones light up as the price slides into them */
      var SX0 = 712, SX1 = 732, TX = 744;
      var zones = [
        { id: 'profit', lo: BE.P, hi: 50, wash: [37, 102, 71], col: C.green, text: ['Profit'], lit: 1 },
        { id: 'loss', lo: PSD, hi: BE.P, wash: [125, 90, 0], col: C.gold, text: ['Loss, but', 'keep producing'], lit: clamp01((BE.P + 0.25 - p) / 1.75) },
        { id: 'shut', lo: 0, hi: PSD, wash: [147, 48, 31], col: C.red, text: ['Shut down'], lit: clamp01((PSD + 0.25 - p) / 1.75) }
      ];
      zones.forEach(function (zn) {
        if (zn.lit <= 0) return;
        var rgb = zn.wash.join(',');
        el('rect', { x: L, y: ys(zn.hi), width: R - L, height: ys(zn.lo) - ys(zn.hi), fill: 'rgba(' + rgb + ',' + (0.07 * zn.lit).toFixed(3) + ')' }, gZ);
        el('rect', { x: SX0, y: ys(zn.hi), width: SX1 - SX0, height: ys(zn.lo) - ys(zn.hi), fill: 'rgba(' + rgb + ',' + (0.55 * zn.lit).toFixed(3) + ')' }, gZ);
        var cur = zn.id === z || (zn.id === 'loss' && Math.abs(p - PSD) < 1e-6);
        var mid = (ys(zn.hi) + ys(zn.lo)) / 2, lh = 23 * ts, y0 = mid - (zn.text.length - 1) * lh / 2 + 6;
        var tg = el('g', { opacity: zn.lit }, gL);
        zn.text.forEach(function (t, i) { H.label(tg, TX, y0 + i * lh, t, zn.col, { size: 19, weight: cur ? 800 : 500 }); });
      });

      /* the two boundary prices, drawn once the price reaches them */
      var vals = [{ v: p, text: Math.abs(p - Math.round(p)) < 0.005 ? H.money(Math.round(p)) : H.money(p, 2), color: C.blue }];
      var beOn = clamp01((BE.P + 1.5 - p) / 1.5), sdOn = clamp01((PSD + 1.5 - p) / 1.5);
      if (beOn > 0) {
        H.hline(gS, ys(BE.P), L, SX1, C.green, '3 5', 1.6).setAttribute('opacity', beOn);
        if (Math.abs(p - BE.P) > 1) vals.push({ v: BE.P, text: H.money(BE.P), color: C.green });
      }
      if (sdOn > 0) {
        H.hline(gS, ys(PSD), L, SX1, C.red, '3 5', 1.6).setAttribute('opacity', sdOn);
        if (Math.abs(p - PSD) > 1) vals.push({ v: PSD, text: H.money(PSD), color: C.red });
      }
      H.axes(gA, { xs: xs, ys: ys, x0: 0, x1: 7, y0: 0, y1: 50, xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: plainTicks([10, 20, 30, 40, 50], ys, vals, ts),
                   yFmt: function (v) { return '$' + v; }, yLabel: 'Price, cost per unit', xLabel: 'Units, q', grid: true });

      costCurves(gC, gL, H, xs, ys, { x1: 6.2, xMid: 5.4, yTop: 50, avoid: [YP], ts: ts });

      /* where the firm was at the higher prices it has passed: small dots, the start of a supply curve */
      var seen = Math.max(s.k, s.from);
      for (var i = 0; i <= seen; i++) {
        var pi = DOWN[i];
        if (pi > p + 0.02 && pi >= PSD) H.dot(gD, xs(supply(pi)), ys(pi), '#b9a3b2', 5);
      }
      /* the price line slides; the firm's point slides with it along SMC, and drops to q = 0 below $6 */
      el('line', { x1: L, y1: YP, x2: R, y2: YP, stroke: C.blue, 'stroke-width': 3.5 }, gS);
      if (z !== 'shut') {
        var q = supply(p), X = xs(q), YV = ys(SAVC(q));
        H.vline(gS, X, YP, Y0, C.plum, '7 6', 1.8);
        if (YV - YP > 3) el('line', { x1: X, y1: YP, x2: X, y2: YV, stroke: C.green, 'stroke-width': 5 }, gS);
        H.dot(gD, X, YV, C.gold, 6);
        H.dot(gD, X, YP, C.plum, 7.5);
        el('text', H.halo({ x: X, y: Y0 + 52, 'font-size': 20, 'font-weight': 750, 'text-anchor': 'middle', fill: C.plum }), gL, 'q = ' + H.num(q, 2).replace(/\.?0+$/, ''));
      } else {
        H.dot(gD, L, YP, C.plum, 7.5);
        el('text', H.halo({ x: L + 6, y: Y0 + 52, 'font-size': 20, 'font-weight': 750, 'text-anchor': 'start', fill: C.plum }), gL, 'q = 0');
      }
      yValueLabels(gL, H, ys, L, vals, ts, null);
    },

    table: function (k, P, H) {
      var rows = [], self = this;
      for (var i = 0; i <= k; i++) {
        var r = this.row(i), dec, dc;
        if (r.z === 'shut') { dec = 'Shut down'; dc = 'bad'; }
        else if (Math.abs(r.p - PSD) < 1e-9) { dec = 'Either'; dc = 'tag'; }
        else if (r.z === 'loss') { dec = 'Produce'; dc = 'down'; }
        else { dec = 'Produce'; dc = 'good'; }
        rows.push({
          cls: i === k ? 'new' : '',
          c: [this.pTxt(H, r.p), r.z === 'shut' ? '0' : H.num(r.q, 2).replace(/\.?0+$/, ''), r.pi == null ? '&lt; ' + H.money(-64) : H.money(r.pi, 2), H.money(-64), dec],
          tdc: ['up', null, r.pi == null ? 'bad' : r.pi >= -1e-9 ? 'good' : (r.pi > -64 + 1e-9 ? null : 'bad'), null, dc]
        });
      }
      return { head: ['Price', '<i>q</i>', 'Profit: produce', 'Profit: shut down', 'Decision'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var r = this.row(k), p = this.pTxt(H, r.p), q = H.num(r.q, 2).replace(/\.?0+$/, '');
      if (k === 0) return 'At <span class="up">' + p + '</span> the firm makes ' + q + ' units, where <i>P</i> = <i>SMC</i>, and earns a profit of <span class="good">' + H.money(r.pi, 2) + '</span>. Shutting down would lose $64. Easy: produce. Press <b>Lower the price</b>.';
      if (Math.abs(r.p - BE.P) < 1e-9) return 'At <b>' + p + '</b>, the bottom of <i>ATC</i>, the firm makes ' + q + ' units and its profit is exactly <b>$0</b>. This is the <b>break-even price</b>: below it, the firm makes a loss.';
      if (Math.abs(r.p - PSD) < 1e-9) return 'At <b>$6</b> the firm makes 2 units, where <i>P</i> = <i>SMC</i> = <i>AVC</i>, and loses <span class="bad">$64</span>: exactly what it loses by shutting down. This is the <b>shutdown price</b>, the bottom of <i>AVC</i>.';
      if (r.z === 'shut') {
        return 'At <span class="up">' + p + '</span> the price is below <i>AVC</i> at every output (its lowest is $6), so each unit fails to cover even its own variable cost and any output loses more than $64. The firm <span class="bad">shuts down</span>: <i>q</i> = 0, loss $64.' +
          (k === DOWN.length - 1 ? ' Every price below $6 ends the same way. (Shutting down is a short-run choice: the firm still pays its fixed cost. Leaving the industry for good, exit, is a long-run choice, made when the price stays below min <i>LAC</i>.)' : '');
      }
      if (r.z === 'loss') {
        return 'At <span class="up">' + p + '</span> the firm makes ' + q + ' units and <span class="bad">loses ' + H.money(-r.pi, 2) + '</span>. That is less than the $64 it loses by shutting down, because the price still covers <i>AVC</i> (' + H.money(r.savc, 2) + ', the green gap). <b>Keep producing.</b>';
      }
      return 'At <span class="up">' + p + '</span> the firm makes ' + q + ' units, where <i>P</i> = <i>SMC</i>, and earns <span class="good">' + H.money(r.pi, 2) + '</span>. Still more than &minus;&#8288;$64: produce.';
    }
  });

  /* =========================================================================================== 7.5 */
  var UP = [2, 4, PSD, 13, 20, BE.P, 35, 45];   // $6 shutdown, $26 break-even; 2, 3, 4, 5 units at $6, $13, $26, $45 (Example 7.3)
  var PB = 4;                                     // the last price below the shutdown price
  window.ANIMS.push({
    fig: '7.5', num: '7.4',
    title: 'The price rises: the supply curve appears',
    blurb: 'Raise the price step by step and mark how much the firm makes. The dots trace the supply curve: q = 0 below $6, then SMC.',
    sub: 'Raise the market price step by step. At each price the firm makes the quantity where <i>P</i> = <i>SMC</i>, or nothing if the price is below <i>AVC</i>. Each (quantity, price) pair leaves a dot on the supply graph.',
    next: function (k) { return k >= UP.length - 1 ? 'Join the dots' : 'Raise the price'; },
    prev: function (k) { return k >= UP.length ? 'Hide the curve' : 'Lower the price'; },
    doneLabel: function () { return 'That is the supply curve'; },
    max: function () { return UP.length; },
    maxTextScale: 1.8,
    viewBox: [1000, 650],
    note: 'Supply is marginal cost read sideways: at each price the firm supplies the <i>q</i> where <i>P</i> = <i>SMC</i>, as long as <i>P</i> covers <i>AVC</i> (from $6). Below $6 it supplies nothing. As a formula (the textbook\'s Example 7.3), <i>q</i> = (4 + &radic;(3<i>P</i> &minus; 14)) / 3: 2, 3, 4 and 5 units at $6, $13, $26 and $45.',

    row: function (i) { var p = UP[Math.min(i, UP.length - 1)], q = supply(p); return { p: p, q: q, pi: F.profit(base, p, q) }; },

    /* gliding: a step is its price (and, at the end, how far the supply curve is drawn). The firm's point is
       worked out from the price as it rises, so it slides along SMC, and the supply panel's dot rises with it,
       leaving a dot behind at each whole price it passes. */
    dur: 1000,
    at: function (k) { return { p: UP[Math.min(k, UP.length - 1)], join: k >= UP.length ? 1 : 0 }; },
    /* where the firm is at a price part way between two steps. From $4 to $6 the move is the jump at the shutdown
       point: the price rises to $6 in the first half, then the firm's output slides out from 0 to 2 units at $6. */
    pos: function (p) {
      if (p > PB && p < PSD) { var u = (p - PB) / (PSD - PB); return { p: PB + (PSD - PB) * Math.min(1, 2 * u), q: QSD * Math.max(0, 2 * u - 1) }; }
      return { p: p, q: supply(p) };
    },

    draw: function (svg, s, P, H, dir) {
      var C = H.C, el = H.el, ts = textScale(svg, this), J = s.join, live = 1 - seg(J, 0, 0.45), at = this.pos(s.p), p = at.p, q = at.q;
      /* side by side; on a phone the two panels stack, so each gets the full width */
      var w = svg.getBoundingClientRect().width, stack = w > 0 && w < 560;
      svg.setAttribute('viewBox', stack ? '0 0 1000 1400' : '0 0 1000 650');
      var X1 = stack ? 6.6 : 6, xs = stack ? H.lin(0, X1, 110, 880) : H.lin(0, 6, 92, 452), xr = stack ? xs : H.lin(0, 6, 640, 955);
      var ys = stack ? H.lin(0, 50, 590, 100) : H.lin(0, 50, 585, 90), yr = stack ? H.lin(0, 50, 1300, 810) : ys;
      var gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      var YP = ys(p), Y0 = ys(0), YR = yr(p), R0 = yr(0);
      function op(e, v) { if (v < 1) e.setAttribute('opacity', Math.max(0, v).toFixed(3)); return e; }
      function pTxt(v) { return Math.abs(v - Math.round(v)) < 0.005 ? H.money(Math.round(v)) : H.money(v, 2); }
      function qTxt(v) { return v < 0.005 ? '0' : H.num(v, 2).replace(/\.?0+$/, ''); }
      var ticks = [10, 20, 30, 40, 50];
      H.axes(gA, { xs: xs, ys: ys, x0: 0, x1: X1, y0: 0, y1: 50, xTicks: [1, 2, 3, 4, 5, 6], yTicks: ticks,
                   yFmt: function (v) { return '$' + v; }, yLabel: 'Cost per unit', xLabel: 'q', grid: true });
      H.axes(gA, { xs: xr, ys: yr, x0: 0, x1: X1, y0: 0, y1: 50, xTicks: [1, 2, 3, 4, 5, 6], yTicks: ticks,
                   yFmt: function (v) { return '$' + v; }, yLabel: 'Price', xLabel: 'q supplied', grid: true });

      costCurves(gC, gL, H, xs, ys, { x1: 6, xMid: 5.3, yTop: 50, avoid: live > 0.5 ? [YP] : [], ts: ts, fade: true });

      if (J > 0) {
        /* join the dots: up the price axis to $6, across to 2 units, then up along SMC */
        var a = seg(J, 0, 0.3), b = seg(J, 0.3, 0.45), c = seg(J, 0.45, 1);
        if (a > 0) el('line', { x1: xr(0), y1: R0, x2: xr(0), y2: R0 + (yr(PSD) - R0) * a, stroke: C.plum, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.85 }, gS);
        if (b > 0) H.hline(gS, yr(PSD), xr(0), xr(0) + (xr(QSD) - xr(0)) * b, C.plum, '4 6', 1.8);
        if (c > 0) {
          H.part(H.curve(gS, SMC, QSD, qSMC(48.5), xr, yr, { stroke: C.plum, 'stroke-width': 6, opacity: 0.85 }, 60), c);
          H.part(H.curve(gC, SMC, QSD, qSMC(48.5), xs, ys, { stroke: C.plum, 'stroke-width': 9, opacity: 0.28 }, 60), c);
        }
        var lz = seg(J, 0.2, 0.45), lo = seg(J, 0.75, 1);
        if (lz > 0) op(H.label(gL, xr(0) + 22, yr(2.5) + 7, 'q = 0 below $6', C.plum, { size: 18 }), lz);
        if (lo > 0) {
          op(H.label(gL, xr(qSMC(48.5)) + 12, yr(48.5) + 8, 'S', C.plum, { size: 21, weight: 800 }), lo);
          op(H.label(gL, xr(qSMC(30)) + 14, yr(30) + 7, 'S = SMC', C.plum, { size: 18 }), lo);
          op(H.label(gL, xr(qSMC(30)) + 14, yr(30) + 7 + 22 * ts, 'from $6 up', C.plum, { size: 18 }), lo);
        }
      }

      /* dots left behind at the whole prices already passed; the live dot rides on top of the newest */
      var seen = Math.min(Math.max(s.k, s.from), UP.length - 1);
      for (var i = 0; i <= seen; i++) {
        var o = this.row(i);
        if (o.p < p - 0.02 || J > 0) H.dot(gD, xr(o.q), yr(o.p), '#9d7a91', 6);
      }

      if (live > 0) {
        var gF = op(el('g', {}, gL), live), gFS = op(el('g', {}, gS), live), gFD = op(el('g', {}, gD), live);
        var X = xs(q), L = xs(0);
        el('line', { x1: L, y1: YP, x2: xs(6), y2: YP, stroke: C.blue, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, gFS);
        H.label(gF, xs(6) + 10, YP + 7, 'P = ' + pTxt(p), C.blue);
        /* a faint guide carries the price across to the right panel */
        if (q > 0.01) H.hline(gFS, YR, xr(0), xr(q), C.blue, '2 5', 1.4);
        if (q > 0.01) H.vline(gFS, X, YP, Y0, C.plum, '7 6', 1.8);
        H.dot(gFD, X, YP, C.plum, 7.5);
        el('text', H.halo({ x: Math.max(X, L + 40 * ts), y: Y0 + 52, 'font-size': 20, 'font-weight': 750, 'text-anchor': 'middle', fill: C.plum }), gF, 'q = ' + qTxt(q));
        /* the live dot on the supply graph rises with the price; its coordinates count as it moves */
        H.dot(gFD, xr(q), YR, C.plum, 8);
        var lab = '(' + qTxt(q) + ', ' + pTxt(p) + ')', side = seg(q, 2, 2.9);
        if (side < 1) op(H.label(gF, xr(q) + 14, YR + 7, lab, C.plum, { size: 18 }), 1 - side);
        if (side > 0) op(H.label(gF, xr(q) - 14, YR - 12, lab, C.plum, { size: 18, anchor: 'end' }), side);
      }
    },

    table: function (k, P, H) {
      var rows = [], last = Math.min(k, UP.length - 1);
      for (var i = 0; i <= last; i++) {
        var o = this.row(i);
        rows.push({ cls: i === k ? 'new' : '', c: [H.money(o.p), o.q ? H.num(o.q) : '0', H.money(o.pi, 2)],
                    tdc: ['up', 'tag', o.pi > 1e-9 ? 'good' : o.pi < -1e-9 ? 'bad' : null] });
      }
      return { head: ['Price', 'Quantity supplied', 'Profit'], rows: rows };
    },

    say: function (k, P, dir, H) {
      if (k >= UP.length) return 'Join the dots: that is the firm\u2019s <b>supply curve</b>. It sits on the price axis (<i>q</i> = 0) below $6, jumps to 2 units at $6, then follows <i>SMC</i> up. Supply is marginal cost read sideways.';
      var r = this.row(k), p = H.money(r.p), q = H.num(r.q, 2).replace(/\.?0+$/, '');
      if (r.p < PSD) return 'At <span class="up">' + p + '</span> the price is below <i>AVC</i> everywhere (its lowest is $6), so the firm shuts down: it supplies <b>0</b> and loses its $64 fixed cost. The dot sits on the price axis.' +
        (k === 0 ? ' Press <b>Raise the price</b>.' : '');
      if (r.p === PSD) return 'At <span class="up">$6</span> the price just covers <i>AVC</i>. Producing 2 units loses $64, the same as shutting down, so supply jumps from 0 to <b>2</b>: the shutdown point.';
      var s = 'At <span class="up">' + p + '</span> the firm supplies <b>' + q + '</b> units, where ' + p + ' = <i>SMC</i>. Profit: ' + (r.pi > 1e-9 ? '<span class="good">' : r.pi < -1e-9 ? '<span class="bad">' : '<span>') + H.money(r.pi, 2) + '</span>.';
      if (r.pi < -1e-9) s += ' A loss, but smaller than the $64 from shutting down.';
      else if (Math.abs(r.pi) < 1e-9) s += ' This is the break-even point, the bottom of <i>ATC</i>.';
      else s += ' The new dot lands on <i>SMC</i> again.';
      return s;
    }
  });
})();
