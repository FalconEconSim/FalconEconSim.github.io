/* Week 4 economics for "Predict, then see". Pure functions, no DOM. Loaded by the page and by
 * verify.js in node (module.exports), so every number the page shows is a number the script checked.
 * Demand is linear, Q = a - bP, unless noted; point elasticity e_d = -bP/Q (textbook eq. 4.1).
 *
 * Defaults are the textbook's Chapter 4 numbers (Dec 2026 chapter), on its benchmark demand Q = 100 - 10P
 * (points A $8 / 20 / -4, C $6 / 40 / -1.5, M $5 / 50 / -1, B $2 / 80 / -0.25):
 *   4.1  the $8 -> $6 cut (A and C, Section 4.1.4): arc e_d = -2.33 at the average point P 7, Q 30
 *   4.2  explore-first on Q = 100 - 10P, opening at A ($8, e_d = -4) (Fig 4.1); unit elastic at M ($5, 50)
 *   4.3  start at A, $8 (TR $160); revenue peaks at M, $5 (TR $250); Explore opens on the $8 -> $6 cut of
 *        Fig 4.3 (-$40 + $120, TR $160 -> $240)
 *   4.4  the chapter's empirical ranges (In Business, Section 4.3.2) at mid-range values; %dQ = e_d %dP,
 *        exact %dTR = (1 + %dP)(1 + %dQ) - 1, shortcut %dTR ~ %dP + %dQ (Section 4.4.1). Gasoline (short
 *        run) -0.3, +10%: %dQ = -3%, exact %dTR = +6.70% (shortcut +7%)
 *   4.6  Example 4.4: $4 -> $6, CS $180 -> $80, lost $100 = rectangle $80 + triangle $20 (revenue $240 both)
 *   4.7  surge pricing (site application of CYU 4.5 Q3, not a chapter example): Q = 40 - 2P rides, normal fare
 *        $5: TR $150, peak at $10 (TR $200), back to $150 at $15
 *   4.8  Example 4.5: Buyer 1 Q_1 = 10 - 2P, Buyer 2 Q_2 = 8 - P: kink at (Q, P) = (3, 5), Q_M = 18 - 3P below $5;
 *        Example 4.6: CS at $2 = 4.5 + 9 + 13.5 = $27 (= $9 + $18), not the one-triangle $36
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function range(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function isMult(v, step) { return Math.abs(v / step - Math.round(v / step)) < 1e-9; }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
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
    var steps = [1, 2, 5, 10, 20, 25, 50, 100];
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= 7) return { D: D, s: s }; }
    return { D: Math.ceil(vmax / 200) * 200, s: 200 };
  }
  // plot range for a demand line with quantity intercept a and choke price c
  function lineDom(a, c) { var x = niceAxis(a * 1.06), y = niceAxis(c * 1.1); return { X: x.D, Y: y.D, xs: x.s, ys: y.s }; }
  function Q(p, P) { return Math.max(0, p.a - p.b * P); }
  function el(p, P) { var q = Q(p, P); return q > 0 ? -p.b * P / q : -Infinity; }
  // linear demands with a whole-dollar choke price
  var LINES = [[100, 10], [100, 2], [60, 1], [80, 2], [120, 3], [150, 3], [200, 4], [60, 2], [80, 1], [120, 4], [40, 1], [90, 2], [120, 2], [100, 4], [160, 4]];

  /* ---------- 4.1 Point vs arc elasticity ---------- */
  var arc = {
    defaults: function () { return { a: 100, b: 10, P1: 6, P2: 8 }; },
    gen: function (rng) {
      var l = pick(rng, LINES), c = l[0] / l[1], j1 = 2 + Math.floor(rng() * 15), j2 = 2 + Math.floor(rng() * 15);
      return { a: l[0], b: l[1], P1: c * Math.min(j1, j2) / 20, P2: c * Math.max(j1, j2) / 20 };
    },
    valid: function (p) {
      var c = p.a / p.b, d = (p.P2 - p.P1) / c;
      return isMult(p.P1, 0.5) && isMult(p.P2, 0.5) && d >= 0.25 && d <= 0.6 && p.P1 >= 0.1 * c && p.P2 <= 0.9 * c && (p.P1 + p.P2) / 2 >= 0.32 * c;
    },
    random: function (rng, prev) { return draw(arc.gen, arc.valid, prev, rng); },
    solve: function (p) {
      var c = p.a / p.b, Q1 = Q(p, p.P1), Q2 = Q(p, p.P2), Pm = (p.P1 + p.P2) / 2, Qm = (Q1 + Q2) / 2;
      var arcE = ((Q2 - Q1) / Qm) / ((p.P2 - p.P1) / Pm);
      return { c: c, Q1: Q1, Q2: Q2, Pm: Pm, Qm: Qm, arc: arcE, e1: el(p, p.P1), e2: el(p, p.P2), em: el(p, Pm), start: Math.round(c * 0.1 * 10) / 10 };
    },
    domain: function (p) { return lineDom(p.a, p.a / p.b); },
    score: function (p, g) {
      var s = arc.solve(p); if (g.P == null) return { total: 0 };
      return { total: Math.round(100 * lin((g.P - s.Pm) / s.c, 0.012, 0.2)) };
    }
  };

  /* ---------- 4.2 Elasticity along the curve (heatmap) ---------- */
  var KS = [0.25, 0.5, 1.5, 2, 3, 4];
  var heat = {
    KS: KS,
    defaults: function () { return { a: 100, b: 10, k: 4 }; },
    gen: function (rng) { var l = pick(rng, LINES); return { a: l[0], b: l[1], k: pick(rng, KS) }; },
    valid: function (p) { return p.a / p.b >= 20; },
    random: function (rng, prev) { return draw(heat.gen, heat.valid, prev, rng); },
    // |e_d| = k  <=>  bP / (a - bP) = k  <=>  P = k/(1+k) x a/b
    priceFor: function (p, k) { return k / (1 + k) * p.a / p.b; },
    solve: function (p) {
      var c = p.a / p.b, Pu = c / 2, Pk = heat.priceFor(p, p.k);
      return { c: c, Pu: Pu, Qu: p.a / 2, Pk: Pk, Qk: Q(p, Pk), ek: el(p, Pk) };
    },
    domain: function (p) { return lineDom(p.a, p.a / p.b); },
    score: function (p, g) {
      var s = heat.solve(p);
      var s1 = g.u ? lin((g.u.y - s.Pu) / s.c, 0.012, 0.2) : 0, s2 = g.k ? lin((g.k.y - s.Pk) / s.c, 0.012, 0.2) : 0;
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 4.3 The revenue rectangle (has a film) ---------- */
  var revenue = {
    BS: [1, 1.25, 2, 2.5, 4, 5, 10],
    defaults: function () { return { a: 100, b: 10, P0: 8 }; },
    gen: function (rng) { var b = pick(rng, revenue.BS), c = 100 / b; return { a: 100, b: b, P0: c * (2 + Math.floor(rng() * 17)) / 20 }; },
    valid: function (p) { var c = p.a / p.b, j = p.P0 / c * 20; return isMult(p.P0, 0.5) && Math.abs(j - 10) >= 4 - 1e-9; },
    random: function (rng, prev) { return draw(revenue.gen, revenue.valid, prev, rng); },
    solve: function (p) {
      var c = p.a / p.b, Ps = c / 2, Qs = p.a / 2, Q0 = Q(p, p.P0);
      return { c: c, Ps: Ps, Qs: Qs, TRmax: Ps * Qs, Q0: Q0, TR0: p.P0 * Q0, e0: el(p, p.P0), dir: Ps > p.P0 ? 1 : -1 };
    },
    TR: function (p, P) { return P * Q(p, P); },
    domain: function (p) { return lineDom(p.a, p.a / p.b); },
    score: function (p, g) {
      var s = revenue.solve(p), moved = g.P - p.P0;
      var sd = Math.abs(moved) > 1e-9 && Math.sign(moved) === s.dir ? 1 : 0, sc = lin((g.P - s.Ps) / s.c, 0.012, 0.25);
      return { total: Math.round(100 * (0.3 * sd + 0.7 * sc)), parts: [sd, sc] };
    }
  };

  /* ---------- 4.4 Percentage changes in revenue (Section 4.4.1, In Business Section 4.3.2) ---------- */
  // The chapter's five goods, at the middle of its empirical |e_d| ranges. The figure takes the elasticity as given:
  // %dQ = e_d x %dP, then revenue EXACTLY as the product (1 + %dP)(1 + %dQ) - 1, against the shortcut
  // %dTR ~ %dP + %dQ. (Example 4.2 runs the same product backward, from revenue data to the elasticity.)
  var IND = [
    { key: 'gasoline', name: 'Gasoline (short run)', e: -0.3, lo: 0.2, hi: 0.4 },
    { key: 'cigarettes', name: 'Cigarettes (short run)', e: -0.4, lo: 0.3, hi: 0.5 },
    { key: 'electricity', name: 'Residential electricity', e: -0.6, lo: 0.5, hi: 0.7 },
    { key: 'restaurant', name: 'Restaurant meals', e: -0.85, lo: 0.7, hi: 1.0 },
    { key: 'airline', name: 'Leisure airline tickets', e: -1.65, lo: 1.3, hi: 2.0 }
  ];
  var pricing = {
    IND: IND,   // plot y = percent + H, so the frame runs from -H% to +H% (H = domain(p).Y / 2)
    ind: function (key) { for (var i = 0; i < IND.length; i++) if (IND[i].key === key) return IND[i]; return IND[0]; },
    defaults: function () { return { ind: 'gasoline', dp: 10 }; },
    gen: function (rng) { return { ind: pick(rng, IND).key, dp: pick(rng, [-30, -25, -20, -15, -10, -5, 5, 10, 15, 20, 25, 30]) }; },
    // a question round keeps the textbook's revenue rule visible: revenue moves against the price when |e_d| > 1, with it when < 1
    valid: function (p) { var s = pricing.solve(p); return Math.abs(s.dTR) >= 1.5 && Math.abs(s.dQ) <= 55 && Math.abs(s.dTR) <= 55 && Math.sign(s.dTR) === Math.sign(p.dp) * (s.elastic ? -1 : 1); },
    random: function (rng, prev) { return draw(pricing.gen, pricing.valid, prev, rng); },
    solve: function (p) {
      var e = pricing.ind(p.ind).e, dQ = e * p.dp;
      return { e: e, dQ: dQ, dTR: 100 * ((1 + p.dp / 100) * (1 + dQ / 100) - 1), approx: p.dp + dQ, elastic: Math.abs(e) > 1 };
    },
    // half-height H: at least 30, room for twice the price change and the answers with a margin
    domain: function (p) {
      var s = pricing.solve(p), need = Math.max(30, 2 * Math.abs(p.dp), 1.25 * Math.max(Math.abs(s.dQ), Math.abs(s.dTR)));
      var H = [30, 40, 60, 80].filter(function (h) { return h >= need - 1e-9; })[0] || 80;
      return { X: 5, Y: 2 * H, xs: 100, ys: H === 30 ? 10 : 20 };
    },
    score: function (p, g) {
      var s = pricing.solve(p);
      var sq = lin(g.q - s.dQ, 1, 12), st = lin(g.tr - s.dTR, 1, 12);
      return { total: Math.round(100 * (0.4 * sq + 0.6 * st)), parts: [sq, st] };
    }
  };

  /* ---------- 4.6 Consumer surplus lost (or gained) ---------- */
  var CSL = [[100, 10], [120, 2], [100, 2], [80, 1], [60, 1], [150, 3], [120, 4], [80, 2], [60, 2], [160, 4], [100, 4], [90, 2]];
  var surplus = {
    defaults: function () { return { a: 100, b: 10, P0: 4, P1: 6 }; },
    gen: function (rng) {
      var l = pick(rng, CSL), c = l[0] / l[1], lo = Math.ceil(0.1 * c), hi = Math.floor(0.8 * c);
      var x = lo + Math.floor(rng() * (hi - lo + 1)), y = lo + Math.floor(rng() * (hi - lo + 1)), rise = rng() < 0.7;
      return { a: l[0], b: l[1], P0: rise ? Math.min(x, y) : Math.max(x, y), P1: rise ? Math.max(x, y) : Math.min(x, y) };
    },
    valid: function (p) { var c = p.a / p.b, d = Math.abs(p.P1 - p.P0) / c; return d >= 0.15 && d <= 0.5; },
    random: function (rng, prev) { return draw(surplus.gen, surplus.valid, prev, rng); },
    CS: function (p, P) { return 0.5 * Q(p, P) * (p.a / p.b - P); },
    solve: function (p) {
      var c = p.a / p.b, Plo = Math.min(p.P0, p.P1), Phi = Math.max(p.P0, p.P1), Qhi = Q(p, Plo), Qlo = Q(p, Phi);
      var rect = (Phi - Plo) * Qlo, tri = 0.5 * (Phi - Plo) * (Qhi - Qlo);
      return { c: c, rise: p.P1 > p.P0, Plo: Plo, Phi: Phi, Qhi: Qhi, Qlo: Qlo, Q0: Q(p, p.P0), Q1: Q(p, p.P1),
        CS0: surplus.CS(p, p.P0), CS1: surplus.CS(p, p.P1), rect: rect, tri: tri, area: rect + tri, TR0: p.P0 * Q(p, p.P0), TR1: p.P1 * Q(p, p.P1) };
    },
    domain: function (p) { return lineDom(p.a, p.a / p.b); },
    // area between the guessed right edge (xb at Plo to xt at Phi) and the true one (the demand curve)
    symdiff: function (p, g) {
      var s = surplus.solve(p), h = s.Phi - s.Plo, d0 = g.xb - s.Qhi, d1 = g.xt - s.Qlo, A = Math.abs(d0), B = Math.abs(d1);
      if (A + B === 0) return 0;
      return (d0 >= 0) === (d1 >= 0) || d0 === 0 || d1 === 0 ? h * (A + B) / 2 : h * (d0 * d0 + d1 * d1) / (2 * (A + B));
    },
    score: function (p, g) {
      var s = surplus.solve(p), sd = surplus.symdiff(p, g);
      return { total: Math.round(100 * lin(sd / s.area, 0.03, 0.25)), off: sd / s.area };
    }
  };

  /* ---------- 4.7 Surge pricing ---------- */
  var SL = [[40, 2], [30, 1], [48, 2], [32, 2], [60, 3], [40, 1], [60, 2], [50, 2], [36, 2], [80, 4]];
  var surge = {
    defaults: function () { return { a: 40, b: 2, Pn: 5 }; },
    gen: function (rng) { var l = pick(rng, SL), c = l[0] / l[1]; return { a: l[0], b: l[1], Pn: pick(rng, range(Math.ceil(0.15 * c * 2) / 2, 0.4 * c, 0.5)) }; },
    valid: function (p) { var c = p.a / p.b; return p.Pn >= 0.15 * c && p.Pn <= 0.4 * c; },
    random: function (rng, prev) { return draw(surge.gen, surge.valid, prev, rng); },
    TR: function (p, P) { return P * Q(p, P); },
    CS: function (p, P) { return 0.5 * Q(p, P) * (p.a / p.b - P); },
    // TR(P) = P(a - bP) is a parabola symmetric about c/2, so TR(P) = TR(Pn) again at P = c - Pn
    solve: function (p) {
      var c = p.a / p.b, Pm = c / 2, Pb = c - p.Pn;
      return { c: c, Pm: Pm, Pb: Pb, Qn: Q(p, p.Pn), TRn: surge.TR(p, p.Pn), TRm: surge.TR(p, Pm), Qm: Q(p, Pm), Qb: Q(p, Pb), TRb: surge.TR(p, Pb),
        CSn: surge.CS(p, p.Pn), CSm: surge.CS(p, Pm), CSb: surge.CS(p, Pb) };
    },
    domain: function (p) { return lineDom(p.a, p.a / p.b); },
    score: function (p, g) {
      var s = surge.solve(p);
      var s1 = g.m != null ? lin((g.m - s.Pm) / s.c, 0.012, 0.2) : 0, s2 = g.bk != null ? lin((g.bk - s.Pb) / s.c, 0.012, 0.2) : 0;
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 4.8 Market demand: the horizontal sum (has a film) ---------- */
  var market = {
    defaults: function () { return { a1: 10, b1: 2, a2: 8, b2: 1 }; },
    gen: function (rng) {
      var b1 = pick(rng, [0.5, 1, 2, 3]), b2 = pick(rng, [0.5, 1, 2, 3]), c1 = pick(rng, range(10, 50, 2)), c2 = pick(rng, range(10, 50, 2));
      return { a1: b1 * c1, b1: b1, a2: b2 * c2, b2: b2 };
    },
    valid: function (p) {
      var s = market.solve(p);
      return Math.abs(Math.log(s.c1 / s.c2)) >= Math.log(1.4) && s.Qsum >= 30 && s.Qsum <= 120 && s.Qk >= 0.15 * s.Qsum && s.Qk <= 0.7 * s.Qsum &&
        p.a1 <= 90 && p.a2 <= 90 && isMult(s.Qk, 1);
    },
    random: function (rng, prev) { return draw(market.gen, market.valid, prev, rng); },
    q1: function (p, P) { return Math.max(0, p.a1 - p.b1 * P); },
    q2: function (p, P) { return Math.max(0, p.a2 - p.b2 * P); },
    Qm: function (p, P) { return market.q1(p, P) + market.q2(p, P); },
    // consumer surplus at price P under the kinked market curve, as the chapter's simple shapes (Example 4.6):
    // above the kink one triangle; below it the top triangle, the rectangle under the kink and the lower triangle
    cs: function (p, P) {
      var s = market.solve(p), Qm = market.Qm(p, P);
      if (P >= s.top) return { total: 0, parts: [] };
      if (P >= s.Pk) return { total: 0.5 * Qm * (s.top - P), parts: [0.5 * Qm * (s.top - P)] };
      var t = 0.5 * s.Qk * (s.top - s.Pk), r = s.Qk * (s.Pk - P), l = 0.5 * (Qm - s.Qk) * (s.Pk - P);
      return { total: t + r + l, parts: [t, r, l], wrong: 0.5 * Qm * (s.top - P) };
    },
    // individual consumer surpluses (method 1 of Example 4.6)
    csEach: function (p, P) { var c1 = p.a1 / p.b1, c2 = p.a2 / p.b2; return [0.5 * market.q1(p, P) * Math.max(0, c1 - P), 0.5 * market.q2(p, P) * Math.max(0, c2 - P)]; },
    // point elasticities at P: each buyer's and the market's (= the quantity-weighted average, Section 4.6)
    els: function (p, P) {
      var q1 = market.q1(p, P), q2 = market.q2(p, P), Qm = q1 + q2;
      var e1 = q1 > 0 ? -p.b1 * P / q1 : null, e2 = q2 > 0 ? -p.b2 * P / q2 : null, slope = (q1 > 0 ? p.b1 : 0) + (q2 > 0 ? p.b2 : 0);
      return { e1: e1, e2: e2, em: Qm > 0 ? -slope * P / Qm : null, w1: Qm > 0 ? q1 / Qm : 0, w2: Qm > 0 ? q2 / Qm : 0 };
    },
    solve: function (p) {
      var c1 = p.a1 / p.b1, c2 = p.a2 / p.b2, hi = c1 >= c2 ? 1 : 2, top = Math.max(c1, c2), Pk = Math.min(c1, c2);
      var ah = hi === 1 ? p.a1 : p.a2, bh = hi === 1 ? p.b1 : p.b2;
      return { c1: c1, c2: c2, hi: hi, top: top, Pk: Pk, Qk: ah - bh * Pk, Qsum: p.a1 + p.a2, ah: ah, bh: bh, bsum: p.b1 + p.b2 };
    },
    domain: function (p) { var s = market.solve(p), x = niceAxis(s.Qsum * 1.08), y = niceAxis(s.top * 1.12); return { X: x.D, Y: y.D, xs: x.s, ys: y.s }; },
    start: function (D) { return { top: Math.round(D.Y * 0.45 * 2) / 2, kx: Math.round(D.X * 0.6 * 2) / 2, ky: Math.round(D.Y * 0.62 * 2) / 2, bot: Math.round(D.X * 0.35 * 2) / 2 }; },
    score: function (p, g) {
      var s = market.solve(p), D = market.domain(p);
      var st = lin((g.top - s.top) / D.Y, 0.015, 0.2), sk = lin(Math.hypot((g.kx - s.Qk) / D.X, (g.ky - s.Pk) / D.Y), 0.02, 0.2), sb = lin((g.bot - s.Qsum) / D.X, 0.015, 0.2);
      return { total: Math.round(100 * (0.25 * st + 0.4 * sk + 0.35 * sb)), parts: [st, sk, sb] };
    }
  };

  /* ---------- elasticity as shown in tags and readouts (4.1, 4.2) ---------- */
  // region of a point elasticity: |e| > 1 elastic, = 1 unit elastic, < 1 inelastic
  function zone(e) { e = Math.abs(e); return e > 1 + 1e-9 ? 'elastic' : e < 1 - 1e-9 ? 'inelastic' : 'unit elastic'; }
  // fixed decimals (2), but never a "-1.00" next to "elastic" / "inelastic": add decimals until the shown value is not 1
  function eText(e) {
    var dp = 2;
    while (dp < 5 && Math.abs(Math.abs(e) - 1) > 1e-9 && Math.abs(Math.abs(+e.toFixed(dp)) - 1) < 1e-12) dp++;
    var s = e.toFixed(dp); return /^-0\.0*$/.test(s) ? s.slice(1) : s;
  }

  var W4 = { arc: arc, heat: heat, revenue: revenue, pricing: pricing, surplus: surplus, surge: surge, market: market,
    util: { Q: Q, el: el, lin: lin, niceAxis: niceAxis, lineDom: lineDom, isMult: isMult, pick: pick, range: range, zone: zone, eText: eText } };
  if (typeof module !== 'undefined' && module.exports) module.exports = W4;
  else root.W4 = W4;
})(this);
