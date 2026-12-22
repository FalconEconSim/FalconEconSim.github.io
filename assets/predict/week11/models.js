/* Week 11 economics for "Predict, then see" (ported from lab/week11/v5 onto the shared kit).
 * Pure functions, no DOM. Loaded by the page and by verify.js in node (module.exports), so every
 * number the page shows is a number the script checked.
 *
 * Defaults match week11-viz.html and the textbook (ch. 11 benchmarks, final chapter of Dec 21, 2026):
 *   11.1  Example 11.2: MB = 100 - Q, PMC = 10 + Q, MEC $20 -> Q_E 45 at $55, Q* 35 at $65, DWL $100, tax $20
 *   11.2  Example 11.5: MAC_A = 2a_A, MAC_B = 8a_B, total 100 -> a_A 80, a_B 20, permit price $160,
 *         $8,000 vs $12,500 for equal cuts (saves 36%)
 *   11.3  Section 11.4.1 (flu shots): MB = 100 - Q, PMC = 10 + Q, MEB $20 -> Q_E 45, Q* 55, DWL $100, subsidy $20
 *   11.4  Example 11.1 (fireworks, $100s): MB_A = 10 - Q, MB_B = 8 - Q, MC = 6 -> sum 18 - 2Q, Q* = 6;
 *         A alone buys 4, B adds nothing (MB_B(4) = 4 < 6); DWL 4 ($400). At Q = 2: 8 + 6 = 14.
 *   11.5  Example 11.3: the mill's gain MB - PMC = 90 - 2Q, the fishery's damage MEC = $20 a ton ->
 *         Q* = 35 from either right. Mill holds the right: the fishery pays $100 to $200 (the mill's
 *         lost gain, the fishery's saved damage). Fishery holds it: the mill pays at least $700
 *         (at most its whole gain from the 35 tons, $1,925).
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function range(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function isMult(v, step) { return Math.abs(v / step - Math.round(v / step)) < 1e-9; }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
  // full marks within `full`, zero at `zero`, linear between (absolute error e)
  function lin(e, full, zero) { e = Math.abs(e); return e <= full ? 1 : clamp01(1 - (e - full) / (zero - full)); }
  function draw(gen, valid, prev, rng) {
    for (var i = 0; i < 20000; i++) {
      var p = gen(rng);
      if (valid(p) && (!prev || !same(p, prev))) return p;
    }
    throw new Error('no valid draw');
  }
  // an axis that reaches past vmax with at most 7 ticks on a 1-2-5 step
  function niceAxis(vmax) {
    var steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= 7) return { D: D, s: s }; }
    return { D: Math.ceil(vmax / 1000) * 1000, s: 1000 };
  }

  /* ---------- 11.1 Negative externality, Pigouvian tax (has a film) ----------
   * MB = a - Q, PMC = c + Q, constant MEC m, SMC = PMC + MEC. */
  var pigou = {
    defaults: function () { return { a: 100, c: 10, m: 20 }; },
    gen: function (rng) { return { a: pick(rng, range(80, 120, 10)), c: pick(rng, [0, 10, 20, 30]), m: pick(rng, range(10, 40, 2)) }; },
    valid: function (p) {
      var s = pigou.solve(p);
      return s.Qs >= Math.max(15, 0.18 * p.a) && s.QE - s.Qs >= 5 && s.QE <= 0.6 * p.a;
    },
    random: function (rng, prev) { return draw(pigou.gen, pigou.valid, prev, rng); },
    solve: function (p) {
      var QE = (p.a - p.c) / 2, Qs = (p.a - p.c - p.m) / 2;
      return {
        QE: QE, PE: p.a - QE,              // market: PMC = MB
        Qs: Qs, Ps: p.a - Qs,              // optimum: SMC = MB
        tax: p.m,                           // t* = MEC(Q*), constant MEC
        keep: p.a - Qs - p.m,               // what firms keep per unit under the tax
        smcE: p.c + p.m + QE,               // SMC at the market quantity (top of the DWL triangle)
        dwl: p.m * p.m / 4                  // 1/2 x (QE - Q*) x MEC, and QE - Q* = MEC / 2
      };
    },
    // the market under an arbitrary per-unit tax t: PMC + t = MB
    withTax: function (p, t) {
      var Q = Math.max(0, (p.a - p.c - t) / 2), Qs = (p.a - p.c - p.m) / 2;
      return { Q: Q, P: p.a - Q, dwl: (Q - Qs) * (Q - Qs) };   // triangle with base |Q - Q*| and height 2|Q - Q*|
    },
    // the explore stepper's top: keep Q* at least 5
    mMax: function (p) { return Math.min(50, p.a - p.c - 10); },
    // the tax arrow sits left of Q*, far enough from it that the handle never covers the answer
    xq: function (p) { var s = pigou.solve(p); return s.Qs < 0.33 * p.a ? Math.max(0.06 * p.a, s.Qs - 0.13 * p.a) : 0.2 * p.a; },
    domain: function (p) { var y = niceAxis(p.a + 15); return { X: p.a, Y: y.D, xs: 20, ys: y.s }; },
    score: function (p, g) {
      var s = pigou.solve(p), d = pigou.domain(p);
      function pt(gp, Q, P) { return gp ? lin(Math.hypot((gp.x - Q) / d.X, (gp.y - P) / d.Y), 0.02, 0.14) : 0; }
      var sm = pt(g.mk, s.QE, s.PE), so = pt(g.op, s.Qs, s.Ps);
      var st = g.t == null ? 0 : lin(g.t - p.m, 1, Math.max(p.m, 10));
      return { total: Math.round(100 * (0.25 * sm + 0.4 * so + 0.35 * st)), parts: [sm, so, st] };
    }
  };

  /* ---------- 11.2 Cap-and-trade: equalize marginal abatement cost ----------
   * MAC_A = al e_A, MAC_B = be e_B, e_A + e_B = T. The graph is the textbook "split" picture:
   * x = e_A from the left, so B's abatement T - x runs from the right. */
  var cap = {
    defaults: function () { return { al: 2, be: 8, T: 100 }; },
    gen: function (rng) {
      var lo = pick(rng, [1, 2, 3]), hi = lo * pick(rng, [2, 3, 4]), swap = rng() < 0.4;
      return { al: swap ? hi : lo, be: swap ? lo : hi, T: pick(rng, [60, 80, 100, 120]) };
    },
    valid: function (p) { return Number.isInteger(cap.solve(p).eA); },
    random: function (rng, prev) { return draw(cap.gen, cap.valid, prev, rng); },
    // total abatement cost when A cleans x: areas under each MAC line
    cost: function (p, x) { return 0.5 * p.al * x * x + 0.5 * p.be * (p.T - x) * (p.T - x); },
    solve: function (p) {
      var eA = p.be * p.T / (p.al + p.be), eB = p.T - eA, lam = p.al * eA;
      var ct = cap.cost(p, eA), eq = cap.cost(p, p.T / 2);
      return { eA: eA, eB: eB, lam: lam, costA: 0.5 * p.al * eA * eA, costB: 0.5 * p.be * eB * eB,
        ct: ct, eq: eq, save: eq - ct, pct: (eq - ct) / eq, cheap: p.al < p.be ? 'A' : 'B' };
    },
    domain: function (p) {
      var s = cap.solve(p), y = niceAxis(1.8 * s.lam);
      return { X: p.T, Y: y.D, xs: p.T <= 35 ? 5 : p.T <= 70 ? 10 : p.T <= 140 ? 20 : 25, ys: y.s };
    },
    score: function (p, g) {
      var s = cap.solve(p), e = lin(g.x - s.eA, 0.5, 0.3 * p.T);
      return { total: Math.round(100 * e), parts: [e] };
    }
  };

  /* ---------- 11.3 Positive externality, Pigouvian subsidy ----------
   * MB = a - Q, MC = c + Q, constant MEB m, MSB = MB + MEB. */
  var pos = {
    defaults: function () { return { a: 100, c: 10, m: 20 }; },
    gen: function (rng) { return { a: pick(rng, range(80, 120, 10)), c: pick(rng, [0, 10, 20]), m: pick(rng, range(14, 40, 2)) }; },
    valid: function (p) { var s = pos.solve(p); return s.Qs <= 0.75 * p.a && s.QE >= 0.3 * p.a; },
    random: function (rng, prev) { return draw(pos.gen, pos.valid, prev, rng); },
    msb: function (p, q) { return p.a + p.m - q; },
    solve: function (p) {
      var QE = (p.a - p.c) / 2, Qs = (p.a - p.c + p.m) / 2;
      return { QE: QE, PE: p.c + QE, Qs: Qs, Ps: p.c + Qs, sub: p.m, msbE: p.a + p.m - QE, dwl: p.m * p.m / 4 };
    },
    // the market under a per-unit subsidy s: MB + s = MC
    withSub: function (p, s) {
      var Q = (p.a - p.c + s) / 2, Qs = (p.a - p.c + p.m) / 2;
      return { Q: Q, P: p.c + Q, dwl: (Q - Qs) * (Q - Qs) };
    },
    mMax: 40,
    // the frame fits MEB up to $40 in Explore, and does not depend on this round's MEB (no hint)
    domain: function (p) { var y = niceAxis(p.a + pos.mMax + 8); return { X: p.a, Y: y.D, xs: 20, ys: y.s }; },
    // g.draw: [{x, y} | null] samples of the student's MSB; g.q: their Q*
    score: function (p, g) {
      var s = pos.solve(p), errs = 0, n = 0;
      (g.draw || []).forEach(function (pt) { if (pt) { errs += Math.abs(pt.y - pos.msb(p, pt.x)); n++; } });
      var meanErr = n ? errs / n : null;
      var sd = n ? lin(meanErr, 2, Math.max(p.m, 15)) : 0;
      var sq = g.q == null ? 0 : lin(g.q - s.Qs, 0.5, 0.1 * p.a);
      return { total: Math.round(100 * (0.6 * sd + 0.4 * sq)), parts: [sd, sq], meanErr: meanErr };
    }
  };

  /* ---------- 11.4 Public good: vertical summation (Example 11.1, Fig 11.1) ----------
   * Two businesses share every minute Q of a fireworks show. MB_A = a - Q, MB_B = b - Q (b < a), MC = c,
   * money in $100s. Samuelson: MB_A + MB_B = MC. q0 is the quantity where the student adds the two MBs. */
  var vsum = {
    defaults: function () { return { a: 10, b: 8, c: 6, q0: 2 }; },
    gen: function (rng) {
      var a = pick(rng, [8, 9, 10, 11, 12, 13, 14]), b = pick(rng, range(4, a - 1, 1)), c = pick(rng, range(2, a - 2, 1));
      return { a: a, b: b, c: c, q0: pick(rng, [1, 2, 3]) };
    },
    valid: function (p) {
      var s = vsum.solve(p);
      // both MBs still positive at Q* (the sum is 18 - 2Q there, as in Fig 11.1), A buys at least 2 minutes alone,
      // the gap from A's own stop to Q* is at least 2 minutes (as in the chapter), and the student adds the MBs left of A's stop
      return p.b < p.a && s.Qs <= p.b - 1 && s.QA >= 2 && s.Qs - s.QA >= 2 && p.q0 < s.QA && s.b0 >= 3;
    },
    random: function (rng, prev) { return draw(vsum.gen, vsum.valid, prev, rng); },
    mbA: function (p, q) { return Math.max(0, p.a - q); },
    mbB: function (p, q) { return Math.max(0, p.b - q); },
    sum: function (p, q) { return vsum.mbA(p, q) + vsum.mbB(p, q); },
    solve: function (p) {
      var Qs = (p.a + p.b - p.c) / 2, QA = p.a - p.c, gap = p.b - p.a + p.c;
      return { Qs: Qs, QA: QA, bAtA: p.b - QA, s0: p.a + p.b - 2 * p.q0, a0: p.a - p.q0, b0: p.b - p.q0,
        sumAtA: p.a + p.b - 2 * QA, dwl: gap * gap / 4,
        // the extension from A's stop to Q* (section 11.3): each business's value of those minutes (trapezoids) and its cost
        rA: (Qs - QA) * (p.a - QA + p.a - Qs) / 2, rB: (Qs - QA) * (p.b - QA + p.b - Qs) / 2, cost: p.c * (Qs - QA) };
    },
    domain: function (p) { var y = niceAxis((p.a + p.b) * 1.05); return { X: p.a, Y: y.D, xs: p.a <= 10 ? 2 : p.a <= 14 ? 2 : 5, ys: y.s }; },
    score: function (p, g) {
      var s = vsum.solve(p), d = vsum.domain(p);
      var s0 = g.y0 == null ? 0 : lin((g.y0 - s.s0) / d.Y, 0.015, 0.2);
      var so = g.qs == null ? 0 : lin((g.qs - s.Qs) / d.X, 0.02, 0.25), sa = g.qa == null ? 0 : lin((g.qa - s.QA) / d.X, 0.02, 0.25);
      return { total: Math.round(100 * (0.3 * s0 + 0.4 * so + 0.3 * sa)), parts: [s0, so, sa] };
    }
  };

  /* ---------- 11.5 The Coase theorem (Example 11.3) ----------
   * The mill's gain from each ton, MB - PMC = a - bQ; the fishery's damage MEC = m + dQ ($20 a ton in the
   * chapter, d = 0; random rounds may let the damage rise). Field names keep the old S for the quantity. */
  var coase = {
    defaults: function () { return { a: 90, b: 2, m: 20, d: 0 }; },
    gen: function (rng) {
      var d = pick(rng, [0, 0, 0, 1, 2]);
      return { a: pick(rng, range(60, 120, 10)), b: pick(rng, [1, 2, 2, 3]), m: d ? pick(rng, [0, 10]) : pick(rng, range(10, 40, 5)), d: d };
    },
    valid: function (p) {
      var s = coase.solve(p);
      return Number.isInteger(s.Smax) && isMult(s.Ss, 0.5) && s.Smax <= 80 && s.Smax >= 20 && s.Ss >= 0.3 * s.Smax && s.Ss <= 0.85 * s.Smax &&
        p.m + p.d * s.Smax <= 1.2 * p.a;
    },
    random: function (rng, prev) { return draw(coase.gen, coase.valid, prev, rng); },
    mb: function (p, S) { return Math.max(0, p.a - p.b * S); },
    md: function (p, S) { return p.m + p.d * S; },
    solve: function (p) {
      var Smax = p.a / p.b, Ss = (p.a - p.m) / (p.b + p.d), price = p.m + p.d * Ss;
      return {
        Smax: Smax, Ss: Ss, price: price,
        // the mill holds the right: it starts at Smax; the fishery pays it to cut back to Q*
        fLoss: 0.5 * (Smax - Ss) * price,                                   // mill's lost gain: area under its gain line from Q* to Smax
        nSave: p.m * (Smax - Ss) + 0.5 * p.d * (Smax * Smax - Ss * Ss),     // fishery's avoided damage: area under MEC from Q* to Smax
        // the fishery holds the right: output starts at 0; the mill pays for permission up to Q*
        nHarm: p.m * Ss + 0.5 * p.d * Ss * Ss,                              // fishery's damage from 0 to Q*
        fGain: p.a * Ss - 0.5 * p.b * Ss * Ss                               // mill's gain from 0 to Q*
      };
    },
    domain: function (p) {
      var s = coase.solve(p), y = niceAxis(Math.max(p.a, p.m + p.d * s.Smax) * 1.06);
      return { X: s.Smax, Y: y.D, xs: s.Smax <= 35 ? 5 : 10, ys: y.s };
    },
    score: function (p, g) {
      // zero at 80% of the way back to each marker's start (Q* sits near the mill's own 45 in Example 11.3)
      var s = coase.solve(p), sf = lin(g.f - s.Ss, 0.5, 0.8 * (s.Smax - s.Ss)), sn = lin(g.n - s.Ss, 0.5, 0.8 * s.Ss);
      return { total: Math.round(100 * (sf + sn) / 2), parts: [sf, sn] };
    }
  };

  var api = { pigou: pigou, cap: cap, pos: pos, vsum: vsum, coase: coase, util: { lin: lin, niceAxis: niceAxis, isMult: isMult, clamp: clamp } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.W11 = api;
})(this);
