/* Verifies every Week 5 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week5/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: marginal products by numerical derivatives of the production function, peaks
 * by brute-force grid search, isoquant slopes by implicit differentiation done numerically, the
 * cheapest bundle by searching the isoquant, every answer bundle put back into Q(L, K), frame fit,
 * perfect guesses score 100, answers reachable on the handles' grids, untouched starting guesses
 * and the classic mistakes score low, defaults equal the textbook's Chapter 5 numbers (Maria's kitchen). Float tolerance 1e-6. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 5151;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol) * Math.max(1, Math.abs(b));
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(12) + n + ' draws'); }
function ticksOk(D) { return D.X / D.xs <= 7 + 1e-9 && D.Y / D.ys <= 7 + 1e-9 && Math.abs(D.X / D.xs - Math.round(D.X / D.xs)) < 1e-9 && Math.abs(D.Y / D.ys - Math.round(D.Y / D.ys)) < 1e-9; }
const d1 = (fn, x) => { const h = 1e-5 * Math.max(1, Math.abs(x)); return (fn(x + h) - fn(x - h)) / (2 * h); };
function argmax(fn, a, b, n) { let bx = a, bv = -Infinity; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = fn(x); if (v > bv) { bv = v; bx = x; } } return bx; }
const cdQ = (A, a, b, L, K) => A * Math.pow(K, a) * Math.pow(L, b);
// MRTS from the production function alone: (dQ/dL) / (dQ/dK)
const mrtsNum = (Q, L, K) => d1(l => Q(l, K), L) / d1(k => Q(L, k), K);
const many = (M, i) => (i ? M.random(rng) : M.defaults());
const isMult = (v, step) => Math.abs(v / step - Math.round(v / step)) < 1e-9;

/* 5.1 TP and MPL: Maria's TP = sqrt(K L) with K fixed (Fig 5.1, Example 5.2) */
(function () {
  const M = W.product, d = M.defaults(), s0 = M.solve(d);
  ok(d.K === 8 && close(s0.L1, 2) && close(s0.L2, 8) && close(M.TP(d, 2), 4) && close(M.TP(d, 8), 8), '5.1', 'defaults = Fig 5.1 (K = 8: slope 1 at A, L = 2, TP 4; slope 0.5 at L = 8, TP 8)', s0);
  // Example 5.2's table in meals (hundreds x 100): TP 283 ... 800, dTP 283, 117, 90, ..., 52; MPL 141, 100, 82, ..., 50
  const tp = [283, 400, 490, 566, 632, 693, 748, 800], dtp = [283, 117, 90, 76, 66, 61, 55, 52], mp = [141, 100, 82, 71, 63, 58, 53, 50];
  for (let L = 1; L <= 8; L++) {
    ok(Math.round(100 * M.TP(d, L)) === tp[L - 1], '5.1', 'Example 5.2 TP column', [L, 100 * M.TP(d, L)]);
    ok(Math.round(100 * M.dTP(d, L)) === dtp[L - 1] || Math.abs(100 * M.dTP(d, L) - dtp[L - 1]) <= 1, '5.1', 'Example 5.2 dTP column (within rounding)', [L, 100 * M.dTP(d, L)]);
    ok(Math.round(100 * M.MPL(d, L)) === mp[L - 1], '5.1', 'Example 5.2 MPL column', [L, 100 * M.MPL(d, L)]);
  }
  ok(close(M.MPL({ K: 16 }, 2), Math.SQRT2), '5.1', 'section 5.3.3: K 8 -> 16 raises MPL at L = 2 from 1 to 1.41', 0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p), TP = L => Math.sqrt(p.K * L);
    ok(close(d1(TP, 3.3), M.MPL(p, 3.3), 1e-5), '5.1', 'MPL = numerical slope of TP', p);
    ok(close(d1(TP, s.L1), p.m1, 1e-5) && close(d1(TP, s.L2), p.m2, 1e-5), '5.1', 'slope of TP at the answers = the asked MPL', p);
    ok(p.m1 > p.m2 && s.L2 >= 2 * s.L1 - 1e-9, '5.1', 'steeper slope first, answers a factor 2 apart', p);
    ok(ticksOk(D) && s.L2 <= 0.9 * D.X && TP(D.X) <= 0.95 * D.Y && p.m1 <= 0.8 * D.mY, '5.1', 'frame fits', D);
    ok(M.score(p, { L1: s.L1, L2: s.L2 }).total === 100, '5.1', 'perfect scores 100', p);
    ok(M.score(p, { L1: Math.round(s.L1 * 10) / 10, L2: Math.round(s.L2 * 10) / 10 }).total === 100, '5.1', 'answers reachable on the 0.1 grid', p);
    const st = M.start(p);
    ok(M.score(p, { L1: st.L1, L2: st.L2 }).total < 40, '5.1', 'untouched starts score low', [p, M.score(p, { L1: st.L1, L2: st.L2 }).total]);
    ok(M.score(p, { L1: s.L2, L2: s.L1 }).total < 40, '5.1', 'swapped answers score low', p);
    ok(isMult(Math.round(p.m1 * 1e6) / 1e6, 0.05) && isMult(Math.round(p.m2 * 1e6) / 1e6, 0.05), '5.1', 'asked slopes are multiples of 0.05', p);
  }
  report('5.1 TP/MPL', N);
})();

