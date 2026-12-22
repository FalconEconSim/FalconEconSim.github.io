/* Verifies every Week 6 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week6/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: cost minimization by brute-force search along the isoquant (and over the
 * whole input grid for the three forms of 6.2), MP_L/MP_K = K/L = w/r at the answer, minimum ATC / AC by grid
 * search and MC = AC there, MC as a numerical derivative of TC, LAC as the lower envelope of the plants' ATC curves
 * (tangency, ATC >= LAC, Table 6.1), frame fit, perfect guesses score 100, untouched starting
 * guesses score low, defaults equal the textbook's Chapter 6 examples. Float tolerance 1e-6 unless noted. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 6262;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
const rel = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol) * Math.max(1, Math.abs(b));
let before = 0;
function report(name, n) { console.log((fails > before ? 'FAILED  ' : 'ok      ') + name.padEnd(14) + n + ' draws'); before = fails; }
// rule 3: the pullable isocost wL + rK = C brackets the answer, starts above it (cutting the
// isoquant, never on the answer) and every level in its range still crosses the frame
function pullOk(fig, TC, w, rr, X, Y, p) {
  const r = W.isoPull(TC, w, rr, X, Y);
  ok(r.lo > 0 && r.lo <= 0.5 * TC && r.hi >= 1.1 * TC && r.hi < w * X + rr * Y, fig, 'pull range brackets TC* and stays in frame', { p: p, r: r, TC: TC });
  ok(r.start >= TC + 2 * r.step - 1e-9 && r.start <= r.hi + 1e-9 && Math.abs(r.start / r.step - Math.round(r.start / r.step)) < 1e-9, fig, 'pull starts above TC*, on its grid', { p: p, r: r, TC: TC });
}
function ticksOk(D, s) { const n = D / s; return Math.abs(n - Math.round(n)) < 1e-9 && n <= 10 + 1e-9; }
// golden-section minimum of a unimodal f on [a, b]
function gmin(f, a, b) { const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a); for (let i = 0; i < 200; i++) { if (f(c) < f(d)) b = d; else a = c; c = b - g * (b - a); d = a + g * (b - a); } return (a + b) / 2; }
// coarse grid then golden section: robust brute-force minimum on [a, b]
function bmin(f, a, b, n) { n = n || 4000; let bi = 0, bv = Infinity; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = f(x); if (v < bv) { bv = v; bi = i; } } const h = (b - a) / n; return gmin(f, Math.max(a, a + (bi - 1) * h), Math.min(b, a + (bi + 1) * h)); }

const isMult = W.util.isMult;

/* 6.1 cost minimization */
(function () {
  const M = W.costmin, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  ok(s0.L === 2 && s0.K === 8 && s0.TC === 16 && s0.B === 4 && s0.TCB === 20, '6.1', 'defaults (Example 6.2, 6.3): A = (2, 8) costs 16, B = (4, 4) costs 20', s0);
  ok(D0.Y >= 16 && D0.X >= 5, '6.1', 'default frame shows both ends of the C = 16 isocost and B', D0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const cost = L => p.w * L + p.r * p.q * p.q / L;
    const Lb = bmin(cost, 0.01, 60);
    ok(rel(Lb, s.L, 1e-5) && rel(cost(Lb), s.TC, 1e-9), '6.1', 'brute-force cheapest bundle on the isoquant', p);
    ok(close(Math.sqrt(s.L * s.K), p.q, 1e-9), '6.1', 'answer makes q', p);
    ok(close(s.K / s.L, p.w / p.r, 1e-9), '6.1', 'MP_L/MP_K = K/L = w/r at the answer', p);
    ok(close(s.TCB, cost(p.q), 1e-9) && s.TCB >= s.TC - 1e-9, '6.1', 'B = (q, q) costs (w + r) q, never less than the minimum', p);
    ok(s.L <= 0.8 * D.X && s.K <= 0.8 * D.Y && Math.min(s.L, s.K) >= 0.5 && ticksOk(D.X, D.xs) && ticksOk(D.Y, D.ys) && D.X / D.xs <= 8, '6.1', 'answer inside the frame', D);
    ok(s.TC / p.r <= D.Y + 1e-9 && s.TC / p.w <= D.X + 1e-9, '6.1', 'the cheapest isocost line ends on both axes inside the frame', { p: p, D: D });
    ok(M.score(p, { L: s.L }).total === 100, '6.1', 'perfect scores 100', p);
    ok(M.score(p, { L: Math.round(s.L / 0.05) * 0.05 }).total === 100, '6.1', 'answer reachable on the 0.05 grid', p);
    ok(M.score(p, { L: s.start }).total < 40, '6.1', 'untouched start scores low', p);
    ok(s.start * 1 > 0 && M.K(p, s.start) <= 0.95 * D.Y && s.start <= 0.95 * D.X, '6.1', 'start inside the frame', p);
    const wr = M.wRange(p, D.X, D.Y), rr = M.rRange(p, D.X, D.Y);
    ok(wr[0] <= p.w && p.w <= wr[1] && rr[0] <= p.r && p.r <= rr[1], '6.1', 'explore ranges include the round', { p: p, wr: wr, rr: rr });
    for (const w of [wr[0], wr[1]]) { const o = W.util.cdOpt(w, p.r, p.q); ok(o.L <= 0.93 * D.X && o.K <= 0.93 * D.Y, '6.1', 'explore w keeps the bundle in frame', p); }
    for (const r of [rr[0], rr[1]]) { const o = W.util.cdOpt(p.w, r, p.q); ok(o.L <= 0.93 * D.X && o.K <= 0.93 * D.Y, '6.1', 'explore r keeps the bundle in frame', p); }
    pullOk('6.1', s.TC, p.w, p.r, D.X, D.Y, p);
    if (i && p.w === p.r) ok(false, '6.1', 'random rounds are not symmetric', p);
  }
  report('6.1 costmin', N);
})();

