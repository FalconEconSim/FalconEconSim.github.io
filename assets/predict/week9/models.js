/* Week 9 economics for "Predict, then see". Pure functions, no DOM. Loaded by the page and by
 * verify.js in node (module.exports), so every number the page shows is a number the script checked.
 *
 * Defaults are the Chapter 9 textbook's own examples (Dec 2026 edition); "Try a new one" rounds vary them:
 *   9.1  Two-part pricing on the benchmark P = 10 - Q, MC = AC = $4 (Section 9.2, Fig 9.1): p* = MC = $4,
 *        Q = 6, F* = CS = $18 = total profit; the single-price monopolist sells Q = 3 at $7 and earns $9
 *        (half of it). Table 9.1: p = $0 earns $10, $2 earns $16, $6 earns $16, $7 earns $13.50.
 *   9.2  Example 9.2 water utility, P = 10 - Q, TC = 8 + 4Q (MC = $4, AC = 8/Q + 4), per thousand gallons,
 *        dollar totals in thousands: unregulated Q_A 3 at $7, profit 1; P = MC Q_R 6 at $4, loss 8 = FC;
 *        P = AC at the larger root of (Q - 2)(Q - 4) = 0: Q_AC 4 at $6; regulated two-part p = $4 plus
 *        F = FC/N = $8 a household (Table 9.3).
 *   9.3  The underline (best-response) method on a 2x2 game. First load: Example 9.4, the gas-station price
 *        war (High, Low; 800/800, 200/1100, 1100/200, 500/500): Low is dominant for both, NE (Low, Low).
 *   9.4  Block pricing on the benchmark (beyond the chapter's figures; the idea of Section 9.1.1, "charge more
 *        for early units"): 3 blocks over Q 0 to 6, each priced at the demand price of its last unit:
 *        $8, $6, $4; profit 18 (n - 1) / n = $12 of $18.
 *   9.5  Two-tier pricing (moved from week 8; a one-demand version of Section 9.3.3's cross-subsidy) on the
 *        water utility: low tier at P_L = MC = $4, so Q_R = 6; the lowest break-even high-tier price is
 *        P_A = $6 (P_A^2 - 14 P_A + 48 = 0), the same as the P = AC price of 9.2. The handle starts at $7.50.
 */