/* 5.2 isoquants */
(function () {
  const M = W.iso, d = M.defaults();
  ok(d.type === 'cd' && d.q === 4 && d.L === 2 && d.K === 8, '5.2', 'defaults = Fig 5.2 (q = 4 isoquant through A = (2, 8))', d);
  const ex0 = M.solve(d).ex;
  ok(ex0[0][0] === 4 && ex0[0][1] === 4 && ex0[1][0] === 8 && ex0[1][1] === 2, '5.2', 'verdict examples are B (4, 4) and C (8, 2)', ex0);
  // Fig 5.3: q = sqrt(KL), q = 2K + L, q = min(K, 2L)
  const Qf = { cd: (L, K) => Math.sqrt(L) * Math.sqrt(K), linear: (L, K) => 2 * K + L, leontief: (L, K) => Math.min(K, 2 * L) };
  const types = {};
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), Q = (L, K) => Qf[p.type](L, K); types[p.type] = (types[p.type] || 0) + 1;
    ok(close(Q(p.L, p.K), p.q), '5.2', 'A makes q', p);
    ok(p.L > 0 && p.K > 0 && p.L <= 9 && p.K <= 9, '5.2', 'A inside the frame', p);
    ok(s.ex.length === 2 && s.ex.every(b => close(Q(b[0], b[1]), p.q) && b[0] <= 10 && b[1] <= 10 && (Math.abs(b[0] - p.L) > 0.01 || Math.abs(b[1] - p.K) > 0.01)), '5.2', 'examples in the verdict make q and differ from A', p);
    // the isoquant the page draws: every sampled point makes q
    for (let L = 0.25; L <= 10; L += 0.25) { const K = M.Kat(p.type, p.q, L); if (K != null && K <= 10) ok(close(Q(L, K), p.q, 1e-9), '5.2', 'drawn isoquant makes q', [p, L, K]); }
    const g = { b1: { x: s.ex[0][0], y: s.ex[0][1] }, b2: { x: s.ex[1][0], y: s.ex[1][1] } };
    ok(M.score(p, g).total === 100, '5.2', 'two true bundles score 100', p);
    const gr = { b1: { x: Math.round(g.b1.x * 10) / 10, y: Math.round(g.b1.y * 10) / 10 }, b2: { x: Math.round(g.b2.x * 10) / 10, y: Math.round(g.b2.y * 10) / 10 } };
    ok(M.score(p, gr).total >= 90, '5.2', 'true bundles on the 0.1 grid score 90+', [p, gr]);
    // doubling A is a classic wrong answer: it makes more output (CRS), so it must score low
    const dbl = { x: Math.min(10, 2 * p.L), y: Math.min(10, 2 * p.K) };
    ok(M.score(p, { b1: dbl, b2: dbl }).total < 50, '5.2', 'a bundle with more of both inputs scores low', p);
  }
  ok(Object.keys(types).length === 3, '5.2', 'all three technologies drawn', types);
  report('5.2 isoquant', N);
})();