/* 6.2 isoquants to total cost */
(function () {
  const M = W.deriv, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  ok(s0.L === 2 && s0.K === 8 && s0.TC === 16 && s0.c === 4 && s0.TC3 === 48, '6.2', 'defaults (Fig 6.3): (2, 8) at 16, TC = 4q, TC(12) = 48', s0);
  const ep = M.levels(d).map(q => M.bundle(d, q));
  ok(ep[1].L === 4 && ep[1].K === 16 && ep[1].TC === 32 && ep[2].L === 6 && ep[2].K === 24 && ep[2].TC === 48, '6.2', 'expansion path K = 4L through (4, 16) and (6, 24)', ep);
  ok(D0.Yt >= 24 && D0.X >= 12 && D0.P >= 48, '6.2', 'default frame reaches K = 24, q = 12, TC = 48', D0);
  // Chapter 5's other two forms at w = 4, r = 1: q = 2K + L uses capital only (cost q/2), q = min(K, 2L) costs (w/2 + r) q = 3q
  ok(M.slope({ form: 'subs', w: 4, r: 1 }) === 0.5 && M.slope({ form: 'comp', w: 4, r: 1 }) === 3, '6.2', 'Explore forms: TC slopes', {});
  const n = Math.max(2000, N / 4);
  for (let i = 0; i < n; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    // brute force over a fine input grid: cheapest bundle making at least q0
    let best = Infinity;
    const top = 3 * p.q0, st = top / 600;
    for (let a = 0; a <= 600; a++) {
      const L = a * st, K = M.Kof(p, p.q0, L);
      if (!isFinite(K)) continue;
      best = Math.min(best, p.w * L + p.r * K);
    }
    if (p.form === 'cd') { const Lb = bmin(L => p.w * L + p.r * p.q0 * p.q0 / L, 0.01, top); best = Math.min(best, p.w * Lb + p.r * p.q0 * p.q0 / Lb); }
    ok(rel(best, s.TC, 1e-4), '6.2', 'brute-force cheapest cost of q0', { p: p, best: best, TC: s.TC });
    ok(close(M.Q(p, s.L, s.K), p.q0, 1e-9) && close(p.w * s.L + p.r * s.K, s.TC, 1e-9), '6.2', 'answer makes q0 at cost TC', p);
    // TC is linear through the origin with slope c (constant returns, no fixed cost)
    M.QS(p).forEach(q => { const b = M.bundle(p, q); ok(close(b.TC, s.c * q, 1e-9) && close(M.Q(p, b.L, b.K), q, 1e-9), '6.2', 'TC(q) = c q along the expansion path', p);
      ok(b.L <= D.X + 1e-9 && b.K <= D.Yt + 1e-9, '6.2', 'every bundle up to 3 q0 in the top frame', p); });
    ok(s.TC3 <= 0.9 * D.P && 3 * p.q0 <= D.X && ticksOk(D.P, D.ps) && ticksOk(D.X, D.xs) && ticksOk(D.Yt, D.yts), '6.2', 'TC(3 q0) inside the bottom frame', D);
    ok(s.L <= 0.85 * D.X && s.K <= 0.85 * D.Yt, '6.2', 'answer bundle inside the frame', p);
    ok(M.score(p, { b: { x: s.L, y: s.K }, tc: s.TC }).total === 100, '6.2', 'perfect scores 100', p);
    ok(M.score(p, { b: { x: Math.round(s.L * 10) / 10, y: Math.round(s.K * 10) / 10 }, tc: Math.round(s.TC * 2) / 2 }).total === 100, '6.2', 'answers reachable on the input grid', p);
    if (p.form === 'cd') ok(close(s.K / s.L, p.w / p.r, 1e-9), '6.2', 'cd: MP_L/MP_K = w/r', p);
    if (p.form === 'subs') ok((p.w < p.r / 2 ? s.K === 0 : p.r / 2 < p.w ? s.L === 0 : true), '6.2', 'subs: only the cheaper input per unit of output', p);
    pullOk('6.2', s.TC, p.w, p.r, D.X, D.Yt, p);
    if (i) ok(!(p.form === 'subs' && 2 * p.w === p.r), '6.2', 'no knife edge in random rounds', p);
  }
  // tie: q = 2K + L at w = r/2, every bundle on the isoquant is cheapest
  const tp = { form: 'subs', w: 2, r: 4, q0: 4 };
  ok(M.dist(tp, 2, 1) < 1e-9 && M.dist(tp, 4, 0) < 1e-9 && M.score(tp, { b: { x: 2, y: 1 }, tc: 8 }).total === 100, '6.2', 'substitutes tie: whole isoquant scores', tp);
  report('6.2 deriv', n);
})();

