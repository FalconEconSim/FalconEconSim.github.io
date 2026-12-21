/* Week 7 step animations, part 1: 7.1 (make one more unit).
 * The textbook's benchmark firm (Chapter 7): STC = 64 + 10q - 4q^2 + q^3 (W7.firm with a = 10, b = 4, F = 64), so
 * SMC = 10 - 8q + 3q^2, shutdown at $6 (q = 2), break-even at $26 (q = 4). At $45 the table is Example 7.1's:
 * q = 3 to 7, STC 85, 104, 139, 196, 281, profit 50, 76, 86, 74, 34. Needs assets/predict/week7/models.js (window.W7). */
(function () {
  'use strict';
  var F = window.W7.firm, base = { a: 10, b: 4, F: 64 };
  function TC(q) { return F.tc(base, q); }

  (window.ANIMS = window.ANIMS || []).push({
    fig: '7.1',
    title: 'Make one more unit',
    blurb: 'Revenue, cost and profit, one unit at a time (the textbook\'s Example 7.1). Profit peaks where the next unit costs more than the price (P = MC).',
    sub: 'The firm sells every unit at the market price <i>P</i>. Its total cost is the textbook\'s benchmark, <i>STC</i> = 64 + 10<i>q</i> &minus; 4<i>q</i>&sup2; + <i>q</i>&sup3;, and $64 of that is fixed. Add one unit at a time: does the next unit bring in more than it costs?',
    params: [{ key: 'P', label: 'Market price (<i>P</i>)', value: 45, options: [{ v: 6, label: '$6' }, { v: 13, label: '$13' }, { v: 26, label: '$26' }, { v: 45, label: '$45' }] }],
    next: 'Make one more unit', prev: 'One fewer unit',
    doneLabel: function () { return 'That is enough units'; },
    max: function (P) { return { 6: 4, 13: 5, 26: 6, 45: 7 }[P.P] || 6; },
    viewBox: [1000, 650],
    note: 'Extra revenue from one more unit is marginal revenue (<i>MR</i>): for a price taker, the price. Extra cost is marginal cost (<i>MC</i>). Profit rises while <i>MR</i> &gt; <i>MC</i> and falls once <i>MC</i> &gt; <i>MR</i>.',

    /* the best whole number of units (ties go to the larger, so at $6 it is 2, which loses the same $64 as closing) */
    best: function (P) {
      var b = 0;
      for (var i = 1; i <= this.max(P); i++) if (P.P * i - TC(i) >= P.P * b - TC(b) - 1e-9) b = i;
      return b;
    },

    /* gliding: a step is the number of units; the curves grow continuously out to it */
    dur: 950,
    at: function (k) { return { q: k }; },

    draw: function (svg, s, P, H, dir) {
      var C = H.C, el = H.el, p = P.P, qs = this.best(P), Q = s.q;
      function R(q) { return p * q; }
      function Pi(q) { return R(q) - TC(q); }
      function clamp01(v) { return Math.max(0, Math.min(1, v)); }
      var xs = H.lin(0, 7.6, 110, 880);
      var ya = H.lin(0, 350, 285, 50);         // panel (a): revenue and cost
      var yb = H.lin(-120, 100, 610, 400);      // panel (b): profit
      var gA = el('g', {}, svg), gC = el('g', {}, svg), gS = el('g', {}, svg), gD = el('g', {}, svg), gL = el('g', {}, svg);
      H.axes(gA, { xs: xs, ys: ya, x0: 0, x1: 7.6, y0: 0, y1: 350, xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [100, 200, 300],
                   yFmt: function (v) { return '$' + v; }, yLabel: 'Revenue, cost', xLabel: 'Units, q', grid: true });
      H.axes(gA, { xs: xs, ys: yb, x0: 0, x1: 7.6, y0: -120, y1: 100, xAt: 0, yTicks: [-100, -50, 50, 100],
                   yFmt: function (v) { return H.money(v); }, yLabel: 'Profit', grid: true });
      el('text', { x: xs(0) - 11, y: yb(0) + 6, 'font-size': 18, 'text-anchor': 'end', fill: C.soft }, gA, '$0');
      el('text', { x: xs(7.6) + 22, y: yb(0) - 12, 'font-size': 21, 'font-weight': 600, 'text-anchor': 'end', fill: C.ink }, gA, 'q');
      el('text', { x: xs(0) - 8, y: yb(-120) + 30, 'font-size': 19, 'text-anchor': 'start', fill: C.soft }, gA, 'Loss');

      H.key(gA, xs(0) + 24, ya(350) + 8, C.blue, 'TR = total revenue = $' + p + ' \u00d7 q');
      H.key(gA, xs(0) + 24, ya(350) + 36, C.orange, 'STC = total cost');
      H.key(gA, xs(4.9), yb(-120) - 8, C.ink, 'profit = TR \u2212 STC');

      /* q*: fades in as the firm arrives there */
      var qsOn = qs > 0 ? clamp01((Q - qs + 0.35) / 0.35) : 0;
      if (qsOn > 0) {
        var x = xs(qs), g = el('g', { opacity: qsOn }, gS);
        H.vline(g, x, ya(350) + 50, ya(0), C.plum, '7 6', 1.8);
        H.vline(g, x, yb(100) - 6, yb(-120), C.plum, '7 6', 1.8);
        el('text', { x: x, y: ya(0) + 50, 'font-size': 20, 'font-weight': 700, 'text-anchor': 'middle', fill: C.plum }, g, 'q* = ' + qs);
      }

      /* the three curves, grown out to Q; a dot at every whole unit passed, and one riding the tip */
      if (Q > 0.001) {
        H.curve(gC, R, 0, Q, xs, ya, { stroke: C.blue }, Math.max(4, Math.ceil(Q * 14)));
        H.curve(gC, TC, 0, Q, xs, ya, { stroke: C.orange }, Math.max(4, Math.ceil(Q * 14)));
        H.curve(gC, Pi, 0, Q, xs, yb, { stroke: C.ink }, Math.max(4, Math.ceil(Q * 14)));
      }
      for (var i = 0; i <= Math.floor(Q + 1e-6); i++) {
        H.dot(gD, xs(i), ya(R(i)), C.blue); H.dot(gD, xs(i), ya(TC(i)), C.orange); H.dot(gD, xs(i), yb(Pi(i)), C.ink);
      }
      if (Math.abs(Q - Math.round(Q)) > 1e-6) {
        H.dot(gD, xs(Q), ya(R(Q)), C.blue, 5); H.dot(gD, xs(Q), ya(TC(Q)), C.orange, 5); H.dot(gD, xs(Q), yb(Pi(Q)), C.ink, 5);
      }

      if (Q < 1e-6) {
        H.label(gL, xs(0) + 14, ya(TC(0)) - 12, '$64 of fixed cost', C.orange, { size: 18 });
        H.label(gL, xs(0) + 14, yb(Pi(0)) + 26, H.money(Pi(0)) + ' if it makes nothing', C.ink, { size: 18 });
        return;
      }
      /* the unit being made (or taken back): its rises grow with it, and the numbers count */
      var K = Math.ceil(Q - 1e-6), q0 = K - 1, X = xs(Q);
      var r0 = R(q0), r1 = R(Q), c0 = TC(q0), c1 = TC(Q), p0 = Pi(q0), p1 = Pi(Q), d = p1 - p0;
      var full = { r: R(K) - r0, c: TC(K) - c0, d: Pi(K) - p0 };
      var lab = clamp01((Q - q0) / 0.5);
      H.hline(gS, ya(r0), xs(q0), X - 6); el('line', { x1: X - 6, y1: ya(r0), x2: X - 6, y2: ya(r1), stroke: C.blue, 'stroke-width': 4.5 }, gS);
      H.hline(gS, ya(c0), xs(q0), X + 6); el('line', { x1: X + 6, y1: ya(c0), x2: X + 6, y2: ya(c1), stroke: C.orange, 'stroke-width': 4.5 }, gS);
      H.hline(gS, yb(p0), xs(q0), X); el('line', { x1: X, y1: yb(p0), x2: X, y2: yb(p1), stroke: full.d >= 0 ? C.green : C.red, 'stroke-width': 4.5 }, gS);
      var costHigher = TC(K) >= R(K);
      var hiY = ya(Math.max(r1, c1)) - 12, loY = ya(Math.min(r1, c1)) + 24;
      var gl = el('g', { opacity: lab }, gL);
      H.label(gl, X - 12, costHigher ? loY : hiY, '+' + H.money(r1 - r0, Math.abs(Q - K) < 1e-6 ? null : 2), C.blue, { anchor: 'end' });
      H.label(gl, X + 14, costHigher ? hiY : loY, '+' + H.money(c1 - c0, 2), C.orange);
      H.label(gl, X + 14, full.d >= 0 ? yb(p1) - 12 : yb(p1) + 26, H.signed(d, 2), full.d >= 0 ? C.green : C.red);
    },

    table: function (k, P, H) {
      var p = P.P, qs = this.best(P), rows = [];
      for (var i = 0; i <= k; i++) {
        var mc = i ? TC(i) - TC(i - 1) : null, cls = [];
        if (i === k && i > 0) cls.push('new');
        if (i === qs && k >= qs) cls.push('best');
        rows.push({
          cls: cls.join(' '),
          c: [i + (i === 0 ? ' (none)' : '') + (i === qs && k >= qs ? ' <span class="tag">q*</span>' : ''),
              i ? H.money(p, 2) : '&mdash;', i ? H.money(mc, 2) : '&mdash;', H.money(p * i - TC(i), 2)],
          tdc: [null, null, i ? (mc < p ? 'up' : 'down') : null, null]
        });
      }
      return { head: ['Units (<i>q</i>)', 'Extra revenue (<i>MR</i>)', 'Extra cost (<i>MC</i>)', 'Profit'], rows: rows };
    },

    say: function (k, P, dir, H) {
      var p = P.P, qs = this.best(P), s;
      function Pi(q) { return p * q - TC(q); }
      if (k === 0) {
        s = dir === 'param' ? 'The market price is now <b>$' + p + '</b>. ' : '';
        return s + 'With no output the firm earns nothing and still pays its <b>$64</b> fixed cost, so its profit is ' + H.money(-64) + '. Press <b>Make one more unit</b>.';
      }
      var mc = TC(k) - TC(k - 1), d = Pi(k) - Pi(k - 1);
      if (dir === 'prev') {
        var u = k + 1, mcu = TC(u) - TC(u - 1), du = Pi(k) - Pi(u);
        s = 'The firm stops making unit ' + u + '. It brought in <span class="up">' + H.money(p) + '</span> and cost <span class="' + (mcu < p ? 'up' : 'down') + '">' + H.money(mcu, 2) +
            '</span>, so profit ' + (du >= 0 ? 'rises' : 'falls') + ' by ' + H.money(Math.abs(du), 2) + ', to ' + H.money(Pi(k), 2) + '.';
        return s;
      }
      s = 'Unit ' + k + ' brings in <span class="up">' + H.money(p) + '</span> and costs <span class="' + (mc < p ? 'up' : 'down') + '">' + H.money(mc, 2) +
          '</span>. Profit ' + (d >= 0 ? 'rises' : 'falls') + ' by ' + H.money(Math.abs(d), 2) + ', to ' + H.money(Pi(k), 2) + '.';
      if (k === qs) {
        var next = TC(qs + 1) - TC(qs);
        s += ' <b>This is q* = ' + qs + '.</b> Unit ' + (qs + 1) + ' would cost ' + H.money(next, 2) + ', more than the ' + H.money(p) + ' it sells for.';
        if (p === 6) s += ' At $6 the firm loses $64 either way: making 2 units or making none. That is the shutdown price, the bottom of <i>AVC</i>.';
        else if (p === 13) s += ' A loss, but $18 smaller than the $64 it would lose by shutting down: keep producing.';
        else if (p === 26) s += ' Profit is exactly $0: $26 is the break-even price, the bottom of <i>ATC</i>.';
        else if (p === 45) s += ' This is the textbook\'s Example 7.1: profit peaks at $86, and with calculus <i>SMC</i> = 10 &minus; 8<i>q</i> + 3<i>q</i>&sup2; = 45 exactly at <i>q</i> = 5.';
      } else if (k > qs) {
        s += ' Past q* every unit costs more than it sells for.';
      }
      return s;
    }
  });
})();