/* 5.3 MRTS */
(function () {
  const M = W.mrts, d = M.defaults(), s0 = M.solve(d);
  ok(d.q === 4 && close(s0.L, 2) && close(s0.K, 8) && s0.L0 === 4, '5.3', 'defaults: q = 4, start B (L = 4), MRTS -4 at A = (2, 8)', s0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p), Q = (L, K) => cdQ(1, 0.5, 0.5, L, K);
    ok(close(Q(s.L, s.K), p.q), '5.3', 'answer on the isoquant', p);
    ok(close(mrtsNum(Q, s.L, s.K), p.m, 1e-5), '5.3', 'MRTS = MPL/MPK numerically', p);
    ok(close(-d1(L => p.q * p.q / L, s.L), p.m, 1e-5), '5.3', 'isoquant slope = -MRTS', p);
    ok(s.L <= 0.85 * D.X && s.K <= 0.85 * D.Y && s.L >= 1 && s.K >= 1 && ticksOk(D), '5.3', 'answer inside the frame', p);
    ok(Math.abs(p.m - 1) > 0.1, '5.3', 'answer is not the start (MRTS 1)', p);
    ok(M.score(p, { L: s.L }).total === 100 && M.score(p, { L: Math.round(s.L * 20) / 20 }).total === 100, '5.3', 'perfect and 0.05-grid answers score 100', p);
    ok(M.score(p, { L: s.L0 }).total < 40, '5.3', 'untouched start scores low', p);
    ok(M.score(p, { L: p.q * p.q / s.L }).total < 40, '5.3', 'mirror point (MRTS 1/m) scores low', p);
  }
  report('5.3 MRTS', N);
})();

/* 5.4 diminishing MPL vs RTS */
(function () {
  const M = W.dimret, d = M.defaults(), s0 = M.solve(d);
  ok(d.a === 0.6 && d.b === 0.6 && close(s0.Q1, 1) && close(s0.Qb, Math.pow(2, 1.2), 1e-9) && close(s0.Qb, 2.2974, 1e-4) && close(s0.Ql, 1.5157, 1e-4), '5.4', 'defaults = section 5.7.3: K^0.6 L^0.6, (1, 1) to (2, 2): 1 -> 2.30; only L: 1.52', s0);
  const seen = {};
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p), Q = (L, K) => cdQ(1, p.a, p.b, L, K);
    seen[s.rts] = 1;
    ok(close(Q(1, 1), s.Q1) && close(Q(2, 2), s.Qb) && close(Q(2, 1), s.Ql), '5.4', 'outputs from q(L, K)', p);
    ok(close(s.rb, Math.pow(2, p.a + p.b)) && close(s.rl, Math.pow(2, p.b)), '5.4', 'multipliers', p);
    ok(s.rl < 2, '5.4', 'doubling only L less than doubles (b < 1)', p);
    ok((s.rts === 'IRS') === (s.Qb > 2 * s.Q1 + 1e-9) && (s.rts === 'DRS') === (s.Qb < 2 * s.Q1 - 1e-9), '5.4', 'RTS label matches the doubling test', p);
    ok(Math.max(s.Qb, 2 * s.Q1) <= 0.85 * D.Y && ticksOk(D), '5.4', 'answers inside the frame', D);
    ok(M.score(p, { qb: s.Qb, ql: s.Ql }).total === 100, '5.4', 'perfect scores 100', p);
    ok(M.score(p, { qb: Math.round(s.Qb * 100) / 100, ql: Math.round(s.Ql * 100) / 100 }).total === 100, '5.4', 'answers on the 0.01 grid score 100', p);
    ok(M.score(p, { qb: s.Q1, ql: s.Q1 }).total < 40, '5.4', 'untouched starts score low', p);
    ok(M.score(p, { qb: 2 * s.Q1, ql: 2 * s.Q1 }).total < 70, '5.4', '"both double" guess scores under 70', p);
    if (s.rts !== 'CRS') ok(M.score(p, { qb: 2 * s.Q1, ql: s.Ql }).total < 90, '5.4', 'ignoring returns to scale costs points', p);
  }
  ok(seen.IRS && seen.CRS && seen.DRS, '5.4', 'IRS, CRS and DRS all drawn', seen);
  report('5.4 MPL/RTS', N);
})();