/* 6.5 short-run cost curves: the benchmark firm */
(function () {
  const M = W.srcost, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.q0, 4) && close(s0.a0, 26) && close(s0.q1, 5) && close(s0.a1, 45), '6.5', 'defaults: TFC 64 -> 150, min ATC $26 at 4 -> $45 at 5', s0);
  // Fig 6.4 and the chapter's numbers: min AVC $6 at q = 2; at q = 3 AVC $7, ATC $28.33, SMC $13; inflection of STC at q = 4/3
  ok(close(M.AVC(2), 6) && bmin(M.AVC, 0.1, 10) - 2 < 1e-5 && close(M.AVC(3), 7) && close(M.ATC(64, 3), 28 + 1 / 3) && close(M.SMC(3), 13), '6.5', 'Fig 6.4 and Check your understanding numbers', {});
  ok(close(M.SMC(2), M.AVC(2)) && close(M.SMC(4), M.ATC(64, 4)), '6.5', 'SMC cuts AVC and ATC at their minima', {});
  // the extra-cost table of section 6.6.2: TVC rises by 7, 5, 9, 19, 35
  ok([7, 5, 9, 19, 35].every((v, k) => close(M.TVC(k + 1) - M.TVC(k), v)), '6.5', 'extra cost of units 1 to 5', {});
  const infl = bmin(M.SMC, 0.1, 5);
  ok(close(infl, 4 / 3, 1e-4), '6.5', 'SMC lowest (STC inflection) at q = 4/3', infl);
  const D = M.domain();
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p);
    [[p.F0, s.q0, s.a0], [p.F1, s.q1, s.a1]].forEach(c => {
      const qb = bmin(q => M.ATC(c[0], q), 0.1, 40);
      ok(rel(qb, c[1], 1e-5) && rel(M.ATC(c[0], qb), c[2], 1e-9), '6.5', 'brute-force min ATC', p);
      const h = 1e-5, mc = (M.TC(c[0], c[1] + h) - M.TC(c[0], c[1] - h)) / (2 * h);
      ok(rel(mc, c[2], 1e-6) && close(M.SMC(c[1]), c[2], 1e-6), '6.5', 'SMC = dSTC/dq crosses ATC at its minimum', p);
      ok(close(M.ATC(c[0], c[1]), M.AVC(c[1]) + M.AFC(c[0], c[1]), 1e-9), '6.5', 'ATC = AVC + AFC', p);
      ok(c[1] > 2 && c[1] <= 0.9 * D.X && c[2] <= 0.8 * D.Y && isMult(c[1], 0.5), '6.5', 'min ATC right of min AVC, on a half unit, inside the frame', p);
    });
    ok(M.score(p, { pt: { x: s.q1, y: s.a1 } }).total === 100, '6.5', 'perfect scores 100', p);
    ok(M.score(p, { pt: { x: Math.round(s.q1 * 10) / 10, y: Math.round(s.a1 * 2) / 2 } }).total === 100, '6.5', 'answer reachable on the grid', p);
    ok(M.score(p, { pt: { x: s.q0, y: s.a0 } }).total < 40, '6.5', 'staying at the old minimum scores low', p);
    ok(M.score(p, { pt: { x: s.q1, y: s.a0 } }).total < 80, '6.5', 'right q, old height loses points', p);
  }
  report('6.5 srcost', N);
})();

