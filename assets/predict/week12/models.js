/* Week 12 economics for "Predict, then see". Pure functions, no DOM. Loaded by the page and by
 * verify.js in node (module.exports), so every number the page shows is a number the script checked.
 *
 * Defaults match week12-viz.html and the textbook (final ch. 12 of Dec 21, 2026):
 *   12.1  Lemons (section 12.2, Fig 12.1). Buyers value a lemon at $1,200 and a peach at $2,400; a lemon
 *         owner's reservation price is $1,000, a peach owner's $2,000. E[WTP] = 1,200 + 1,200p, critical
 *         share p* = 800 / 1,200 = 2/3. The question asks about p = 0.50 (Example 12.1(b) and the film's
 *         case): the average offer is $1,800 < $2,000, peaches exit, and the most a buyer pays for a car
 *         on sale is $1,200 (the lemons-only, or unraveled, equilibrium).
 *   12.2  Spence (section 12.4.1, Fig 12.3; money in $000, s in years). y_H = 100, y_L = 40, c_H = 10s,
 *         c_L = 30s. The low type will not copy when 100 - 30s <= 40 (s >= 2); the high type still
 *         signals when 100 - 10s >= 40 (s <= 6). Separating range 2 <= s* <= 6, least-cost s* = 2.
 *   12.3  Moral hazard (sections 12.5 and 12.6, Fig 12.4, Table 12.1; $ millions). Profit = 20e, effort
 *         cost 2e^2, outside option 20, w = w0 + beta profit with the participation constraint binding.
 *         e = 5 beta; S2 (beta 0.5, w = 7.5 + 0.5 profit): e 2.5, profit 50, pay 32.5, shareholders 17.5;
 *         S3 (beta 1, w = -30 + profit): e 5, profit 100, pay 70, shareholders 30, the best without luck.
 *         With luck (variance 2,500, r = 0.04) the risk premium is 50 beta^2 and beta* = 1/2.
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function range(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
  function lin(e, full, zero) { e = Math.abs(e); return e <= full ? 1 : clamp01(1 - (e - full) / (zero - full)); }
  function gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { var t = a % b; a = b; b = t; } return a; }
  function draw(gen, valid, prev, rng) {
    for (var i = 0; i < 20000; i++) {
      var p = gen(rng);
      if (valid(p) && (!prev || !same(p, prev))) return p;
    }
    throw new Error('no valid draw');
  }
  // an axis from 0 that reaches past vmax with at most 8 ticks
  function niceAxis(vmax, steps) {
    steps = steps || [1, 2, 5, 10, 20, 25, 50, 100];
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= 8) return { D: D, s: s }; }
    return { D: Math.ceil(vmax / 200) * 200, s: 200 };
  }

  /* ---------- 12.1 The market for lemons ----------
   * p = (WL, WH, vL, vH, p0): buyers' value of a lemon / peach, owners' reserve for a lemon / peach,
   * and the share of peaches p0 the second question asks about. */
  var P0S = [0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8];
  var lemons = {
    defaults: function () { return { WL: 1200, WH: 2400, vL: 1000, vH: 2000, p0: 0.5 }; },
    gen: function (rng) {
      var WL = pick(rng, range(600, 1600, 100)), WH = WL + pick(rng, range(800, 2000, 100));
      return { WL: WL, WH: WH, vL: WL - pick(rng, [100, 200, 300, 400]), vH: pick(rng, range(WL + 100, WH - 200, 100)), p0: pick(rng, P0S) };
    },
    valid: function (p) {
      var s = lemons.solve(p);
      return p.vL > 0 && p.vL < p.WL && p.WL < p.vH && p.vH < p.WH && p.WH - p.vH >= 200 &&
        s.ps >= 0.35 && s.ps <= 0.85 && Math.abs(p.p0 - s.ps) >= 0.1 - 1e-9 && lemons.domain(p).Y / lemons.domain(p).ys <= 8 &&
        lemons.start(lemons.domain(p)).top - s.top > 0.26 * (p.WH - p.WL);
    },
    random: function (rng, prev) { return draw(lemons.gen, lemons.valid, prev, rng); },
    // the buyers' offer: the average value of a car drawn from the pool
    E: function (p, x) { return x * p.WH + (1 - x) * p.WL; },
    solve: function (p) {
      var num = p.vH - p.WL, den = p.WH - p.WL, g = gcd(num, den), ps = num / den, E0 = lemons.E(p, p.p0), pool = E0 >= p.vH;
      return { ps: ps, fn: num / g, fd: den / g, num: num, den: den, E0: E0, pool: pool,
        // the most a buyer pays for a car that is actually on sale at p0
        top: pool ? E0 : p.WL, lo: pool ? p.vH : p.vL, gainL: p.WL - p.vL, gainH: p.WH - p.vH };
    },
    // plot y = dollars - Y0; ticks every ys dollars (200, 400, 500 or 1,000)
    domain: function (p) {
      var steps = [200, 400, 500, 1000];
      for (var i = 0; i < steps.length; i++) {
        var s = steps[i], Y0 = Math.floor((p.WL - 150) / s) * s, top = Math.ceil((p.WH + 150) / s) * s;
        if ((top - Y0) / s <= 8 || i === steps.length - 1) return { X: 1, xs: 0.2, Y: top - Y0, ys: s, Y0: Y0 };
      }
    },
    start: function (D) { return { ps: 0.06, top: D.Y0 + Math.round(0.92 * D.Y / 10) * 10 }; },
    score: function (p, g) {
      var s = lemons.solve(p);
      var s1 = g.ps != null ? lin(g.ps - s.ps, 0.015, 0.2) : 0, s2 = g.top != null ? lin((g.top - s.top) / (p.WH - p.WL), 0.02, 0.25) : 0;
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 12.2 Spence signaling: the separating range ----------
   * p = (yH, yL, a, b): wages in $000, a year of education costs the high type a and the low type b
   * (c_H = a s, c_L = b s, s in years). */
  var spence = {
    defaults: function () { return { yH: 100, yL: 40, a: 10, b: 30 }; },
    gen: function (rng) {
      var yH = pick(rng, range(70, 150, 10)), a = pick(rng, [5, 10, 15, 20]);
      return { yH: yH, yL: pick(rng, range(20, yH - 30, 10)), a: a, b: a * pick(rng, [2, 3, 4]) };
    },
    valid: function (p) {
      var s = spence.solve(p), D = spence.domain(p);
      return s.lo === Math.round(s.lo) && s.hi === Math.round(s.hi) && s.hi - s.lo >= 2 && s.hi <= 8 && s.lo >= 0.25 * D.X - 1e-9 && s.hi <= 0.75 * D.X + 1e-9 && D.Y / D.ys <= 8 && D.X / D.xs <= 8;
    },
    random: function (rng, prev) { return draw(spence.gen, spence.valid, prev, rng); },
    high: function (p, s) { return p.yH - p.a * s; },   // high type's net pay with the diploma
    low: function (p, s) { return p.yH - p.b * s; },    // low type's net pay if it mimics
    // low type stays out when yH - b s <= yL; high type signals when yH - a s >= yL
    solve: function (p) {
      var gap = p.yH - p.yL, lo = gap / p.b, hi = gap / p.a;
      return { gap: gap, lo: lo, hi: hi, sep: p.b > p.a, hiLo: spence.high(p, lo) };
    },
    domain: function (p) {
      var s = spence.solve(p), x = niceAxis(s.hi * 1.25, [1, 2, 5, 10]), y = niceAxis(p.yH * 1.08, [10, 20, 25, 50]);
      return { X: x.D, xs: x.s, Y: y.D, ys: y.s };
    },
    start: function (D) { return { lo: Math.round(0.06 * D.X), hi: Math.round(0.94 * D.X) }; },
    score: function (p, g) {
      var s = spence.solve(p), D = spence.domain(p);
      // s* moves in whole years on an axis of at most 8 or 10, so one year off is an eighth of the frame: zero at 30%
      var s1 = g.lo != null ? lin((g.lo - s.lo) / D.X, 0.015, 0.3) : 0, s2 = g.hi != null ? lin((g.hi - s.hi) / D.X, 0.015, 0.3) : 0;
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 12.3 Moral hazard: three pay schemes (Fig 12.4, Table 12.1) ----------
   * p = (k, m, U, rv): profit = k e, effort cost m e^2, outside option U, risk price r sigma^2 (with luck).
   * Linear pay w = w0 + beta profit. The agent picks e = k beta / (2m) (the salary drops out); the
   * participation constraint fixes w0 = U - k^2 beta^2 / (4m) without luck (U - k^2 beta^2/(4m) + rv beta^2 / 2 with it).
   * P1 = k^2 / (2m) is the profit at beta = 1 (first-best effort). Money in $ millions. */
  var agent = {
    defaults: function () { return { k: 20, m: 2, U: 20, rv: 100 }; },
    gen: function (rng) {
      var km = pick(rng, [[10, 1], [20, 2], [20, 1], [30, 3], [40, 8], [40, 4]]);
      return { k: km[0], m: km[1], U: pick(rng, [10, 20, 30, 40]), rv: pick(rng, [50, 100, 200]) };
    },
    valid: function (p) { var P1 = agent.P1(p); return P1 >= 50 && P1 <= 200 && p.U <= 0.6 * P1 && agent.domain(p).Y / agent.domain(p).ys <= 8; },
    random: function (rng, prev) { return draw(agent.gen, agent.valid, prev, rng); },
    P1: function (p) { return p.k * p.k / (2 * p.m); },
    // everything about the contract with share beta (luck: include the risk premium)
    at: function (p, beta, luck) {
      var e = p.k * beta / (2 * p.m), profit = p.k * e, cost = p.m * e * e, rp = luck ? 0.5 * p.rv * beta * beta : 0;
      var w0 = p.U + cost + rp - beta * profit, pay = w0 + beta * profit;
      return { beta: beta, e: e, profit: profit, cost: cost, rp: rp, w0: w0, pay: pay, keep: profit - pay };
    },
    solve: function (p) {
      var P1 = agent.P1(p), S = [0, 0.5, 1].map(function (b) { return agent.at(p, b, false); });
      return { P1: P1, eFB: p.k / (2 * p.m), S: S, best: 1, keepBest: S[2].keep, fee: -S[2].w0,
        betaLuck: P1 / (P1 + p.rv), keepLuck: agent.at(p, P1 / (P1 + p.rv), true).keep };
    },
    // y is pay - Y0 (pay can be negative under the franchise); x is profit
    domain: function (p) {
      var P1 = agent.P1(p), lo = Math.min(0, p.U - P1 / 2), hi = p.U + P1 / 2, xs = niceAxis(P1 * 1.15, [10, 20, 25, 50]);
      var steps = [10, 20, 25, 50];
      for (var i = 0; i < steps.length; i++) {
        var s = steps[i], Y0 = Math.floor((lo - 0.06 * (hi - lo)) / s) * s, top = Math.ceil((hi + 0.08 * (hi - lo)) / s) * s;
        if ((top - Y0) / s <= 8 || i === steps.length - 1) return { X: xs.D, xs: xs.s, Y: top - Y0, ys: s, Y0: Y0 };
      }
    },
    start: function (D) { return { a: Math.round(0.08 * D.X), b: Math.round(0.08 * D.X) }; },
    score: function (p, g) {
      var s = agent.solve(p), D = agent.domain(p);
      var s1 = g.a != null ? lin((g.a - s.S[1].profit) / D.X, 0.02, 0.25) : 0, s2 = g.b != null ? lin((g.b - s.S[2].profit) / D.X, 0.02, 0.25) : 0;
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  var W12 = { lemons: lemons, spence: spence, agent: agent, util: { lin: lin, gcd: gcd, niceAxis: niceAxis, pick: pick, range: range, clamp: clamp } };
  if (typeof module !== 'undefined' && module.exports) module.exports = W12;
  else root.W12 = W12;
})(this);
