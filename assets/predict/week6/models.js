/* Week 6 economics for "Predict, then see". Pure functions, no DOM. Loaded by the page and by
 * verify.js in node (module.exports), so every number the page shows is a number the script checked.
 * Notation follows the textbook's Chapter 6, "Production Costs": wage w, rental rate r, isocost level C,
 * TC = wL + rK, STC / ATC / AVC / AFC / SMC in the short run, LTC / LAC / LMC in the long run.
 * Production is Maria's meal-prep kitchen from Chapter 5, q = sqrt(KL) (L cooks, K oven-hours, q in
 * hundreds of meals), so cost minimization (MP_L/MP_K = K/L = w/r) gives L* = q sqrt(r/w),
 * K* = q sqrt(w/r), TC = 2q sqrt(wr). Maria's prices are w = 4, r = 1 (hundreds of dollars).
 *
 * Defaults (the first round of every figure is the chapter's example):
 *   6.1  w = 4, r = 1, q = 4: A = (2, 8), C = 16 ($1,600); B = (4, 4) costs 20 (Example 6.2, 6.3, Fig 6.2b).
 *   6.2  same prices; q = 4, 8, 12 on the expansion path K = 4L: (2, 8), (4, 16), (6, 24) at 16, 32, 48,
 *        so TC(q) = 4q (Fig 6.3). Explore also offers Chapter 5's q = 2K + L and q = min(K, 2L).
 *   6.5  the benchmark STC = TFC + 10q - 4q^2 + q^3 with TFC = 64 (Fig 6.4): min AVC $6 at q = 2,
 *        min ATC $26 at q = 4. The question raises TFC to 150: min ATC $45 at q = 5 (SMC and AVC stay).
 *   6.6  the bakery chain of Fig 6.6: LAC = 0.25q^2 - 4q + 25 (min $9 at q* = 8), plants that touch
 *        LAC at q = 3, 4, 8, 12, each with ATC_s(q) = LAC(s) + (0.5s - 4)(q - s) + 1.25(q - s)^2,
 *        which is LAC(q) + (q - s)^2 (Table 6.1: plant 3 $14 at q = 4; plant 4 min $12.20 at 4.8).
 *        Maria's flat case (Fig 6.5) is a second set: ATC = Kbar/q + 4q/Kbar, LAC flat at $4.
 *   6.8  Maria, q = 4, r = 1, wage 4 -> 9 (Check your understanding 6.4, In Business 6.2):
 *        (2, 8) at 16 -> (4/3, 12) at 24, K/L 4 -> 9.
 *   6.10 LAC presets from the chapter: Example 6.9 (default, q* = 8, $9), Practice Q17
 *        (q^2 - 6q + 13: q* = 3, $4) and Check your understanding 6.8 (2q^2 - 24q + 100: q* = 6, $28).
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function range(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function isMult(v, step) { return Math.abs(v / step - Math.round(v / step)) < 1e-9; }
  function isSq(n) { var r = Math.round(Math.sqrt(n)); return r * r === n; }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
  function lin(e, full, zero) { e = Math.abs(e); return e <= full ? 1 : clamp01(1 - (e - full) / (zero - full)); }
  function draw(gen, valid, prev, rng) {
    for (var i = 0; i < 20000; i++) {
      var p = gen(rng);
      if (valid(p) && (!prev || !same(p, prev))) return p;
    }
    throw new Error('no valid draw');
  }
  // an axis that reaches past vmax with at most `max` ticks on a 1-2-5 step
  function niceAxis(vmax, max) {
    var steps = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200]; max = max || 7;
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= max + 1e-9) return { D: D, s: s }; }
    return { D: Math.ceil(vmax / 500) * 500, s: 500 };
  }
  // the first frame size from a list that reaches `need`, with its tick step
  var FRAMES = [6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 48];
  function frame(need) { var D = FRAMES.filter(function (v) { return v >= need - 1e-9; })[0] || 48; return { D: D, s: D <= 8 ? 1 : D <= 16 ? 2 : D <= 32 ? 4 : 8 }; }
  // Cobb-Douglas q = sqrt(KL): the cheapest bundle for output q at wage w and rental rate r
  function cdOpt(w, r, q) { var L = q * Math.sqrt(r / w), K = q * Math.sqrt(w / r); return { L: L, K: K, TC: w * L + r * K }; }
  function r2(v) { return Math.round(v * 100) / 100; }
  // explore steppers keep the cheapest bundle inside the frame (L <= 0.92 X and K <= 0.92 Y)
  function wRange(r, q, X, Y) { return [Math.max(1, Math.ceil(r * Math.pow(q / (0.92 * X), 2) - 1e-9)), Math.min(16, Math.floor(r * Math.pow(0.92 * Y / q, 2) + 1e-9))]; }
  function rRange(w, q, X, Y) { return [Math.max(1, Math.ceil(w * Math.pow(q / (0.92 * Y), 2) - 1e-9)), Math.min(12, Math.floor(w * Math.pow(0.92 * X / q, 2) + 1e-9))]; }

  /* ---------- 6.1 Cost minimization (Maria, Fig 6.2b) ---------- */
  var costmin = {
    defaults: function () { return { w: 4, r: 1, q: 4 }; },
    gen: function (rng) { return { w: 1 + Math.floor(rng() * 12), r: 1 + Math.floor(rng() * 12), q: pick(rng, [2, 3, 4, 5, 6]) }; },
    valid: function (p) {
      if (p.w === p.r || !isSq(p.w * p.r)) return false;
      var o = cdOpt(p.w, p.r, p.q), D = costmin.domain(p);
      return isMult(o.L, 0.25) && isMult(o.K, 0.25) && Math.min(o.L, o.K) >= 1 && D.X <= 24 && D.Y <= 40;
    },
    random: function (rng, prev) { return draw(costmin.gen, costmin.valid, prev, rng); },
    K: function (p, L) { return p.q * p.q / L; },   // the isoquant K = q^2 / L
    // where the guess starts: on the isoquant, 2.6 times off the answer, on the far side
    start0: function (p) { var o = cdOpt(p.w, p.r, p.q); return o.L >= o.K ? o.L / 2.6 : o.L * 2.6; },
    start: function (p) {
      var D = costmin.domain(p), lo = p.q * p.q / (0.92 * D.Y), hi = 0.92 * D.X;
      return Math.round(clamp(costmin.start0(p), lo, hi) * 10) / 10;
    },
    // B: the bundle Example 6.3 checks, (q, q) on the isoquant (the K = L ray)
    solve: function (p) { var o = cdOpt(p.w, p.r, p.q); return { L: o.L, K: o.K, TC: o.TC, ratio: p.w / p.r, start: costmin.start(p), B: p.q, TCB: (p.w + p.r) * p.q }; },
    // the frame shows the answer, the starting point and both ends of the cheapest isocost line
    domain: function (p) {
      var o = cdOpt(p.w, p.r, p.q), L0 = costmin.start0(p), K0 = p.q * p.q / L0;
      var x = frame(1.25 * Math.max(o.L, L0, o.TC / p.w, p.q)), y = frame(1.25 * Math.max(o.K, K0, o.TC / p.r, p.q));
      return { X: x.D, Y: y.D, xs: x.s, ys: y.s };
    },
    wRange: function (p, X, Y) { return wRange(p.r, p.q, X, Y); },
    rRange: function (p, X, Y) { return rRange(p.w, p.q, X, Y); },
    cost: function (p, L) { return p.w * L + p.r * costmin.K(p, L); },
    score: function (p, g) {
      var o = cdOpt(p.w, p.r, p.q); if (!(g.L > 0)) return { total: 0 };
      return { total: Math.round(100 * lin(Math.log(g.L / o.L), 0.04, 0.7)), extra: costmin.cost(p, g.L) / o.TC - 1 };
    }
  };

  /* ---------- 6.2 From isoquants to the total cost curve (Fig 6.3) ---------- */
  // cd: Maria's q = sqrt(KL); subs: q = 2K + L; comp: q = min(K, 2L) (Chapter 5, Fig 5.3)
  var FORMS = ['cd', 'subs', 'comp'];
  var deriv = {
    FORMS: FORMS,
    defaults: function () { return { form: 'cd', w: 4, r: 1, q0: 4 }; },
    gen: function (rng) { return { form: pick(rng, ['cd', 'cd', 'subs', 'comp']), w: pick(rng, [1, 2, 3, 4, 6, 8, 9]), r: pick(rng, [1, 2, 3, 4, 6, 8, 9]), q0: pick(rng, [2, 3, 4]) }; },
    valid: function (p) {
      var b = deriv.bundle(p, p.q0), d = deriv.domain(p);
      if (p.form === 'subs' && 2 * p.w === p.r) return false;   // the knife edge stays in Explore
      if (p.form === 'cd' && (p.w === p.r || !isSq(p.w * p.r) || !isMult(b.L, 0.25) || !isMult(b.K, 0.25))) return false;
      return b.TC >= 4 && d.X <= 24 && d.Yt <= 40 && Math.max(b.L / d.X, b.K / d.Yt) <= 0.85;
    },
    random: function (rng, prev) { return draw(deriv.gen, deriv.valid, prev, rng); },
    // output from a bundle
    Q: function (p, L, K) { return p.form === 'cd' ? Math.sqrt(Math.max(0, K * L)) : p.form === 'subs' ? 2 * K + L : Math.min(K, 2 * L); },
    // the isoquant: K needed for output q with L (Infinity where L alone cannot reach q)
    Kof: function (p, q, L) { return p.form === 'cd' ? (L > 0 ? q * q / L : Infinity) : p.form === 'subs' ? Math.max(0, (q - L) / 2) : (2 * L >= q - 1e-12 ? q : Infinity); },
    // the cheapest bundle for output q; for substitutes at w = r/2 every bundle on the isoquant ties (A..B)
    bundle: function (p, q) {
      if (p.form === 'cd') { var o = cdOpt(p.w, p.r, q); return { L: o.L, K: o.K, TC: o.TC, A: [o.L, o.K], B: [o.L, o.K] }; }
      if (p.form === 'comp') return { L: q / 2, K: q, TC: (p.w / 2 + p.r) * q, A: [q / 2, q], B: [q / 2, q] };
      if (p.w < p.r / 2) return { L: q, K: 0, TC: p.w * q, A: [q, 0], B: [q, 0] };
      if (p.r / 2 < p.w) return { L: 0, K: q / 2, TC: p.r * q / 2, A: [0, q / 2], B: [0, q / 2] };
      return { L: q / 2, K: q / 4, TC: p.w * q, A: [q, 0], B: [0, q / 2], tie: true };
    },
    slope: function (p) { return p.form === 'cd' ? 2 * Math.sqrt(p.w * p.r) : p.form === 'subs' ? Math.min(p.w, p.r / 2) : p.w / 2 + p.r; },
    // the three isoquants drawn (Fig 6.3: q = 4, 8, 12) and the outputs the reveal builds the TC line from
    levels: function (p) { return [p.q0, 2 * p.q0, 3 * p.q0]; },
    QS: function (p) { return [0.5, 1, 1.5, 2, 2.5, 3].map(function (k) { return k * p.q0; }); },
    solve: function (p) {
      var b = deriv.bundle(p, p.q0);
      return { L: b.L, K: b.K, TC: b.TC, A: b.A, B: b.B, tie: !!b.tie, c: deriv.slope(p), TC3: deriv.bundle(p, 3 * p.q0).TC };
    },
    // X: L (top panel) and q (bottom panel) share one scale; Yt: K in the top panel; P: the TC axis of the bottom panel
    domain: function (p) {
      var b3 = deriv.bundle(p, 3 * p.q0), x = frame(1.1 * Math.max(3 * p.q0, b3.L)), y = frame(Math.max(1.12 * b3.K, 1.12 * p.q0));
      var P = niceAxis(deriv.slope(p) * x.D * 1.05, 5);
      return { X: x.D, Y: 100, xs: x.s, ys: 1000, Yt: y.D, yts: y.s, P: P.D, ps: P.s };
    },
    // distance (in input units) from a bundle to the set of cheapest bundles (a point, or a segment at a tie)
    dist: function (p, L, K) {
      var s = deriv.solve(p), ax = s.A[0], ay = s.A[1], bx = s.B[0], by = s.B[1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      var t = l2 ? clamp(((L - ax) * dx + (K - ay) * dy) / l2, 0, 1) : 0;
      return Math.hypot(L - (ax + t * dx), K - (ay + t * dy));
    },
    score: function (p, g) {
      var s = deriv.solve(p), d = deriv.domain(p);
      var sb = g.b ? lin(deriv.dist(p, g.b.x, g.b.y) / Math.max(d.X, d.Yt), 0.025, 0.25) : 0, st = g.tc != null ? lin((g.tc - s.TC) / s.TC, 0.03, 0.35) : 0;
      return { total: Math.round(100 * (0.5 * sb + 0.5 * st)), parts: [sb, st] };
    }
  };

  /* ---------- 6.5 Short-run cost curves: the benchmark firm (Fig 6.4) ---------- */
  // STC = TFC + 10q - 4q^2 + q^3. Min ATC: dATC/dq = -4 + 2q - TFC/q^2 = 0, i.e. TFC = 2q^3 - 4q^2.
  // Rounds use TFCs whose minimum lands on a half unit of output.
  var QSTAR = [3, 3.5, 4, 4.5, 5];
  function Fq(q) { return 2 * q * q * q - 4 * q * q; }
  var srcost = {
    QSTAR: QSTAR, Fq: Fq,
    defaults: function () { return { F0: 64, F1: 150 }; },
    gen: function (rng) { return { F0: Fq(pick(rng, QSTAR)), F1: Fq(pick(rng, QSTAR)) }; },
    valid: function (p) { return Math.abs(srcost.qstar(p.F1) - srcost.qstar(p.F0)) >= 1 - 1e-9; },
    random: function (rng, prev) { return draw(srcost.gen, srcost.valid, prev, rng); },
    TVC: function (q) { return 10 * q - 4 * q * q + q * q * q; },
    SMC: function (q) { return 10 - 8 * q + 3 * q * q; },
    AVC: function (q) { return 10 - 4 * q + q * q; },
    ATC: function (F, q) { return srcost.AVC(q) + F / q; }, AFC: function (F, q) { return F / q; }, TC: function (F, q) { return F + srcost.TVC(q); },
    // the output where ATC is lowest for a fixed cost F (2q^3 - 4q^2 = F has one root above q = 2)
    qstar: function (F) { var lo = 2, hi = 40; for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (Fq(m) < F) lo = m; else hi = m; } return (lo + hi) / 2; },
    AVCMIN: { q: 2, v: 6 },
    solve: function (p) { var q0 = srcost.qstar(p.F0), q1 = srcost.qstar(p.F1); return { q0: q0, a0: srcost.ATC(p.F0, q0), q1: q1, a1: srcost.ATC(p.F1, q1), up: p.F1 > p.F0 }; },
    domain: function () { return { X: 7, Y: 60, xs: 1, ys: 10 }; },
    score: function (p, g) {
      var s = srcost.solve(p), D = srcost.domain(); if (!g.pt) return { total: 0 };
      var d = Math.hypot((g.pt.x - s.q1) / D.X, (g.pt.y - s.a1) / D.Y);
      return { total: Math.round(100 * lin(d, 0.015, 0.2)), d: d };
    }
  };

  /* ---------- 6.6 LAC, the lower envelope of the short-run ATC curves (has a film) ---------- */
  // kind 'u': LAC = a q^2 - b q + c with plants s (named by the output where their ATC touches LAC),
  //   ATC_s(q) = LAC(q) + 4a (q - s)^2 (for the bakery, a = 0.25: LAC(s) + (0.5s - 4)(q - s) + 1.25(q - s)^2).
  // kind 'flat': Maria (constant returns), plant s has Kbar = 2s oven-hours, ATC_s(q) = 2s/q + 2q/s, LAC = 4.
  var ENVS = {
    bakery: { kind: 'u', a: 0.25, b: 4, c: 25, plants: [3, 4, 8, 12], unit: 'dozen' },
    maria: { kind: 'flat', plants: [4, 8, 12, 16], unit: 'meal' },
    q17: { kind: 'u', a: 1, b: 6, c: 13, plants: [1, 2, 3, 5], unit: 'unit' },
    cyu: { kind: 'u', a: 2, b: 24, c: 100, plants: [2, 4, 6, 9], unit: 'unit' }
  };
  var env = {
    ENVS: ENVS,
    of: function (key) { var e = ENVS[key]; return { key: key, kind: e.kind, a: e.a || 0, b: e.b || 0, c: e.c || 0, plants: e.plants.slice(), unit: e.unit }; },
    defaults: function () { return env.of('bakery'); },
    gen: function (rng) { return env.of(pick(rng, ['bakery', 'maria', 'q17', 'cyu'])); },
    valid: function () { return true; },
    random: function (rng, prev) { return draw(env.gen, env.valid, prev, rng); },
    LAC: function (p, q) { return p.kind === 'flat' ? 4 : p.a * q * q - p.b * q + p.c; },
    ATC: function (p, s, q) { return p.kind === 'flat' ? 2 * s / q + 2 * q / s : env.LAC(p, q) + 4 * p.a * (q - s) * (q - s); },
    // where plant s's own ATC is lowest, and how low
    plantMin: function (p, s) { var q = p.kind === 'flat' ? s : (p.b + 8 * p.a * s) / (10 * p.a); return { q: q, v: env.ATC(p, s, q) }; },
    // the cheapest of the drawn plants at output q (Table 6.1)
    best: function (p, q, plants) { plants = plants || p.plants; var b = plants[0], m = Infinity; plants.forEach(function (s) { var a = env.ATC(p, s, q); if (a < m - 1e-12) { m = a; b = s; } }); return b; },
    atDrawn: function (p, q, plants) { return env.ATC(p, env.best(p, q, plants), q); },
    // with every plant size available, the envelope is LAC itself
    at: function (p, q) { return env.LAC(p, q); },
    qstar: function (p) { return p.kind === 'flat' ? null : p.b / (2 * p.a); },
    solve: function (p) {
      var d = env.domain(p), qs = env.qstar(p);
      return { qs: qs, acmin: qs == null ? 4 : env.LAC(p, qs), qa: 0.04 * d.X, atX: env.LAC(p, d.X), mins: p.plants.map(function (s) { return env.plantMin(p, s); }) };
    },
    domain: function (p) {
      if (p.kind === 'flat') return { X: 20, Y: 10, xs: 4, ys: 2 };
      var qs = env.qstar(p), x = niceAxis(2 * qs, 8), top = Math.max(env.LAC(p, 0), env.LAC(p, x.D)), y = niceAxis(1.4 * top, 6);
      return { X: x.D, Y: y.D, xs: x.s, ys: y.s };
    },
    // g.drawn: [{x, y} | null] (one y per bin). Mean vertical miss from LAC over the frame, as a share of it
    score: function (p, g) {
      var s = env.solve(p), d = env.domain(p), pts = (g.drawn || []), k = 0, tot = 0, sum = 0;
      pts.forEach(function (q) { if (!q || q.x < s.qa || q.x > d.X) return; k++; sum += Math.abs(q.y - env.LAC(p, q.x)) / d.Y; });
      pts.forEach(function (q, i) { if (q === undefined) return; var x = q ? q.x : i * d.X / (pts.length - 1); if (x >= s.qa && x <= d.X) tot++; });
      if (!k) return { total: 0, err: 1, cover: 0 };
      var err = sum / k, cover = tot ? k / tot : 0;
      return { total: Math.round(100 * lin(err, 0.01, 0.06) * Math.min(1, cover / 0.6)), err: err, cover: cover };
    }
  };

  /* ---------- 6.8 A wage rise and automation (Maria, Check your understanding 6.4) ---------- */
  var minwage = {
    defaults: function () { return { w0: 4, w1: 9, r: 1, q: 4 }; },
    gen: function (rng) { var w0 = 1 + Math.floor(rng() * 8); return { w0: w0, w1: w0 + 1 + Math.floor(rng() * (16 - w0)), r: 1 + Math.floor(rng() * 8), q: pick(rng, [3, 4, 5, 6]) }; },
    valid: function (p) {
      if (p.w1 < 1.5 * p.w0 || !isSq(p.r * p.w0) || !isSq(p.r * p.w1)) return false;
      var s = minwage.solve(p), d = minwage.domain(p);
      return [s.L0, s.K0, s.L1, s.K1].every(function (v) { return isMult(v, 1 / 12) && v >= 0.75; }) && Math.max(s.L0, s.L1) <= 0.85 * d.X && Math.max(s.K0, s.K1) <= 0.85 * d.Y &&
        s.Kint1 <= 0.92 * d.Y && d.X <= 24 && d.Y <= 48 && s.kl1 <= 12 && s.kl0 >= 0.25;
    },
    random: function (rng, prev) { return draw(minwage.gen, minwage.valid, prev, rng); },
    K: function (p, L) { return p.q * p.q / L; },
    solve: function (p) {
      var a = cdOpt(p.w0, p.r, p.q), b = cdOpt(p.w1, p.r, p.q);
      return { L0: a.L, K0: a.K, TC0: a.TC, L1: b.L, K1: b.K, TC1: b.TC, kl0: a.K / a.L, kl1: b.K / b.L,
        Kint0: a.TC / p.r, Lint0: a.TC / p.w0, Kint1: b.TC / p.r, Lint1: b.TC / p.w1 };
    },
    domain: function (p) {
      var s = minwage.solve(p), x = frame(Math.max(1.6 * s.Lint0, 1.25 * Math.max(s.L0, s.L1))), y = frame(1.08 * Math.max(s.Kint1, s.K0, s.K1, s.Kint0));
      return { X: x.D, Y: y.D, xs: x.s, ys: y.s };
    },
    wRange: function (p, X, Y) { return wRange(p.r, p.q, X, Y); },
    rRange: function (p, X, Y) { return rRange(p.w1, p.q, X, Y); },
    score: function (p, g) {
      var s = minwage.solve(p);
      var sb = g.L > 0 ? lin(Math.log(g.L / s.L1), 0.04, 0.6) : 0, sc = g.Ki != null ? lin((g.Ki - s.Kint1) / s.Kint1, 0.03, 0.35) : 0;
      return { total: Math.round(100 * (0.6 * sb + 0.4 * sc)), parts: [sb, sc] };
    }
  };

  /* ---------- 6.10 Efficient scale (Example 6.9) ---------- */
  // LAC(q) = a2 q^2 + a1 q + a0 (+ F/q, unused by the presets), so LTC = a2 q^3 + a1 q^2 + a0 q (+ F) and
  // LMC = 3 a2 q^2 + 2 a1 q + a0. Every preset is a long-run curve: economies of scale are a property of LAC.
  var PRESETS = [
    { key: 'bakery', name: 'Bakery chain, Example 6.9: LAC = 0.25q^2 - 4q + 25', short: 'Bakery chain', a2: 0.25, a1: -4, a0: 25, F: 0 },
    { key: 'q17', name: 'Practice Q17: LAC = q^2 - 6q + 13', short: 'Q17', a2: 1, a1: -6, a0: 13, F: 0 },
    { key: 'cyu', name: 'Check your understanding 6.8: LAC = 2q^2 - 24q + 100', short: 'CYU 6.8', a2: 2, a1: -24, a0: 100, F: 0 },
    { key: 'const', name: 'Constant returns: LAC = 5', short: 'Flat', a2: 0, a1: 0, a0: 5, F: 0 },
    { key: 'dis', name: 'Diseconomies throughout: LAC = 3q + 2', short: 'Rising', a2: 0, a1: 3, a0: 2, F: 0 }
  ];
  var WITH_MIN = ['bakery', 'q17', 'cyu'];
  var scale = {
    PRESETS: PRESETS, WITH_MIN: WITH_MIN,
    preset: function (key) { for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].key === key) return PRESETS[i]; return null; },
    of: function (key) { var c = scale.preset(key); return { key: c.key, a2: c.a2, a1: c.a1, a0: c.a0, F: c.F }; },
    defaults: function () { return scale.of('bakery'); },
    // half the rounds are the chapter's curves, half fresh U-shapes LAC = a(q - q*)^2 + m with a whole-number q*
    gen: function (rng) {
      if (rng() < 0.5) return scale.of(pick(rng, WITH_MIN));
      var a = pick(rng, [0.25, 0.5, 1, 2]), qs = 3 + Math.floor(rng() * 10), m = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      return { key: 'gen', a2: a, a1: -2 * a * qs, a0: a * qs * qs + m, F: 0 };
    },
    // LMC must stay positive (LTC rising): for a(q - q*)^2 + m that needs a q*^2 < 3m
    valid: function (p) {
      var s = scale.solve(p), d = scale.domain(p);
      if (p.a2 > 0 && p.a1 * p.a1 - 3 * p.a2 * p.a0 >= 0) return false;
      return s.qs != null && s.qs >= 0.2 * d.X && s.qs <= 0.65 * d.X && d.X <= 30 && d.Y <= 200;
    },
    random: function (rng, prev) { return draw(scale.gen, scale.valid, prev, rng); },
    AC: function (p, q) { return p.a2 * q * q + p.a1 * q + p.a0 + p.F / q; },
    MC: function (p, q) { return 3 * p.a2 * q * q + 2 * p.a1 * q + p.a0; },
    TC: function (p, q) { return p.a2 * q * q * q + p.a1 * q * q + p.a0 * q + p.F; },
    dAC: function (p, q) { return 2 * p.a2 * q + p.a1 - p.F / (q * q); },
    // efficient scale: the q where LAC stops falling (dLAC/dq = 0); null when LAC only falls, only rises, or is flat
    qstar: function (p) {
      if (p.a2 === 0 && p.a1 > 0 && p.F > 0) return Math.sqrt(p.F / p.a1);
      if (p.a2 > 0) {
        var lo = 1e-3, hi = 1e3;
        if (scale.dAC(p, lo) < 0 && scale.dAC(p, hi) > 0) { for (var i = 0; i < 200; i++) { var m = (lo + hi) / 2; if (scale.dAC(p, m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; }
      }
      return null;
    },
    solve: function (p) {
      var qs = scale.qstar(p);
      var kind = qs != null ? 'U' : (p.a2 === 0 && p.a1 === 0 && p.F === 0) ? 'flat' : (p.a1 <= 0 && p.a2 === 0) ? 'falling' : 'rising';
      return { qs: qs, acmin: qs != null ? scale.AC(p, qs) : null, kind: kind, start: scale.start(p, qs) };
    },
    domain: function (p) {
      var qs = scale.qstar(p);
      var x = qs != null ? niceAxis(2 * qs, 8) : niceAxis(10, 7), top = 0;
      if (qs != null) top = Math.max(2.2 * scale.AC(p, qs), Math.min(scale.AC(p, 0.05 * x.D), 4 * scale.AC(p, qs)), Math.min(scale.AC(p, x.D), 4 * scale.AC(p, qs)));
      else for (var q = 0.15 * x.D; q <= x.D + 1e-9; q += x.D / 50) top = Math.max(top, Math.min(scale.AC(p, q), 60));
      if (p.a2 === 0 && p.a1 === 0 && p.F === 0) top = 2 * p.a0;
      var y = niceAxis(top * 1.05, 6);
      return { X: x.D, Y: y.D, xs: x.s, ys: y.s };
    },
    // where the guess starts on the LAC curve: on the far side of q*, inside the frame
    start: function (p, qs) {
      if (qs == null) return null;
      var d = scale.domain(p), lo = 0.12 * d.X, hi = 0.92 * d.X;
      for (var t = 0; t < 40 && scale.AC(p, lo) > 0.94 * d.Y; t++) lo += 0.01 * d.X;
      var a = qs - lo > hi - qs ? lo : hi;
      for (var k = 0; k < 40 && scale.AC(p, a) > 0.94 * d.Y; k++) a += a < qs ? 0.01 * d.X : -0.01 * d.X;
      return Math.round(a * 10) / 10;
    },
    score: function (p, g) {
      var s = scale.solve(p), d = scale.domain(p); if (g.q == null || s.qs == null) return { total: 0 };
      return { total: Math.round(100 * lin((g.q - s.qs) / d.X, 0.02, 0.25)) };
    }
  };

  /* ---------- the pullable isocost line (SWITCHOVER rule 3), shared by 6.1, 6.2 and 6.8 ----------
   * The student drags the level C of the dashed line wL + rK = C. It is a tool, never scored.
   * range: well below and above the answer C*, but the top line still crosses the frame [0, X] x [0, Y]
   * (wX + rY is the cost of the frame's far corner). start: above C*, so the first line cuts the
   * isoquant and has to be pulled in until it just touches. step: the snap and arrow-key step. */
  function isoPull(TC, w, r, X, Y) {
    var step = TC >= 20 ? 1 : 0.5, lo = Math.ceil(0.35 * TC / step) * step;
    var hi = Math.floor(Math.min(2.2 * TC, 0.95 * (w * X + r * Y)) / step) * step;
    var start = Math.round(Math.min(1.25 * TC, TC + 0.55 * (hi - TC)) / step) * step;
    return { lo: lo, hi: hi, start: start, step: step };
  }

  var W6 = { isoPull: isoPull, costmin: costmin, deriv: deriv, srcost: srcost, env: env, minwage: minwage, scale: scale,
    util: { cdOpt: cdOpt, lin: lin, niceAxis: niceAxis, frame: frame, isMult: isMult, isSq: isSq, pick: pick, range: range, r2: r2 } };
  if (typeof module !== 'undefined' && module.exports) module.exports = W6;
  else root.W6 = W6;
})(this);