/* 6.6 LAC as the lower envelope */
(function () {
  const M = W.env, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  ok(s0.qs === 8 && s0.acmin === 9 && D0.X === 16 && D0.Y === 40, '6.6', 'defaults (Fig 6.6): q* = 8, LAC $9, frame 16 x 40', { s0: s0, D0: D0 });
  // Table 6.1 and the plant formula as printed: ATC_s(q) = LAC(s) + (0.5s - 4)(q - s) + 1.25(q - s)^2
  const book = (s, q) => M.LAC(d, s) + (0.5 * s - 4) * (q - s) + 1.25 * (q - s) * (q - s);
  [3, 4, 8, 12].forEach(s => [1, 3, 4, 4.8, 6, 8, 12, 15].forEach(q => ok(close(M.ATC(d, s, q), book(s, q), 1e-9), '6.6', 'plant formula as in the chapter', { s: s, q: q })));
  const t61 = [[3, 4, 14], [3, 8, 34], [4, 4, 13], [4, 8, 25], [8, 4, 29], [8, 8, 9]];
  t61.forEach(t => ok(close(M.ATC(d, t[0], t[1]), t[2], 1e-9), '6.6', 'Table 6.1 entries', t));
  ok(close(M.plantMin(d, 3).q, 4) && close(M.plantMin(d, 3).v, 14) && close(M.plantMin(d, 4).q, 4.8) && close(M.plantMin(d, 4).v, 12.2) && close(M.plantMin(d, 8).v, 9), '6.6', 'Table 6.1 lowest ATCs', s0.mins);
  ok(M.best(d, 4) === 4 && M.best(d, 8) === 8, '6.6', 'Table 6.1 cheapest plant (bold)', {});
  // Maria (Fig 6.5): Kbar = 16 is plant s = 8, ATC = 16/q + q/4, touching LAC = $4 at q = 8
  const m = M.of('maria');
  [2, 4, 8, 12, 16].forEach(q => ok(close(M.ATC(m, 8, q), 16 / q + q / 4, 1e-9), '6.6', 'Maria ATC(Kbar = 16)', q));
  ok(close(M.ATC(m, 8, 2), 8.5) && close(M.ATC(m, 8, 12), 13 / 3) && close(M.LAC(m, 5), 4), '6.6', 'Example 6.8 table', {});
  Object.keys(M.ENVS).forEach(key => {
    const p = M.of(key), s = M.solve(p), D = M.domain(p);
    p.plants.forEach(pl => {
      const qb = bmin(q => M.ATC(p, pl, q), 0.05, 4 * D.X), pm = M.plantMin(p, pl);
      ok(rel(qb, pm.q, 1e-5) && rel(M.ATC(p, pl, qb), pm.v, 1e-9), '6.6', 'each plant\'s own minimum', { key: key, pl: pl });
      ok(close(M.ATC(p, pl, pl), M.LAC(p, pl), 1e-9), '6.6', 'each ATC touches LAC at its plant size', { key: key, pl: pl });
      const h = 1e-5, sl = (M.ATC(p, pl, pl + h) - M.ATC(p, pl, pl - h)) / (2 * h), sL = (M.LAC(p, pl + h) - M.LAC(p, pl - h)) / (2 * h);
      ok(close(sl, sL, 1e-5), '6.6', 'tangency: same slope where they touch', { key: key, pl: pl });
      if (s.qs != null) ok(Math.sign(pm.q - pl) === Math.sign(s.qs - pl) || Math.abs(pl - s.qs) < 1e-9, '6.6', 'tangency on the falling part left of q*, rising part right of q*', { key: key, pl: pl });
      else ok(close(pm.q, pl, 1e-9), '6.6', 'flat LAC: every tangency at the bottom of its ATC', { key: key, pl: pl });
    });
    for (let k = 0; k <= 200; k++) {
      const q = 0.05 + (D.X - 0.05) * k / 200;
      p.plants.forEach(pl => ok(M.ATC(p, pl, q) >= M.LAC(p, q) - 1e-9, '6.6', 'ATC >= LAC at every output', { key: key, q: q }));
      ok(M.atDrawn(p, q) >= M.LAC(p, q) - 1e-9, '6.6', 'the drawn plants never beat LAC', key);
    }
    ok(ticksOk(D.X, D.xs) && ticksOk(D.Y, D.ys) && s.acmin <= 0.6 * D.Y && Math.max(M.LAC(p, s.qa), M.LAC(p, D.X)) <= 0.95 * D.Y, '6.6', 'LAC fits the frame', { key: key, D: D });
    const bins = 48, perfect = [], flat = [];
    for (let b = 0; b <= bins; b++) { const x = b * D.X / bins; perfect.push(x >= s.qa ? { x: x, y: M.LAC(p, x) } : null); flat.push(x >= s.qa ? { x: x, y: s.acmin } : null); }
    ok(M.score(p, { drawn: perfect }, s).total === 100, '6.6', 'perfect drawing scores 100', key);
    if (s.qs != null) { const fs = M.score(p, { drawn: flat }).total; ok(fs < 50, '6.6', 'a flat line at the minimum misses the U', { key: key, fs: fs }); }
    ok(M.score(p, { drawn: perfect.map((q, j) => j < bins / 2 ? q : null) }).total < 100, '6.6', 'half a drawing loses points', key);
  });
  const n = Math.max(200, N / 100);
  for (let i = 0; i < n; i++) { const p = M.random(rng); ok(!!M.ENVS[p.key], '6.6', 'random rounds come from the chapter\'s cost curves', p); }
  report('6.6 env', n);
})();

