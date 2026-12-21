/* Week 7 economics for "Predict, then see". Pure functions, no DOM. Loaded by the page and by
 * verify.js in node (module.exports), so every number the page shows is a number the script checked.
 *
 * One firm runs through the whole week: the textbook's Chapter 7 benchmark firm (Ch 6, 6.6.2),
 *   STC(q) = F + a q - b q^2 + q^3        (textbook: a = 10, b = 4, F = TFC = 64)
 *   SMC = a - 2b q + 3q^2,  AVC = a - b q + q^2,  ATC = AVC + F/q
 *   min AVC = a - b^2/4 at q = b/2 (the shutdown point; $6 at q = 2 in the textbook)
 *   min ATC where SMC = ATC: 2q^3 - b q^2 = F (q = 4, $26 in the textbook)
 *   supply: q(P) = (b + sqrt(b^2 - 3a + 3P)) / 3 for P >= min AVC, else 0 (textbook: (4 + sqrt(3P - 14))/3)
 *   long run (Example 7.4): LAC = q^2 - 2 q0 q + P0 + q0^2, LMC = 3q^2 - 4 q0 q + P0 + q0^2, where (q0, P0)
 *   is the minimum of ATC; for the textbook firm LAC = q^2 - 8q + 42, LMC = 3q^2 - 16q + 42. LAC touches ATC
 *   at its minimum and lies below it everywhere else (ATC - LAC = F/q + const + (2 q0 - b) q, convex, zero
 *   with zero slope at q0).
 * Random rounds keep b = 4 (so the shutdown output is always q = 2) and vary a (shifts SMC and AVC up or down)
 * and TFC.
 *
 * Defaults match the textbook and week7-viz.html:
 *   7.1  P = $45: q* = 5, TR $225, STC $139, profit $86 (Example 7.1, Fig 7.1)
 *   7.2  P = $45: q* = 5, ATC(5) = $27.80, profit 5 x $17.20 = $86 (Fig 7.2a; AVC(5) = $15 is the classic mistake)
 *   7.3  shutdown $6 (q = 2), break-even $26 (q = 4) (7.3.2, 7.3.3, 7.4.1)
 *   7.5  supply starts at (2, $6); at P = $13 the firm supplies 3 (Example 7.3, Fig 7.3)
 *   7.7  honey market: 100 farms, 50 consumers, Q = 504 - 4P shifts to 680 - 4P: $26 to $45, firm 4 to 5,
 *        market 400 to 500, consumer 8 to 10, profit $86 (7.7.1, Fig 7.5)
 *   7.8  n = 100 farms: market supply starts at Q = 200 at $6; at $45, Q = 500; PS $150 per farm, $15,000 (Fig 7.4)
 *   7.9  100 farms, D: Q = 504 - 4P rises to D': Q = 680 - 4P. Short run $45, profit $86 per farm; long run
 *        back at $26 (min LAC) with 144 farms selling 576 (Example 7.4, Fig 7.6)
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function range(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
  function lin(e, full, zero) { e = Math.abs(e); return e <= full ? 1 : clamp01(1 - (e - full) / (zero - full)); }
  function sgn(v, eps) { return v > (eps || 1e-9) ? 1 : v < -(eps || 1e-9) ? -1 : 0; }
  function draw(gen, valid, prev, rng) {
    for (var i = 0; i < 20000; i++) {
      var p = gen(rng);
      if (valid(p) && (!prev || !same(p, prev))) return p;
    }
    throw new Error('no valid draw');
  }
  // an axis that reaches past vmax with at most 7 ticks on a 1-2-5 step
  function niceAxis(vmax) {
    var steps = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= 7) return { D: D, s: s }; }
    return { D: Math.ceil(vmax / 2000) * 2000, s: 2000 };
  }
  // root of a monotone function on [a, b] by bisection
  function bisect(fn, a, b) {
    var fa = fn(a);
    for (var k = 0; k < 200; k++) { var m = (a + b) / 2, fm = fn(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; }
    return (a + b) / 2;
  }

  /* ---------- the firm ---------- */
  var B0 = 4;
  function bb(p) { return p.b == null ? B0 : p.b; }
  var beCache = {};
  var firm = {
    tvc: function (p, q) { return p.a * q - bb(p) * q * q + q * q * q; },
    tc: function (p, q) { return firm.tvc(p, q) + p.F; },
    smc: function (p, q) { return p.a - 2 * bb(p) * q + 3 * q * q; },
    avc: function (p, q) { return p.a - bb(p) * q + q * q; },
    atc: function (p, q) { return q > 0 ? firm.avc(p, q) + p.F / q : Infinity; },
    psd: function (p) { return p.a - bb(p) * bb(p) / 4; },     // shutdown price = min AVC
    qsd: function (p) { return bb(p) / 2; },                   // ... reached at q = b/2
    // quantity supplied: P = SMC on the rising branch at or above min AVC, zero below
    supply: function (p, P) {
      var b = bb(p);
      return P >= firm.psd(p) - 1e-12 ? (b + Math.sqrt(Math.max(0, b * b - 3 * p.a + 3 * P))) / 3 : 0;
    },
    // break-even point: min ATC, where SMC = ATC  <=>  2q^3 - b q^2 = F
    be: function (p) {
      var key = p.a + '|' + bb(p) + '|' + p.F;
      if (!beCache[key]) {
        var b = bb(p), q = p.F > 0 ? bisect(function (u) { return 2 * u * u * u - b * u * u - p.F; }, b / 2, 60) : b / 2;
        beCache[key] = { q: q, P: firm.atc(p, q) };
      }
      var r = beCache[key];
      return { q: r.q, P: r.P };
    },
    profit: function (p, P, q) { return P * q - firm.tc(p, q); },
    // producer surplus at price P: TR - TVC = profit + TFC (7.6.1)
    ps: function (p, P) { var q = firm.supply(p, P); return P * q - firm.tvc(p, q); },
    // long-run average and marginal cost: the envelope that touches ATC at its minimum (Example 7.4)
    lac: function (p, q) { var e = firm.be(p); return q * q - 2 * e.q * q + e.P + e.q * e.q; },
    lmc: function (p, q) { var e = firm.be(p); return 3 * q * q - 4 * e.q * q + e.P + e.q * e.q; }
  };
  // the old names, for anything that still calls them
  firm.sac = firm.atc; firm.savc = firm.avc;

  /* ---------- 7.1 Profit landscape: TR vs TC ---------- */
  var landscape = {
    defaults: function () { return { a: 10, b: 4, F: 64, P: 45 }; },
    gen: function (rng) {
      var a = pick(rng, [8, 10, 12]), psd = a - 4;
      return { a: a, b: 4, F: pick(rng, [32, 48, 64, 80, 96]), P: psd + 5 * (1 + Math.floor(rng() * 8)) };
    },
    valid: function (p) { var s = landscape.solve(p); return s.q <= 5.4 && Math.abs(s.pi) >= 5; },
    random: function (rng, prev) { return draw(landscape.gen, landscape.valid, prev, rng); },
    // explore range for the price stepper
    pRange: function (p) { return { lo: Math.max(1, p.P - 20), hi: p.P + 10 }; },
    solve: function (p) {
      var psd = firm.psd(p), shut = p.P < psd - 1e-12, q = shut ? 0 : firm.supply(p, p.P), be = firm.be(p);
      return { q: q, shut: shut, psd: psd, be: be, TR: p.P * q, TC: firm.tc(p, q), pi: firm.profit(p, p.P, q), mc: firm.smc(p, q) };
    },
    domain: function (p) {
      var r = landscape.pRange(p), qm = firm.supply(p, r.hi), x = niceAxis(qm * 1.36);
      var y = niceAxis(1.12 * Math.max(r.hi * qm, firm.tc(p, qm) + 50));
      return { X: x.D, Y: y.D, xs: x.s, ys: y.s };
    },
    start: function (D) { return Math.round(D.X * 0.14 * 20) / 20; },
    score: function (p, g) {
      var s = landscape.solve(p), D = landscape.domain(p);
      return { total: Math.round(100 * lin((g.q - s.q) / D.X, 0.012, 0.2)) };
    }
  };

  /* ---------- 7.2 Profit rectangle ---------- */
  var rect = {
    defaults: function () { return { a: 10, b: 4, F: 64, P: 45 }; },
    gen: function (rng) {
      var a = pick(rng, [8, 10, 12]);
      return { a: a, b: 4, F: pick(rng, [32, 48, 64, 80]), P: a - 4 + 3 * (1 + Math.floor(rng() * 14)) };
    },
    valid: function (p) {
      var s = rect.solve(p);
      return Math.abs(p.P - s.be.P) >= 2.25 && s.q <= 6.2 && s.atc <= 55 && p.P <= 55;
    },
    random: function (rng, prev) { return draw(rect.gen, rect.valid, prev, rng); },
    solve: function (p) {
      var psd = firm.psd(p), shut = p.P < psd - 1e-12, q = shut ? 0 : firm.supply(p, p.P), be = firm.be(p);
      var atc = q > 0 ? firm.atc(p, q) : Infinity, avc = q > 0 ? firm.avc(p, q) : p.a;
      return { q: q, shut: shut, psd: psd, be: be, atc: atc, avc: avc, smc: firm.smc(p, q),
        pi: shut ? -p.F : q * (p.P - atc), margin: p.P - atc, TR: p.P * q, TC: firm.tc(p, q) };
    },
    // room above the price for the curves and the explore handle; 60 on the textbook round
    domain: function (p) { var s = rect.solve(p); return { X: 7, Y: Math.max(50, 10 * Math.ceil((Math.max(p.P, s.atc) + 13) / 10)), xs: 1, ys: 10 }; },
    start: { x: 1.5, y: 7.5 },
    score: function (p, g) {
      var s = rect.solve(p), D = rect.domain(p);
      var sq = lin((g.x - s.q) / D.X, 0.012, 0.12), sy = lin((g.y - s.atc) / 70, 0.01, 0.06);
      return { total: Math.round(100 * (0.5 * sq + 0.5 * sy)), parts: [sq, sy] };
    }
  };

  /* ---------- 7.3 Shutdown and break-even prices ---------- */
  var zones = {
    defaults: function () { return { a: 10, b: 4, F: 64 }; },
    gen: function (rng) { return { a: pick(rng, [8, 10, 12, 14]), b: 4, F: pick(rng, [32, 48, 64, 80, 96]) }; },
    valid: function (p) { var s = zones.solve(p); return s.be.P - s.psd >= 3; },
    random: function (rng, prev) { return draw(zones.gen, zones.valid, prev, rng); },
    solve: function (p) { return { psd: firm.psd(p), qsd: firm.qsd(p), be: firm.be(p) }; },
    domain: function (p) { var s = zones.solve(p); return { X: 7, Y: Math.max(50, 10 * Math.ceil((s.be.P + 17.5) / 10)), xs: 1, ys: 10 }; },
    start: function (D) { return { sd: Math.round(D.Y * 0.55), be: Math.round(D.Y * 0.82) }; },
    // the zone a price falls in
    zone: function (p, P) {
      var s = zones.solve(p);
      if (P < s.psd - 1e-9) return 'shut';
      if (P < s.be.P - 1e-9) return 'loss';
      if (P < s.be.P + 1e-9) return 'even';
      return 'profit';
    },
    score: function (p, g) {
      var s = zones.solve(p);
      var a = lin((g.sd - s.psd) / 70, 0.008, 0.08), b = lin((g.be - s.be.P) / 70, 0.008, 0.08);
      return { total: Math.round(100 * (a + b) / 2), parts: [a, b] };
    }
  };

  /* ---------- 7.5 The firm's supply curve (has a film) ---------- */
  var supply = {
    defaults: function () { return { a: 10, b: 4, F: 64, Pt: 13 }; },
    gen: function (rng) {
      var a = pick(rng, [8, 10, 12, 14]), psd = a - 4, below = rng() < 0.25;
      var Pt = below ? pick(rng, range(Math.max(1, psd - 12.5), psd - 2.5, 2.5)) : pick(rng, range(psd + 5, Math.min(48, psd + 40), 2.5));
      return { a: a, b: 4, F: pick(rng, [32, 48, 64, 80]), Pt: Pt };
    },
    valid: function (p) { var s = supply.solve(p); return p.Pt >= 1 && p.Pt <= 48 && Math.abs(p.Pt - s.psd) >= 2.5 && s.qt <= 6.5; },
    random: function (rng, prev) { return draw(supply.gen, supply.valid, prev, rng); },
    solve: function (p) { return { psd: firm.psd(p), qsd: firm.qsd(p), qt: firm.supply(p, p.Pt), be: firm.be(p), below: p.Pt < firm.psd(p) }; },
    domain: function () { return { X: 7, Y: 50, xs: 1, ys: 10 }; },
    start: { sx: 1, sy: 40, qt: 6 },
    score: function (p, g) {
      var s = supply.solve(p), D = supply.domain(p);
      var a = Math.hypot((g.sx - s.qsd) / D.X, (g.sy - s.psd) / D.Y), s1 = lin(a, 0.015, 0.09), s2 = lin((g.qt - s.qt) / D.X, 0.012, 0.15);
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 7.7 Three panels: firm, market, consumer ---------- */
  // The textbook's honey market (7.7.1): 100 identical farms with the benchmark costs and 50 identical consumers.
  // The market starts in long-run equilibrium at min ATC ($26, each farm 4 units, market 400, each consumer 8);
  // market demand D: Q = A - 4P passes through that point (A = 504). A demand shock shifts D sideways by m x 400
  // units at every price (m = 0.44 is the textbook's shift to 680 - 4P; each consumer's d moves by 1/50 of
  // that); a cost shock moves every farm's SMC and AVC up or down by $m (a -> 10 +- m).
  var SC = {
    sub: { name: 'The price of a substitute rises', dem: true, up: true },
    comp: { name: 'The price of a complement rises', dem: true, up: false },
    income: { name: 'Consumer income rises (a normal good)', dem: true, up: true },
    income_fall: { name: 'Consumer income falls (a normal good)', dem: true, up: false },
    input: { name: 'An input price rises', dem: false, up: true },
    tech: { name: 'Technology improves', dem: false, up: false }
  };
  var SCK = ['sub', 'comp', 'income', 'income_fall', 'input', 'tech'];
  var chain = {
    SC: SC, SCK: SCK, n: 100, N: 50, B: 4, a0: 10, b: 4, F: 64,
    // panel ranges (local units): firm q 0..7, market Q 0..700, consumer x 0..14, price 0..60 everywhere
    R: { q: 7, Q: 700, x: 14, P: 60 },
    pf: function (a) { return { a: a, b: chain.b, F: chain.F }; },
    base: function () {
      var be = firm.be(chain.pf(chain.a0)), Q0 = chain.n * be.q;
      return { p0: chain.pf(chain.a0), P0: be.P, q0: be.q, Q0: Q0, A: Q0 + chain.B * be.P };
    },
    mag: function (sc) { return SC[sc].dem ? [0.3, 0.37, 0.44] : [3, 4, 5]; },
    defaults: function () { return { sc: 'sub', m: 0.44 }; },
    gen: function (rng) { var sc = pick(rng, SCK); return { sc: sc, m: pick(rng, chain.mag(sc)) }; },
    valid: function () { return true; },
    random: function (rng, prev) {
      // a different scenario from the last one, so "Try a new one" always changes the story
      for (var i = 0; i < 1000; i++) { var p = chain.gen(rng); if (!prev || p.sc !== prev.sc) return p; }
      throw new Error('no valid draw');
    },
    // demand at price P after a sideways shift of sh x Q0 units: market and one consumer
    D: function (sh, P) { var b = chain.base(); return Math.max(0, b.A + sh * b.Q0 - chain.B * P); },
    d: function (sh, P) { return chain.D(sh, P) / chain.N; },
    // inverse demand of one consumer: the price at which she buys x
    dInv: function (sh, x) { var b = chain.base(); return (b.A + sh * b.Q0 - chain.N * x) / chain.B; },
    S: function (a, P) { return chain.n * firm.supply(chain.pf(a), P); },
    // market-clearing price (the shocks used here never push demand into supply's jump at min AVC)
    eqP: function (sh, a) {
      var b = chain.base(), lo = firm.psd(chain.pf(a)), hi = (b.A + Math.max(0, sh) * b.Q0) / chain.B;
      return bisect(function (P) { return chain.S(a, P) - chain.D(sh, P); }, lo, hi);
    },
    solve: function (p) {
      var sc = SC[p.sc], b = chain.base(), sh = sc.dem ? (sc.up ? p.m : -p.m) : 0, a1 = sc.dem ? chain.a0 : (sc.up ? chain.a0 + p.m : chain.a0 - p.m);
      var P1 = chain.eqP(sh, a1), p1 = chain.pf(a1), q1 = firm.supply(p1, P1), atc1 = firm.atc(p1, q1);
      var x0 = chain.d(0, b.P0), x1 = chain.d(sh, P1);
      return {
        dem: sc.dem, up: sc.up, sh: sh, a1: a1, P0: b.P0, P1: P1, q0: b.q0, q1: q1, Q0: b.Q0, Q1: chain.n * q1, x0: x0, x1: x1,
        atc1: atc1, pi1: q1 * (P1 - atc1), be1: firm.be(p1),
        // the three directions a student predicts: cause shift (+1 = d right / SMC up), price, taker's quantity
        dirs: [sc.dem ? (sh > 0 ? 1 : -1) : (a1 > chain.a0 ? 1 : -1), sgn(P1 - b.P0), sc.dem ? sgn(q1 - b.q0) : sgn(x1 - x0)],
        // the shift of the cause curve in its own panel's units: d moves sideways by sh Q0 / N, SMC up by a1 - a0
        shift: sc.dem ? sh * b.Q0 / chain.N : a1 - chain.a0
      };
    },
    domain: function () { return { X: 100, Y: 100, xs: 1000, ys: 1000 }; },
    // one right direction per step, a third of the score each
    score: function (p, g) {
      var s = chain.solve(p), got = [sgn(g.cause, 1e-6), sgn(g.dp, 1e-6), sgn(g.dq, 1e-6)];
      var parts = got.map(function (v, i) { return v === s.dirs[i] ? 1 : 0; });
      return { total: Math.round(100 * (parts[0] + parts[1] + parts[2]) / 3), parts: parts };
    }
  };

  /* ---------- 7.8 Market supply: the horizontal sum (textbook 7.6, Fig 7.4) ---------- */
  var market = {
    a: 10, b: 4, F: 64,
    pf: function () { return { a: market.a, b: market.b, F: market.F }; },
    NS: [2, 3, 5, 10, 20, 25, 40, 50, 80, 100, 120, 150, 200],
    defaults: function () { return { n: 100, Pt: 45 }; },
    gen: function (rng) { return { n: pick(rng, market.NS), Pt: pick(rng, [8, 13, 20, 26, 30, 35, 40, 45]) }; },
    valid: function () { return true; },
    random: function (rng, prev) { return draw(market.gen, market.valid, prev, rng); },
    q: function (P) { return firm.supply(market.pf(), P); },
    solve: function (p) {
      var pf = market.pf(), qt = market.q(p.Pt), qsd = firm.qsd(pf), psOne = firm.ps(pf, p.Pt);
      return { psd: firm.psd(pf), qsd: qsd, Qsd: qsd * p.n, qt: qt, Qt: p.n * qt, psOne: psOne, ps: p.n * psOne, piOne: firm.profit(pf, p.Pt, qt) };
    },
    domain: function (p) { var x = niceAxis(1.18 * p.n * market.q(50)); return { X: x.D, Y: 50, xs: x.s, ys: 10 }; },
    nMax: function (p) { var D = market.domain(p); return Math.max(p.n, Math.floor(D.X / market.q(48))); },
    start: function (D) { return { sx: Math.round(D.X * 0.85 * 2) / 2, sy: 40, qt: Math.round(D.X * 0.12 * 2) / 2 }; },
    score: function (p, g) {
      var s = market.solve(p), D = market.domain(p);
      var a = Math.hypot((g.sx - s.Qsd) / D.X, (g.sy - s.psd) / D.Y), s1 = lin(a, 0.015, 0.15), s2 = lin((g.qt - s.Qt) / D.X, 0.012, 0.15);
      return { total: Math.round(100 * (s1 + s2) / 2), parts: [s1, s2] };
    }
  };

  /* ---------- 7.9 Long-run entry and exit (has a film; textbook 7.8, Fig 7.6, Example 7.4) ---------- */
  var longrun = {
    defaults: function () { return { a: 10, b: 4, F: 64, n0: 100, A0: 504, A1: 680, B: 4 }; },
    gen: function (rng) {
      var p = { a: pick(rng, [8, 10, 12]), b: 4, F: pick(rng, [48, 64, 80]) }, be = firm.be(p);
      var n0 = pick(rng, [80, 100, 120, 150]), Q0 = n0 * be.q, e = pick(rng, [0.8, 1, 1.2, 1.5]), r = pick(rng, [0.3, 0.44, 0.5, 0.6, -0.2, -0.25, -0.3]);
      var B = Math.round(Q0 * e / 100 * 10) / 10, A0 = Math.round((Q0 + B * be.P) * 10) / 10;
      return { a: p.a, b: 4, F: p.F, n0: n0, A0: A0, A1: Math.round((A0 + r * Q0) * 10) / 10, B: B };
    },
    valid: function (p) {
      var s = longrun.solve(p);
      return s.P1 >= s.psd + 1.5 && s.P1 <= 65 && Math.abs(s.P1 - s.Pstar) >= 2.5 && s.nLR >= 30 && Math.abs(s.nLR - p.n0) >= 0.25 * p.n0 && s.QLR > 0;
    },
    random: function (rng, prev) { return draw(longrun.gen, longrun.valid, prev, rng); },
    // short-run price with n firms facing demand Q = A - BP (supply n q(P) only above the shutdown price)
    srP: function (p, n, A) {
      var psd = firm.psd(p);
      if (A - p.B * psd <= n * firm.qsd(p)) return psd;   // demand meets supply in its jump at the shutdown price
      return bisect(function (P) { return n * firm.supply(p, P) - (A - p.B * P); }, psd, A / p.B);
    },
    at: function (p, n, A) {
      var P = longrun.srP(p, n, A), q = firm.supply(p, P), atc = firm.atc(p, q);
      return { n: n, P: P, q: q, Q: A - p.B * P, atc: atc, pi: q * (P - atc) };
    },
    solve: function (p) {
      var be = firm.be(p), sr = longrun.at(p, p.n0, p.A1), QLR = p.A1 - p.B * be.P;
      return {
        psd: firm.psd(p), Pstar: be.P, qstar: be.q, Q0: p.A0 - p.B * be.P, rise: p.A1 > p.A0,
        P1: sr.P, q1: sr.q, Q1: sr.Q, atc1: sr.atc, pi1: sr.pi, QLR: QLR, nLR: QLR / be.q
      };
    },
    // Ph: the price at which the S' handle sits (near the top of the market panel)
    domain: function (p) {
      var s = longrun.solve(p), Y = 10 * Math.ceil((Math.max(s.P1, s.Pstar) + 7) / 10), Ph = Math.round(0.9 * Y * 10) / 10;
      var x = niceAxis(1.18 * Math.max(s.QLR, s.Q0, s.Q1, 1.04 * Math.max(s.nLR, p.n0) * firm.supply(p, Ph)));
      return { X: 100, Y: 100, xs: 1000, ys: 1000, QX: x.D, Qs: x.s, PY: Y, Ps: Y <= 40 ? 5 : 10, qX: 7, Ph: Ph };
    },
    score: function (p, g) {
      var s = longrun.solve(p), D = longrun.domain(p);
      var a = lin((g.P - s.Pstar) / D.PY, 0.01, 0.1), b = g.n > 0 ? lin(Math.log(g.n / s.nLR), 0.03, 0.35) : 0;
      return { total: Math.round(100 * (a + b) / 2), parts: [a, b] };
    }
  };

  var W7 = { firm: firm, landscape: landscape, rect: rect, zones: zones, supply: supply, chain: chain, market: market, longrun: longrun,
    util: { lin: lin, niceAxis: niceAxis, bisect: bisect, pick: pick, range: range, sgn: sgn, clamp: clamp } };
  if (typeof module !== 'undefined' && module.exports) module.exports = W7;
  else root.W7 = W7;
})(this);