(function (root) {
  'use strict';

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(v) { return clamp(v, 0, 1); }
  function same(p, q) { return JSON.stringify(p) === JSON.stringify(q); }
  function lin(e, full, zero) { e = Math.abs(e); return e <= full ? 1 : clamp01(1 - (e - full) / (zero - full)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function draw(gen, valid, prev, rng) {
    for (var i = 0; i < 20000; i++) {
      var p = gen(rng);
      if (valid(p) && (!prev || !same(p, prev))) return p;
    }
    throw new Error('no valid draw');
  }
  // an axis that reaches past vmax with at most 7 ticks on a 1-2-5 step (fractional steps allowed)
  function niceAxis(vmax) {
    var steps = [0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200];
    for (var i = 0; i < steps.length; i++) { var s = steps[i], D = Math.ceil(vmax / s - 1e-9) * s; if (D / s <= 7 + 1e-9) return { D: +D.toFixed(6), s: s }; }
    return { D: Math.ceil(vmax / 500) * 500, s: 500 };
  }

  /* linear demand P = a - bQ with constant MC = mc; parameter sets with tidy numbers.
   * [a, b, mc]: Q_eff = (a - mc) / b is a whole number in every set. */
  var SETS = [[10, 1, 4], [10, 1, 2], [12, 1, 4], [3, 0.1, 1], [3, 0.1, 0.5], [3, 0.1, 1.5], [3, 0.1, 2], [4, 0.1, 1], [4, 0.1, 2], [4, 0.2, 1], [4, 0.2, 2],
    [5, 0.2, 1], [5, 0.2, 2], [6, 0.2, 2], [6, 0.2, 1], [6, 0.3, 1.5], [2, 0.1, 0.5], [5, 0.1, 2], [6, 0.25, 1]];
  function Qd(p, P) { return Math.max(0, (p.a - P) / p.b); }   // quantity demanded at price P
  function Pd(p, Q) { return p.a - p.b * Q; }                    // demand price of the Q-th unit
  function demDom(p) { var x = niceAxis(p.a / p.b * 1.06), y = niceAxis(p.a * 1.07); return { X: x.D, Y: y.D, xs: x.s, ys: y.s }; }
  /* Iso-profit curves for the pullable level curve (SWITCHOVER rule 3). With constant MC c and fixed
   * cost F, the points (Q, P) that earn profit L when Q units sell at P lie on P = c + (L + F) / Q.
   * The best point on demand is where the highest such curve just touches demand (the MR = MC point).
   * isoPull gives the knob's level range, start (below the tangency, so the curve cuts demand twice)
   * and snap step (a power of ten near max / 40), all checked by verify.js. */
  function isoPull(max) {
    var step = Math.pow(10, Math.floor(Math.log10(max / 40)));
    var snap = function (v) { return Math.round(v / step) * step; };
    var start = snap(0.55 * max); if (start >= max - step) start -= step;
    return { lo: Math.max(step, snap(0.15 * max)), hi: snap(1.8 * max), start: +start.toFixed(6), step: step };
  }
  function iso(c, F) {
    return {
      level: function (Q, P) { return (P - c) * Q - F; },   // profit of selling Q units at P
      curve: function (L, Q) { return c + (L + F) / Q; }     // the price that earns L at Q
    };
  }

  /* ---------- 9.1 Two-part pricing ---------- */
  var twopart = {
    defaults: function () { return { a: 10, b: 1, mc: 4 }; },
    gen: function (rng) { var s = pick(rng, SETS); return { a: s[0], b: s[1], mc: s[2] }; },
    valid: function (p) { return p.mc > 0 && p.mc < p.a; },
    random: function (rng, prev) { return draw(twopart.gen, twopart.valid, prev, rng); },
    // fee, usage profit, total and deadweight loss at a per-unit charge p (fee = CS at p)
    at: function (p, P) {
      var q = Qd(p, P), F = 0.5 * Math.max(0, p.a - P) * q, use = (P - p.mc) * q, Qe = (p.a - p.mc) / p.b;
      var dwl = 0.5 * Math.abs(P - p.mc) * Math.abs(Qe - q);
      return { Q: q, F: F, use: use, total: F + use, dwl: P < p.a ? dwl : 0.5 * (p.a - p.mc) * Qe };
    },
    solve: function (p) {
      var Qe = (p.a - p.mc) / p.b, F = 0.5 * (p.a - p.mc) * Qe, Qm = Qe / 2, Pm = (p.a + p.mc) / 2;
      var piM = (Pm - p.mc) * Qm, csM = 0.5 * (p.a - Pm) * Qm, dwlM = 0.5 * (Pm - p.mc) * (Qe - Qm);
      return { Qe: Qe, F: F, total: F, Qm: Qm, Pm: Pm, piM: piM, csM: csM, dwlM: dwlM, choke: p.a / p.b, start: +(p.a - 0.2 * (p.a - p.mc)).toFixed(2),
        iso: iso(p.mc, 0), pull: isoPull(piM) };
    },
    domain: demDom,
    score: function (p, g, s) {
      s = s || twopart.solve(p);
      var sp = g.p == null ? 0 : lin((g.p - p.mc) / p.a, 0.02, 0.3);
      var sm = g.m ? lin(Math.hypot((g.m.x - s.Qm) / s.choke, (g.m.y - s.Pm) / p.a), 0.03, 0.25) : 0;
      return { total: Math.round(100 * (0.6 * sp + 0.4 * sm)), parts: [sp, sm] };
    }
  };

  /* ---------- 9.2 Natural monopoly ---------- */
  // P = a - bQ, TC = F + cQ: MC = c, AC = F/Q + c
  var natmon = {
    defaults: function () { return { a: 10, b: 1, c: 4, F: 8, N: 1000 }; },
    gen: function (rng) {
      var a = pick(rng, [40, 50, 60, 80, 100]), b = pick(rng, [1, 1, 0.5, 2]), c = pick(rng, [2, 4, 5, 6, 8, 10]);
      var cap = (a - c) * (a - c) / (4 * b), k = 0.15 + rng() * 0.45, step = cap > 1500 ? 100 : 50;
      return { a: a, b: b, c: c, F: Math.max(step, Math.round(k * cap / step) * step) };
    },
    valid: function (p) {
      if (!(p.c > 0 && p.c <= p.a / 4)) return false;
      var r = natmon.disc(p) / ((p.a - p.c) * (p.a - p.c));
      return r >= 0.4 && r <= 0.85;
    },
    random: function (rng, prev) { return draw(natmon.gen, natmon.valid, prev, rng); },
    disc: function (p) { return (p.a - p.c) * (p.a - p.c) - 4 * p.b * p.F; },
    AC: function (p, Q) { return p.F / Q + p.c; },
    // the largest fixed cost that still lets AC pricing break even, kept off the tangency
    Fmax: function (p) { return (p.a - p.c) * (p.a - p.c) / (4 * p.b); },
    solve: function (p) {
      var Qmc = (p.a - p.c) / p.b, Qu = Qmc / 2, Pu = (p.a + p.c) / 2, d = natmon.disc(p);
      var Qac = d >= 0 ? ((p.a - p.c) + Math.sqrt(d)) / (2 * p.b) : NaN, Pac = p.a - p.b * Qac;
      var piU = (Pu - p.c) * Qu - p.F;
      return { Qmc: Qmc, Pmc: p.c, Qu: Qu, Pu: Pu, piU: piU, ACu: natmon.AC(p, Qu), Qac: Qac, Pac: Pac, lossMC: -p.F, choke: p.a / p.b,
        iso: iso(p.c, p.F), pull: isoPull(piU),
        // the four regimes for Explore: Q, P, AC at Q, profit (two-part counts the fee)
        reg: {
          unreg: { Q: Qu, P: Pu, AC: natmon.AC(p, Qu), pi: piU },
          mc: { Q: Qmc, P: p.c, AC: natmon.AC(p, Qmc), pi: -p.F },
          ac: { Q: Qac, P: Pac, AC: natmon.AC(p, Qac), pi: (Pac - natmon.AC(p, Qac)) * Qac },
          tp: { Q: Qmc, P: p.c, AC: natmon.AC(p, Qmc), pi: 0, fee: p.F }
        },
        // deadweight loss against the efficient output Qmc (triangle between demand and MC)
        dwl: function (Q) { return 0.5 * (p.a - p.b * Q - p.c) * (Qmc - Q); } };
    },
    domain: function (p) { var x = niceAxis(p.a / p.b), y = niceAxis(p.a * 1.04); return { X: x.D, Y: y.D, xs: x.s, ys: y.s }; },
    score: function (p, g, s) {
      s = s || natmon.solve(p);
      var su = g.u ? lin((g.u.x - s.Qu) / s.choke, 0.015, 0.2) : 0, sa = g.ac ? lin((g.ac.x - s.Qac) / s.choke, 0.015, 0.2) : 0;
      return { total: Math.round(100 * (0.5 * su + 0.5 * sa)), parts: [su, sa] };
    }
  };

  /* ---------- 9.3 The underline method (2x2 games) ---------- */
  // pay[row][col] = [A's payoff, B's payoff]; A picks the row, B picks the column
  // the textbook's tables (Chapter 9): Example 9.4 gas stations, the prisoner's dilemma and the OPEC box
  // (Section 9.4.3, $ millions a day), Example 9.5 Sunday opening ($ hundreds), Example 9.6 standards,
  // Practice Q8 advertising war ($ millions) and Q9 entry ($ thousands, an anti-coordination game)
  var PRESETS = {
    gas: { name: 'gas', labels: { a: 'Station A', b: 'Station B', r: ['High', 'Low'], c: ['High', 'Low'] }, pay: [[[800, 800], [200, 1100]], [[1100, 200], [500, 500]]], unit: 100 },
    pd: { name: 'pd', labels: { a: 'Suspect A', b: 'Suspect B', r: ['Confess', 'Silent'], c: ['Confess', 'Silent'] }, pay: [[[-3, -3], [-1, -10]], [[-10, -1], [-2, -2]]], unit: 1 },
    opec: { name: 'opec', labels: { a: 'Country A', b: 'Country B', r: ['Restrict', 'Overproduce'], c: ['Restrict', 'Overproduce'] }, pay: [[[900, 900], [300, 1200]], [[1200, 300], [600, 600]]], unit: 100 },
    sunday: { name: 'sunday', labels: { a: 'MegaMart', b: 'Corner shop', r: ['Open', 'Closed'], c: ['Open', 'Closed'] }, pay: [[[5, 1], [7, 2]], [[2, 4], [3, 2]]], unit: 1 },
    coord: { name: 'coord', labels: { a: 'Apple', b: 'Samsung', r: ['Standard X', 'Standard Y'], c: ['Standard X', 'Standard Y'] }, pay: [[[8, 8], [2, 3]], [[3, 2], [6, 6]]], unit: 1 },
    adv: { name: 'adv', labels: { a: 'Brand A', b: 'Brand B', r: ['Advertise', 'Hold back'], c: ['Advertise', 'Hold back'] }, pay: [[[40, 40], [60, 30]], [[30, 60], [50, 50]]], unit: 10 },
    entry: { name: 'entry', labels: { a: 'Firm A', b: 'Firm B', r: ['Enter', 'Stay out'], c: ['Enter', 'Stay out'] }, pay: [[[-10, -10], [50, 0]], [[0, 50], [0, 0]]], unit: 10 }
  };
  // the live page's practice-game archetypes: which row wins A's comparison in each column, which
  // column wins B's comparison in each row
  var ARCH = {
    dominant: { aWin: [0, 0], bWin: [0, 0] },   // both have a dominant strategy: 1 NE
    iterated: { aWin: [0, 0], bWin: [0, 1] },   // only A has one; B best-responds: 1 NE
    coord: { aWin: [0, 1], bWin: [0, 1] },      // two NE on the diagonal
    none: { aWin: [0, 1], bWin: [1, 0] }        // best replies never meet: no pure NE
  };
  var game = {
    presets: PRESETS,
    defaults: function () { return clone(PRESETS.gas); },
    gen: function (rng) {
      if (rng() < 0.25) return clone(PRESETS[pick(rng, ['gas', 'pd', 'opec', 'sunday', 'coord', 'adv', 'entry'])]);
      var kind = pick(rng, ['dominant', 'iterated', 'coord', 'none']), A = ARCH[kind];
      var rnd = function (lo, hi) { return Math.floor(rng() * (hi - lo + 1)) + lo; };
      var hilo = function () { var x = rnd(0, 9), y = rnd(0, 9); while (y === x) y = rnd(0, 9); return x > y ? [x, y] : [y, x]; };
      var pay = [[[0, 0], [0, 0]], [[0, 0], [0, 0]]], j, i, w;
      for (j = 0; j < 2; j++) { var h = hilo(); w = A.aWin[j]; pay[w][j][0] = h[0]; pay[1 - w][j][0] = h[1]; }
      for (i = 0; i < 2; i++) { var q = hilo(); w = A.bWin[i]; pay[i][w][1] = q[0]; pay[i][1 - w][1] = q[1]; }
      if (rng() < 0.5) pay = [pay[1], pay[0]];                                                  // relabel A's rows
      if (rng() < 0.5) for (var r = 0; r < 2; r++) { var t = pay[r][0]; pay[r][0] = pay[r][1]; pay[r][1] = t; }   // relabel B's columns
      return { name: 'random', kind: kind, labels: { a: 'Player A', b: 'Player B', r: ['Top', 'Bottom'], c: ['Left', 'Right'] }, pay: pay, unit: 1 };
    },
    // no ties inside any comparison, so every best reply is unique
    valid: function (p) {
      var P = p.pay;
      return P[0][0][0] !== P[1][0][0] && P[0][1][0] !== P[1][1][0] && P[0][0][1] !== P[0][1][1] && P[1][0][1] !== P[1][1][1];
    },
    // a new game whose payoffs differ from the last one
    random: function (rng, prev) {
      for (var k = 0; k < 20000; k++) { var p = game.gen(rng); if (game.valid(p) && (!prev || !same(p.pay, prev.pay))) return p; }
      throw new Error('no valid draw');
    },
    // best replies, allowing ties (Explore lets students type equal payoffs)
    solve: function (p) {
      var P = p.pay, aBR = [], bBR = [], aTie = [], bTie = [], nash = [], j, i;
      for (j = 0; j < 2; j++) { aTie[j] = P[0][j][0] === P[1][j][0]; aBR[j] = P[0][j][0] >= P[1][j][0] ? 0 : 1; }
      for (i = 0; i < 2; i++) { bTie[i] = P[i][0][1] === P[i][1][1]; bBR[i] = P[i][0][1] >= P[i][1][1] ? 0 : 1; }
      var aIs = function (i, j) { return aBR[j] === i || aTie[j]; }, bIs = function (i, j) { return bBR[i] === j || bTie[i]; };
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) if (aIs(i, j) && bIs(i, j)) nash.push([i, j]);
      var domA = !aTie[0] && !aTie[1] && aBR[0] === aBR[1] ? aBR[0] : null, domB = !bTie[0] && !bTie[1] && bBR[0] === bBR[1] ? bBR[0] : null;
      return { aBR: aBR, bBR: bBR, aTie: aTie, bTie: bTie, aIs: aIs, bIs: bIs, nash: nash, domA: domA, domB: domB };
    },
    // the cells your underlines imply: both payoffs underlined
    implied: function (g) {
      var out = [];
      for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) if (g.a[j] === i && g.b[i] === j) out.push([i, j]);
      return out;
    },
    domain: function () { return { X: 100, Y: 100, xs: 1000, ys: 1000 }; },
    score: function (p, g, s) {
      s = s || game.solve(p);
      var k = 0;
      for (var j = 0; j < 2; j++) if (g.a[j] === s.aBR[j]) k++;
      for (var i = 0; i < 2; i++) if (g.b[i] === s.bBR[i]) k++;
      return { total: 25 * k, right: k };
    }
  };

  /* ---------- 9.4 Block pricing ---------- */
  // n equal blocks over 0..Q_eff, block i priced at the demand price of its last unit
  var blocks = {
    defaults: function () { return { a: 10, b: 1, mc: 4, n: 3 }; },
    gen: function (rng) { var s = pick(rng, SETS); return { a: s[0], b: s[1], mc: s[2], n: pick(rng, [2, 3, 4, 5]) }; },
    valid: function (p) { return p.mc > 0 && p.mc < p.a && p.n >= 1 && p.n <= 10; },
    random: function (rng, prev) { return draw(blocks.gen, blocks.valid, prev, rng); },
    solve: function (p) {
      var Qe = (p.a - p.mc) / p.b, w = Qe / p.n, pr = [], profit = 0;
      for (var i = 1; i <= p.n; i++) { var P = Pd(p, i * w); pr.push(P); profit += (P - p.mc) * w; }
      var max = 0.5 * (p.a - p.mc) * Qe;
      return { Qe: Qe, w: w, pr: pr, profit: profit, max: max, choke: p.a / p.b, share: profit / max, start: +(p.a - 0.06 * (p.a - p.mc)).toFixed(2) };
    },
    domain: demDom,
    // the block that contains unit Q, and what it earns at the rate P: it sells only if the buyer values
    // its last unit at P or more (P <= demand price at the block's right edge); null past the last block
    blockAt: function (p, s, Q, P) {
      if (!(Q >= 0) || Q >= s.Qe - 1e-9) return null;
      var k = Math.min(p.n - 1, Math.floor(Q / s.w + 1e-9)), edge = Pd(p, (k + 1) * s.w), sells = P <= edge + 1e-9;
      return { k: k, edge: edge, sells: sells, profit: sells ? (P - p.mc) * s.w : 0 };
    },
    score: function (p, g, s) {
      s = s || blocks.solve(p);
      var sum = 0;
      for (var i = 0; i < p.n; i++) sum += g.pr && g.pr[i] != null ? lin((g.pr[i] - s.pr[i]) / (p.a - p.mc), 0.03, 0.35) : 0;
      return { total: Math.round(100 * sum / p.n) };
    }
  };

  /* ---------- 9.5 Two-tier pricing and cross-subsidy (moved from week 8) ---------- */
  // P = a - Q (b = 1, kept so the shared demand helpers work), TC = F + cQ; the high tier pays P_A (the first Q_A = a - P_A buyers), the low tier P_L
  // (buyers Q_A to Q_R = a - P_L). Net profit = P_A Q_A + P_L (Q_R - Q_A) - F - c Q_R.
  function rng2(a, b, step) { var out = []; for (var v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6)); return out; }
  var twotier = {
    defaults: function () { return { a: 10, b: 1, F: 8, c: 4, PL: 4, PA0: 7.5 }; },
    gen: function (rng) {
      var a = pick(rng, [10, 12, 18, 20, 22, 24]), c = a <= 12 ? pick(rng, [2, 3, 4]) : pick(rng, [1, 2, 3]), F = a <= 12 ? pick(rng, rng2(4, 12, 1)) : pick(rng, rng2(30, 80, 10)), PL = pick(rng, rng2(c, c + 4, 0.5));
      var p = { a: a, b: 1, F: F, c: c, PL: PL, PA0: 0 }, r = twotier.root(p);
      if (isFinite(r)) p.PA0 = Math.ceil((r + 0.65 * ((a + PL) / 2 - r)) * 2) / 2;
      return p;
    },
    valid: function (p) {
      var r = twotier.root(p), QR = p.a - p.PL;
      return isFinite(r) && r >= p.PL + 1.5 && r <= p.a - 3 && twotier.AC(p, QR) - p.PL >= 0.75 && p.PA0 - r >= Math.max(1.5, 0.16 * (p.a - p.PL)) && p.PA0 <= p.a - 1.5 && twotier.profit(p, p.PA0) > 0;
    },
    random: function (rng, prev) { return draw(twotier.gen, twotier.valid, prev, rng); },
    AC: function (p, Q) { return p.F / Q + p.c; },
    profit: function (p, PA, PL) {
      PL = PL == null ? p.PL : PL;
      var QA = Math.max(0, p.a - PA), QR = Math.max(0, p.a - PL);
      return PA * QA + PL * (QR - QA) - p.F - p.c * QR;
    },
    // P_A^2 - (a + P_L) P_A + (P_L^2 + F + c a - c P_L) = 0, smaller root = lowest break-even P_A
    root: function (p, PL) {
      PL = PL == null ? p.PL : PL;
      var B = p.a + PL, K = PL * PL + p.F + p.c * p.a - p.c * PL, d = B * B - 4 * K;
      return d < 0 ? NaN : (B - Math.sqrt(d)) / 2;
    },
    parts: function (p, PA, PL) {
      PL = PL == null ? p.PL : PL;
      var QA = Math.max(0, p.a - PA), QR = Math.max(0, p.a - PL), ACR = twotier.AC(p, QR);
      var hi = (PA - ACR) * QA, lo = (PL - ACR) * (QR - QA);
      return { QA: QA, QR: QR, ACR: ACR, hi: hi, lo: lo, green: Math.max(0, hi) + Math.max(0, lo), red: Math.max(0, -hi) + Math.max(0, -lo), net: hi + lo };
    },
    solve: function (p) {
      var r = twotier.root(p), w = twotier.parts(p, r), nm = natmon.solve({ a: p.a, b: 1, c: p.c, F: p.F });
      return { PA: r, QA: w.QA, QR: w.QR, ACR: w.ACR, green: w.green, red: w.red, net: twotier.profit(p, r), start: twotier.parts(p, p.PA0), single: nm.Pac };
    },
    // zoomed on the low prices where the tiers live: the top of demand may sit above the frame
    domain: function (p) { var x = niceAxis(p.a * 1.06), y = niceAxis(Math.max(p.PA0, twotier.AC(p, p.a - p.PL) + 1) * 1.35); return { X: x.D, Y: y.D, xs: x.s, ys: y.s }; },
    score: function (p, g) { var s = twotier.solve(p), m = p.a - p.PL; return { total: Math.round(100 * lin((g.PA - s.PA) / m, 0.012, 0.15)) }; }
  };

  var W9 = { twopart: twopart, natmon: natmon, game: game, blocks: blocks, twotier: twotier,
    util: { Qd: Qd, Pd: Pd, lin: lin, niceAxis: niceAxis, pick: pick, clone: clone, SETS: SETS, ARCH: ARCH, iso: iso, isoPull: isoPull } };
  if (typeof module !== 'undefined' && module.exports) module.exports = W9;
  else root.W9 = W9;
})(this);