/* 6.8 a wage rise */
(function () {
  const M = W.minwage, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  ok(s0.L0 === 2 && s0.K0 === 8 && s0.TC0 === 16 && close(s0.L1, 4 / 3) && close(s0.K1, 12) && close(s0.TC1, 24) && close(s0.kl1, 9) && close(s0.Kint1, 24), '6.8', 'defaults (CYU 6.4): w 4 -> 9, (2, 8) at 16 -> (4/3, 12) at 24', s0);
  ok(close(s0.TC1 / d.q, 6) && close(s0.TC0 / d.q, 4), '6.8', 'TC = 4q before, 6q after the rise (AC up 50%)', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    [[p.w0, s.L0, s.TC0], [p.w1, s.L1, s.TC1]].forEach(c => {
      const cost = L => c[0] * L + p.r * p.q * p.q / L, Lb = bmin(cost, 0.01, 80);
      ok(rel(Lb, c[1], 1e-5) && rel(cost(Lb), c[2], 1e-9), '6.8', 'brute-force cheapest bundle', p);
    });
    ok(close(s.K1 / s.L1, p.w1 / p.r, 1e-9) && close(Math.sqrt(s.L1 * s.K1), p.q, 1e-9), '6.8', 'new bundle: MP_L/MP_K = w1/r on the isoquant', p);
    ok(s.L1 < s.L0 && s.K1 > s.K0 && s.kl1 > s.kl0 && s.TC1 > s.TC0, '6.8', 'wage rise: less labor, more capital, higher cost', p);
    ok(close(s.kl1 / s.kl0, p.w1 / p.w0, 1e-9), '6.8', 'K/L rises in proportion to the wage', p);
    ok(close(s.Kint1 * p.r, s.TC1, 1e-9) && close(p.w1 * s.L1 + p.r * s.K1, s.TC1, 1e-9), '6.8', 'new isocost through the bundle', p);
    ok(s.Kint1 <= 0.92 * D.Y && Math.max(s.L0, s.L1) <= 0.85 * D.X && Math.max(s.K0, s.K1) <= 0.85 * D.Y && ticksOk(D.X, D.xs) && ticksOk(D.Y, D.ys), '6.8', 'fits the frame', D);
    ok(M.score(p, { L: s.L1, Ki: s.Kint1 }).total === 100, '6.8', 'perfect scores 100', p);
    ok(M.score(p, { L: Math.round(s.L1 / 0.05) * 0.05, Ki: Math.round(s.Kint1 * 4) / 4 }).total === 100, '6.8', 'answers reachable on the grid', p);
    pullOk('6.8', s.TC1, p.w1, p.r, D.X, D.Y, p);
    ok(M.score(p, { L: s.L0, Ki: s.Kint0 }).total < 40, '6.8', 'untouched start (old bundle, old cost) scores low', p);
    const wr = M.wRange(p, D.X, D.Y), rr = M.rRange(p, D.X, D.Y);
    ok(wr[0] <= p.w1 && p.w1 <= wr[1] && rr[0] <= p.r && p.r <= rr[1], '6.8', 'explore ranges include the round', { p: p, wr: wr, rr: rr });
  }
  report('6.8 minwage', N);
})();