/* 5.5 spacing */
(function () {
  const M = W.spacing, d = M.defaults(), s0 = M.solve(d);
  ok(d.a === 0.5 && d.b === 0.5 && close(s0.L2, 2) && close(s0.L3, 3) && s0.rts === 'CRS', '5.5', 'defaults: Q = 1, 2, 3 at L = 1, 2, 3', s0);
  const seen = {};
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p), Q = (L, K) => cdQ(1, p.a, p.b, L, K);
    seen[s.rts] = 1;
    ok(close(Q(1, 1), 1) && close(Q(s.L2, s.L2), 2) && close(Q(s.L3, s.L3), 3), '5.5', 'Q on the ray = 1, 2, 3', p);
    if (s.rts === 'CRS') ok(close(s.gap1, s.gap2), '5.5', 'CRS equal gaps', p);
    if (s.rts === 'IRS') ok(s.gap2 < s.gap1 - 1e-9, '5.5', 'IRS gaps shrink', p);
    if (s.rts === 'DRS') ok(s.gap2 > s.gap1 + 1e-9, '5.5', 'DRS gaps grow', p);
    ok(s.L3 <= 0.9 * D.X && s.L2 > 1.05 && ticksOk(D), '5.5', 'answers fit and differ from Q = 1', [p, D]);
    ok(M.score(p, { L2: s.L2, L3: s.L3 }).total === 100, '5.5', 'perfect scores 100', p);
    ok(M.score(p, { L2: Math.round(s.L2 * 20) / 20, L3: Math.round(s.L3 * 20) / 20 }).total === 100, '5.5', 'answers on the 0.05 grid score 100', p);
    const st = M.start(p);
    ok(M.score(p, { L2: st.L2, L3: st.L3 }).total < 40, '5.5', 'untouched starts score low', p);
    if (s.rts !== 'CRS') ok(M.score(p, { L2: 2, L3: 3 }).total < 90, '5.5', 'assuming CRS spacing costs points', p);
  }
  ok(seen.IRS && seen.CRS && seen.DRS, '5.5', 'IRS, CRS and DRS all drawn', seen);
  report('5.5 spacing', N);
})();