/* 6.10 efficient scale */
(function () {
  const M = W.scale, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.qs, 8) && close(s0.acmin, 9) && close(M.MC(d, 8), 9), '6.10', 'default Example 6.9: q* = 8, LAC $9 = LMC', s0);
  ok(close(M.dAC(d, 4), -2) && close(M.dAC(d, 12), 2), '6.10', 'Example 6.9 slopes: -2 at q = 4, +2 at q = 12', {});
  const want = { bakery: [8, 9], q17: [3, 4], cyu: [6, 28] };
  Object.keys(want).forEach(k => { const s = M.solve(M.of(k)); ok(rel(s.qs, want[k][0], 1e-6) && rel(s.acmin, want[k][1], 1e-6), '6.10', 'preset ' + k, s); });
  const page = {
    bakery: [q => 0.25 * q * q - 4 * q + 25, q => 0.25 * q * q * q - 4 * q * q + 25 * q, q => 0.75 * q * q - 8 * q + 25],
    q17: [q => q * q - 6 * q + 13, q => q * q * q - 6 * q * q + 13 * q, q => 3 * q * q - 12 * q + 13],
    cyu: [q => 2 * q * q - 24 * q + 100, q => 2 * q * q * q - 24 * q * q + 100 * q, q => 6 * q * q - 48 * q + 100],
    const: [q => 5, q => 5 * q, q => 5], dis: [q => 3 * q + 2, q => 3 * q * q + 2 * q, q => 6 * q + 2]
  };
  M.PRESETS.forEach(c => { const p = M.of(c.key), f = page[c.key]; ok(!!f && p.F === 0, '6.10', 'every preset is a long-run curve (no fixed-cost term)', c.key); [0.5, 1, 2.5, 4, 7, 11].forEach(q => ok(close(M.AC(p, q), f[0](q), 1e-9) && close(M.TC(p, q), f[1](q), 1e-9) && close(M.MC(p, q), f[2](q), 1e-9), '6.10', 'preset formula ' + c.key, q)); });
  ok(M.solve(M.of('dis')).qs == null && M.solve(M.of('const')).qs == null, '6.10', 'no efficient scale for monotone LAC', {});
  M.PRESETS.forEach(c => { const p = M.of(c.key), D = M.domain(p); ok(D.X > 0 && D.Y > 0 && ticksOk(D.X, D.xs) && ticksOk(D.Y, D.ys), '6.10', 'preset frame ' + c.key, D); });
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const qb = bmin(q => M.AC(p, q), 0.05, 3 * D.X);
    ok(rel(qb, s.qs, 1e-5) && rel(M.AC(p, qb), s.acmin, 1e-9), '6.10', 'brute-force min LAC', p);
    const h = 1e-5, mcn = (M.TC(p, s.qs + h) - M.TC(p, s.qs - h)) / (2 * h);
    ok(rel(mcn, M.MC(p, s.qs), 1e-6) && rel(M.MC(p, s.qs), s.acmin, 1e-6), '6.10', 'LMC = dLTC/dq crosses LAC at its minimum', p);
    ok(M.MC(p, s.qs * 0.8) < M.AC(p, s.qs * 0.8) && M.MC(p, s.qs * 1.2) > M.AC(p, s.qs * 1.2), '6.10', 'LMC below LAC before q*, above after', p);
    ok(s.acmin <= 0.6 * D.Y && s.qs <= 0.65 * D.X && ticksOk(D.X, D.xs) && ticksOk(D.Y, D.ys), '6.10', 'fits the frame', D);
    ok(M.score(p, { q: s.qs }).total === 100 && M.score(p, { q: Math.round(s.qs * 10) / 10 }).total === 100, '6.10', 'perfect scores 100', p);
    ok(M.score(p, { q: s.start }).total < 40 && M.AC(p, s.start) <= 0.95 * D.Y, '6.10', 'untouched start scores low and is in frame', p);
    ok(p.F === 0, '6.10', 'random rounds are long-run curves too', p);
    for (let q = 0.1; q < D.X; q += D.X / 40) ok(M.MC(p, q) >= -1e-9 && M.TC(p, q) - M.TC(p, 0.0001) >= -1e-6, '6.10', 'LMC never negative', p);
  }
  report('6.10 scale', N);
})();

console.log(fails ? fails + ' failures' : 'all checks pass');
process.exit(fails ? 1 : 0);