/* 5.6 substitution vs technology */
(function () {
  const M = W.tech, d = M.defaults(), s0 = M.solve(d);
  ok(d.L1 === 3 && close(d.A, 4 / 3) && close(s0.K1, 16 / 3) && close(s0.K2, 3) && close(M.K(1, 6), 8 / 3), '5.6', 'defaults = Fig 5.5: A (2, 8) -> 3 cooks need 5.33 oven-hours; with q = (4/3)sqrt(KL), K = 9/L = 3; (6, 2.67) on the old isoquant', s0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p);
    ok(close(cdQ(1, 0.5, 0.5, M.L0, M.K0), 4) && close(cdQ(1, 0.5, 0.5, p.L1, s.K1), 4) && close(cdQ(p.A, 0.5, 0.5, p.L1, s.K2), 4), '5.6', 'every bundle makes Q = 4', p);
    ok(s.K1 <= 0.85 * D.Y && s.K2 >= 0.04 * D.Y && p.L1 <= 0.85 * D.X && p.L1 !== M.L0, '5.6', 'inside the frame', p);
    ok(M.score(p, { K1: s.K1, K2: s.K2 }).total === 100 && M.score(p, { K1: Math.round(s.K1 * 100) / 100, K2: Math.round(s.K2 * 100) / 100 }).total === 100, '5.6', 'perfect and 0.01-grid answers score 100', p);
    ok(M.score(p, { K1: s.K1, K2: s.Kwrong }).total < 90, '5.6', 'the 1/A mistake costs points', p);
    ok(M.score(p, { K1: s.K1, K2: s.K1 }).total < 60, '5.6', 'ignoring the technology scores under 60', p);
  }
  report('5.6 tech', N);
})();

/* 5.7 cheapest bundle */
(function () {
  const M = W.analogy, d = M.defaults(), s0 = M.solve(d);
  ok(d.q === 4 && d.w === 4 && d.r === 1 && close(s0.L, 2) && close(s0.K, 8) && close(s0.C, 16), '5.7', 'defaults = Chapter 6 Fig 6.2b: q = 4, w = 4, r = 1, A = (2, 8), C = 16; B (4, 4) costs 20', s0);
  ok(close(M.cost(d, 4, 4), 20), '5.7', 'bundle B costs 20 (Example 6.3)', 0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), D = M.domain(p), cost = (L) => p.w * L + p.r * p.q * p.q / L;
    ok(close(Math.sqrt(s.L * s.K), p.q), '5.7', 'optimum on the isoquant', p);
    const Lg = argmax(L => -cost(L), 0.05, 40, 40000);
    ok(Math.abs(Lg - s.L) < 0.002 * Math.max(1, s.L) && close(cost(s.L), s.C), '5.7', 'cheapest point by grid search', p);
    ok(close(mrtsNum((L, K) => Math.sqrt(L * K), s.L, s.K), p.w / p.r, 1e-5), '5.7', 'MRTS = w/r at the optimum', p);
    ok(s.L <= 0.85 * D.X && s.K <= 0.85 * D.Y, '5.7', 'optimum inside the frame', p);
    ok(M.score(p, { pt: { x: s.L, y: s.K } }).total === 100 && M.score(p, { pt: { x: Math.round(s.L * 100) / 100 } }).total === 100, '5.7', 'perfect and 0.01-grid answers score 100', p);
    ok(M.score(p, { pt: { x: p.q } }).total < 70 || p.w === p.r, '5.7', 'the symmetric point scores under 70 when prices differ', p);
    // the pullable isocost (rule 3): whole-dollar levels reach C* exactly, the range runs well past it on both
    // sides, and the start line cuts the isoquant at a bundle inside the frame (found by search, not by formula)
    const P = M.pull(p);
    ok(Math.abs(s.C - Math.round(s.C)) < 1e-9, '5.7', 'C* is a whole dollar (reachable on the $1 pull step)', [p, s.C]);
    ok(P.range[0] <= 0.55 * s.C && P.range[1] >= 2 * s.C && P.start > 1.1 * s.C && P.start >= P.range[0] && P.start <= P.range[1], '5.7', 'pull range and start', [p, P]);
    let cut = false;
    for (let j = 1; j <= 4000 && !cut; j++) { const L = D.X * j / 4000, K = (P.start - p.w * L) / p.r; if (K >= 0 && K <= D.Y && Math.sqrt(L * K) >= p.q) cut = true; }
    ok(cut, '5.7', 'the start isocost cuts the isoquant inside the frame', [p, P]);
  }
  report('5.7 analogy', N);
})();

/* 5.8 Cobb-Douglas lab */
(function () {
  const M = W.lab, d = M.defaults(), s0 = M.solve(d);
  ok(d.A === 1 && d.a === 0.5 && d.b === 0.5 && d.L === 2 && d.K === 8 && close(s0.Q, 4) && close(s0.MPL, 1) && close(s0.MPK, 0.25) && close(s0.mrts, 4), '5.8', 'defaults = Example 5.3 (A = (2, 8): q 4, MPL 1, MPK 1/4, MRTS -4)', s0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), s = M.solve(p), Q = (L, K) => cdQ(p.A, p.a, p.b, L, K);
    ok(close(d1(L => Q(L, p.K), p.L), s.MPL, 1e-5) && close(d1(K => Q(p.L, K), p.K), s.MPK, 1e-5), '5.8', 'MPL and MPK numerically', p);
    ok(close(-d1(L => M.Kiso(p, L), p.L), s.mrts, 1e-5), '5.8', 'isoquant slope at P = -MRTS', p);
    ok(close(M.Kiso(p, p.L), p.K, 1e-9), '5.8', 'isoquant passes through P', p);
    ok(close(M.solve(Object.assign({}, p, { A: p.A * 3 })).mrts, s.mrts, 1e-9), '5.8', 'A does not change MRTS', p);
    ok(M.score(p, { m: s.mrts }).total === 100, '5.8', 'perfect scores 100', p);
    ok(M.score(p, { m: s.start }).total < 40, '5.8', 'untouched start scores low', p);
    ok(M.score(p, { m: p.K / p.L }).total < 90 || (p.a === p.b && i === 0), '5.8', 'ignoring the exponents (MRTS = K/L) costs points', p);
  }
  report('5.8 lab', N);
})();

/* 5.9 bakery */
(function () {
  const M = W.bakery, d = M.defaults(), s0 = M.solve(d);
  ok(d.K0 === 8 && d.K1 === 16 && close(s0.old2, 4) && close(s0.at2, Math.sqrt(32)) && close(s0.old8, 8) && close(s0.at8, Math.sqrt(128)), '5.9', 'defaults = section 5.3.3: oven time 8 -> 16', s0);
  ok(close(M.MPL(8, 2), 1) && close(M.MPL(16, 2), Math.SQRT2), '5.9', 'MPL at L = 2 rises from 1 to 1.41', 0);
  ok(close(M.dTP(8, 3), Math.sqrt(24) - 4) && Math.round(100 * M.dTP(8, 3)) === 90, '5.9', 'the third cook adds 90 meals (Example 5.2)', 0);
  ok(close(d1(L => M.TP(5, L), 3), M.MPL(5, 3), 1e-5), '5.9', 'MPL = slope of TP', 0);
  for (let i = 0; i < N; i++) {
    const p = many(M, i), D = M.domain(p), bins = n => { const out = []; for (let j = 0; j <= 48; j++) { const L = 12 * j / 48; out.push({ x: L, y: n(L) }); } return out; };
    ok(D.X === 12 && M.TP(Math.max(p.K0, p.K1), 12) <= 0.95 * D.Y && ticksOk(D), '5.9', 'curves fit the frame', [p, D]);
    for (let L = 1; L <= 12; L++) ok(M.dTP(p.K1, L) > 0 && (L === 1 || M.dTP(p.K1, L) < M.dTP(p.K1, L - 1)) && M.dTP(p.K1, L) < M.MPL(p.K1, L - 1 || 1e-9) && M.dTP(p.K1, L) > M.MPL(p.K1, L), '5.9', 'dTP positive, diminishing, between MPL at L - 1 and at L', [p, L]);
    ok((p.K1 > p.K0) === (M.MPL(p.K1, 5) > M.MPL(p.K0, 5)), '5.9', 'more capital raises MPL', p);
    ok(M.score(p, { drawn: bins(L => M.TP(p.K1, L)) }).total >= 97, '5.9', 'drawing the true curve scores 97+', p);
    ok(M.score(p, { drawn: bins(L => M.TP(p.K0, L)) }).total < 60, '5.9', 'redrawing the old curve scores under 60', p);
  }
  report('5.9 bakery', N);
})();

/* 5.10 shapes */
(function () {
  const M = W.shapes, d = M.defaults();
  ok(d.i === 0 && M.FUNS.length === 10 && M.FUNS[0].fn === 'q = K^0.5 L^0.5' && M.FUNS[1].fn === 'q = 2K + L' && M.FUNS[2].fn === 'q = min(K, 2L)', '5.10', 'defaults: Maria first, then Fig 5.3b and 5.3c, ten in all', d);
  ok(close(M.Q(M.FUNS[1], 2, 3), 8) && close(M.Q(M.FUNS[2], 2, 4), 4) && close(M.Q(M.FUNS[2], 3, 4), 4) && close(M.Q(M.FUNS[2], 2, 5), 4), '5.10', 'Fig 5.3 forms: 2K + L, min(K, 2L) with corner on K = 2L', 0);
  // the three keyboard sketches through P (same as figs.js)
  function sketches(L0, K0, p) {
    const a = [], b = [], c = [];
    for (let i = 0; i <= 40; i++) { const x = 2 * L0 * i / 40; a.push({ x, y: K0 * (2 - x / L0) }); }
    for (let i = 0; i <= 60; i++) { const L = L0 * K0 / 10 + (10 - L0 * K0 / 10) * i / 60; b.push({ x: L, y: L0 * K0 / L }); }
    for (let i = 0; i <= 20; i++) c.push({ x: L0, y: 10 - (10 - K0) * i / 20 }); for (let i = 1; i <= 20; i++) c.push({ x: L0 + (10 - L0) * i / 20, y: K0 });
    const out = { linear: a.filter(q => q.x <= 10 && q.y <= 10 && q.y >= 0), cd: b, leontief: c };
    // the right family's sketch is the true isoquant (the page's three-way quiz, by keyboard)
    out[M.solve(p).F.kind] = M.truth(p).filter(Boolean).map(t => ({ x: t[0], y: t[1] }));
    return out;
  }
  const best = {};
  for (let i = 0; i < Math.min(N, 3000); i++) {
    const p = many(M, i), s = M.solve(p), F = s.F, tr = M.truth(p);
    ok(close(M.Q(F, p.L, p.K), s.q), '5.10', 'q from P', p);
    tr.filter(Boolean).forEach(t => ok(Math.abs(M.Q(F, t[0], t[1]) - s.q) < 1e-6 * Math.max(1, s.q), '5.10', 'every sample of the drawn isoquant makes q', [p, t]));
    ok(M.score(p, { drawn: tr.filter(Boolean).map(t => ({ x: t[0], y: t[1] })) }).total >= 97, '5.10', 'tracing the true isoquant scores 97+', p);
    const sk = sketches(p.L, p.K, p), wrong = Object.keys(sk).filter(k => k !== F.kind);
    wrong.forEach(k => { const sc = M.score(p, { drawn: sk[k] }).total; ok(sc < 70, '5.10', 'a wrong-shape sketch through P scores under 70', [p.i, p.L, p.K, k, sc]); });
    const right = M.score(p, { drawn: sk[F.kind] }).total; best[F.fn] = Math.min(best[F.fn] == null ? 100 : best[F.fn], right);
  }
  // keyboard users pick one of three sketches: the right family must beat both wrong ones
  ok(Object.keys(best).length === 10, '5.10', 'all ten functions drawn', best);
  report('5.10 shapes', Math.min(N, 3000));
  console.log('         5.10 keyboard sketch of the right family, worst score per function:', JSON.stringify(best));
})();

console.log(fails ? '\n' + fails + ' FAILURES' : '\nall checks passed');
process.exit(fails ? 1 : 0);
