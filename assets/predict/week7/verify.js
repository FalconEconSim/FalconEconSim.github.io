/* Verifies every Week 7 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week7/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: profit maximized by brute-force grid search over q (including q = 0, so the
 * shutdown rule is tested, not assumed); marginal cost by numerical derivative of TC; min AVC and
 * min ATC by grid search; market equilibria by evaluating supply = demand directly; the long-run
 * firm count from Q / q*; directions in the three-panel chain by comparing levels; perfect guesses
 * score 100 and the classic mistakes score low; defaults equal the textbook (Chapter 7 benchmark firm
 * STC = 64 + 10q - 4q^2 + q^3 and the honey market) and week7-viz.html. Float tolerance 1e-6
 * unless noted (grid searches use their grid step). */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 7777;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(14) + n + ' draws'); }
// the cost model written out again here, not taken from models.js
const TC = (p, q) => p.F + p.a * q - (p.b == null ? 4 : p.b) * q * q + q * q * q;
const MCnum = (p, q) => (TC(p, q + 1e-5) - TC(p, q - 1e-5)) / 2e-5;
const AVC = (p, q) => (TC(p, q) - p.F) / q, AC = (p, q) => TC(p, q) / q;
function argmax(fn, a, b, n) { let best = a, bv = -Infinity; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = fn(x); if (v > bv) { bv = v; best = x; } } return { x: best, v: bv }; }
function argmin(fn, a, b, n) { const r = argmax(x => -fn(x), a, b, n); return { x: r.x, v: -r.v }; }
// best output by grid search: compare producing (best q > 0) with shutting down (q = 0, profit -F)
function bestQ(p, P) { const r = argmax(q => P * q - TC(p, q), 0.01, 12, 24000); return r.v > -p.F ? r : { x: 0, v: -p.F }; }
function fitsTicks(D) { return D.X / D.xs <= 9 + 1e-9 && D.Y / D.ys <= 9 + 1e-9; }

/* the firm, shared */
(function () {
  const F = W.firm;
  for (let i = 0; i < 2000; i++) {
    const p = { a: 7 + 8 * rng(), b: 4, F: 20 + 80 * rng() }, q = 0.2 + 7 * rng();
    ok(close(F.smc(p, q), MCnum(p, q), 1e-5), 'firm', 'SMC = dTC/dq', p);
    ok(close(F.avc(p, q), AVC(p, q), 1e-9) && close(F.atc(p, q), AC(p, q), 1e-9), 'firm', 'AVC, ATC', p);
    const mv = argmin(x => AVC(p, x), 0.2, 9, 20000), be = F.be(p), ma = argmin(x => AC(p, x), 0.2, 12, 40000);
    ok(close(mv.v, F.psd(p), 1e-6) && close(mv.x, 2, 1e-3) && F.qsd(p) === 2, 'firm', 'min AVC = a - 4 at q = 2', p);
    ok(close(ma.v, be.P, 1e-6) && close(ma.x, be.q, 1e-3), 'firm', 'min ATC by grid', p);
    ok(close(F.smc(p, be.q), be.P, 1e-6), 'firm', 'SMC = ATC at min ATC', p);
    // long run: LAC touches ATC at its minimum, never above it; LMC = dLTC/dq with LTC = q LAC
    const lq = 0.3 + 7 * rng();
    ok(close(F.lac(p, be.q), be.P, 1e-9) && F.lac(p, lq) <= F.atc(p, lq) + 1e-9 && close(F.lmc(p, be.q), be.P, 1e-9), 'firm', 'LAC envelope', [p, lq]);
    ok(close(F.lmc(p, lq), ((lq + 1e-5) * F.lac(p, lq + 1e-5) - (lq - 1e-5) * F.lac(p, lq - 1e-5)) / 2e-5, 1e-5), 'firm', 'LMC = dLTC/dq', [p, lq]);
    const PP = 1 + 50 * rng();
    ok(close(F.ps(p, PP), PP * F.supply(p, PP) - (TC(p, F.supply(p, PP)) - p.F), 1e-9), 'firm', 'PS = TR - TVC', [p, PP]);
    const P = 1 + 60 * rng(), r = bestQ(p, P);
    ok(close(F.supply(p, P), r.x, 1e-3), 'firm', 'supply = brute-force profit max (with shutdown)', [p, P]);
  }
  const d = { a: 10, b: 4, F: 64 }, be = F.be(d);
  ok(F.psd(d) === 6 && close(be.P, 26, 1e-9) && close(be.q, 4, 1e-9), 'firm', 'textbook: shutdown $6 (q = 2), break-even $26 (q = 4)', be);
  ok([6, 13, 26, 45].every((P, i) => close(F.supply(d, P), 2 + i, 1e-12)), 'firm', 'textbook Example 7.3: 2, 3, 4, 5 units at $6, $13, $26, $45', d);
  ok(close(F.ps(d, 45), 150, 1e-9) && close(F.profit(d, 13, 3), -46, 1e-9) && close(F.lac(d, 4), 26, 1e-12) && close(F.lac(d, 1), 1 - 8 + 42, 1e-12) && close(F.lmc(d, 1), 3 - 16 + 42, 1e-12), 'firm', 'textbook PS $150, loss $46 at $13, LAC = q^2 - 8q + 42, LMC = 3q^2 - 16q + 42', d);
  report('firm', 2000);
})();

/* 7.1 TR vs TC */
(function () {
  const M = W.landscape, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.q, 5) && close(s0.TR, 225) && close(s0.TC, 139) && close(s0.pi, 86), '7.1', 'defaults (Example 7.1: q* 5, TR $225, STC $139, profit $86)', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), r = bestQ(p, p.P);
    ok(close(s.q, r.x, 1e-3) && close(s.pi, r.v, 1e-4), '7.1', 'q* and profit = grid search', p);
    ok(close(MCnum(p, s.q), p.P, 1e-4), '7.1', 'slopes parallel at q*: MC = P', p);
    ok(!s.shut && s.pi > -p.F, '7.1', 'random rounds produce (beat shutdown)', p);
    const rg = M.pRange(p), qm = W.firm.supply(p, rg.hi);
    ok(s.q <= 0.8 * D.X && rg.hi * qm <= D.Y && TC(p, qm) + 50 <= D.Y && fitsTicks(D), '7.1', 'frame holds q*, TR and TC through the explore range', [p, D]);
    ok(M.score(p, { q: s.q }).total === 100 && M.score(p, { q: Math.round(s.q * 20) / 20 }).total === 100, '7.1', 'perfect / snapped scores 100', p);
    ok(M.score(p, { q: M.start(D) }).total < 30, '7.1', 'untouched start scores low', p);
    // the minimum-of-MC mistake (q = 4/3, where SMC bottoms out) scores below 70
    ok(M.score(p, { q: 4 / 3 }).total < 70, '7.1', 'q at min MC scores low', p);
  }
  report('7.1 TR vs TC', N);
})();

/* 7.2 profit rectangle */
(function () {
  const M = W.rect, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.q, 5) && close(s0.atc, 27.8) && close(s0.avc, 15) && close(s0.pi, 86), '7.2', 'defaults (Fig 7.2a: q* 5, ATC $27.80, profit $86)', s0);
  const s13 = M.solve(Object.assign({}, d, { P: 13 }));
  ok(close(s13.q, 3) && close(s13.atc, 85 / 3) && close(s13.avc, 7) && close(s13.pi, -46), '7.2', 'Fig 7.2b: at $13, q 3, ATC $28.33, AVC $7, loss $46', s13);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), r = bestQ(p, p.P);
    ok(close(s.q, r.x, 1e-3) && close(s.pi, r.v, 1e-4), '7.2', 'q* and profit = grid search', p);
    ok(close(s.q * (p.P - s.atc), p.P * s.q - TC(p, s.q), 1e-9), '7.2', 'rectangle area = TR - TC', p);
    ok(s.pi > -p.F && !s.shut, '7.2', 'firm produces in random rounds', p);
    ok(Math.max(p.P, s.atc) <= D.Y - 10 && s.q <= 0.9 * D.X && fitsTicks(D), '7.2', 'rectangle inside the frame', [p, D]);
    ok(M.score(p, { x: s.q, y: s.atc }).total === 100 && M.score(p, { x: Math.round(s.q * 20) / 20, y: Math.round(s.atc * 4) / 4 }).total === 100, '7.2', 'perfect / snapped scores 100', p);
    ok(M.score(p, { x: s.q, y: s.avc }).total < 70, '7.2', 'AVC-bottom mistake scores below 70', p);
    ok(M.score(p, M.start).total < 25, '7.2', 'untouched start scores low', p);
  }
  report('7.2 rectangle', N);
})();

/* 7.3 shutdown and break-even */
(function () {
  const M = W.zones, d = M.defaults(), s0 = M.solve(d);
  ok(s0.psd === 6 && s0.qsd === 2 && close(s0.be.P, 26) && close(s0.be.q, 4), '7.3', 'defaults ($6 and $26)', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    // at a price just below min AVC the best choice is q = 0; just above, producing beats shutting down
    ok(bestQ(p, s.psd - 0.02).x === 0 && bestQ(p, s.psd + 0.02).x > 1.6, '7.3', 'shutdown price by grid', p);
    ok(bestQ(p, s.be.P - 0.02).v < 0 && bestQ(p, s.be.P + 0.02).v > 0, '7.3', 'break-even price by grid', p);
    ok(M.zone(p, s.psd - 0.1) === 'shut' && M.zone(p, (s.psd + s.be.P) / 2) === 'loss' && M.zone(p, s.be.P + 0.1) === 'profit', '7.3', 'zones', p);
    ok(s.be.P <= D.Y - 15 && fitsTicks(D), '7.3', 'frame', [p, D]);
    ok(M.score(p, { sd: s.psd, be: s.be.P }).total === 100, '7.3', 'perfect scores 100', p);
    ok(M.score(p, { sd: s.be.P, be: s.psd }).total < 60, '7.3', 'swapped answers score low', p);
    const st = M.start(D); ok(M.score(p, st).total < 20, '7.3', 'untouched start scores low', p);
  }
  report('7.3 zones', N);
})();

/* 7.5 firm supply */
(function () {
  const M = W.supply, d = M.defaults(), s0 = M.solve(d);
  ok(s0.psd === 6 && s0.qsd === 2 && close(s0.qt, 3), '7.5', 'defaults (Fig 7.3: starts at q 2, $6; 3 units at $13)', s0);
  let below = 0;
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), r = bestQ(p, p.Pt);
    ok(close(s.qt, r.x, 1e-3), '7.5', 'quantity at the test price = grid search', p);
    if (s.below) { below++; ok(s.qt === 0, '7.5', 'below shutdown supplies 0', p); }
    ok(s.qt <= 0.95 * D.X && p.Pt < D.Y, '7.5', 'answer in frame', [p, D]);
    ok(M.score(p, { sx: 2, sy: s.psd, qt: s.qt }).total === 100, '7.5', 'perfect scores 100', p);
    ok(M.score(p, { sx: 4 / 3, sy: p.a - 16 / 3, qt: s.qt }).total <= 50, '7.5', 'starting at min SMC loses the first half', p);
    ok(M.score(p, { sx: s.qsd, sy: s.psd, qt: W.firm.be(p).q }).total < 100 || Math.abs(W.firm.be(p).q - s.qt) < 0.1, '7.5', 'break-even q is not the answer', p);
    ok(M.score(p, M.start).total < 40, '7.5', 'untouched start scores low', p);
  }
  ok(below > N * 0.15 && below < N * 0.35, '7.5', 'about a quarter of rounds ask below the shutdown price', below);
  report('7.5 supply', N);
})();

/* 7.7 three panels */
(function () {
  const M = W.chain, b = M.base(), expect = { sub: [1, 1, 1], comp: [-1, -1, -1], income: [1, 1, 1], income_fall: [-1, -1, -1], input: [1, 1, -1], tech: [-1, -1, 1] };
  ok(close(b.P0, 26) && close(b.Q0, 400) && close(b.A, 504) && close(M.d(0, b.P0), 8), '7.7', 'starting equilibrium (7.7.1: $26, 400, Q = 504 - 4P, consumer 8)', b);
  ok(close(M.S(10, b.P0), M.D(0, b.P0), 1e-6), '7.7', 'start clears the market', b);
  const t0 = M.solve(M.defaults());
  ok(close(t0.P1, 45, 1e-6) && close(t0.q1, 5, 1e-9) && close(t0.Q1, 500, 1e-6) && close(t0.x1, 10, 1e-6) && close(t0.pi1, 86, 1e-6) && close(M.D(0.44, 0), 680, 1e-9), '7.7', 'textbook Fig 7.5: 680 - 4P, $26 to $45, 4 to 5, 400 to 500, 8 to 10, profit $86', t0);
  let n = 0;
  M.SCK.forEach(sc => M.mag(sc).forEach(m => {
    const p = { sc, m }, s = M.solve(p); n++;
    ok(JSON.stringify(s.dirs) === JSON.stringify(expect[sc]), '7.7', 'directions match the textbook table', [p, s.dirs]);
    ok(close(M.S(s.a1, s.P1), M.D(s.sh, s.P1), 1e-6), '7.7', 'new price clears the market', p);
    ok(s.P1 > W.firm.psd(M.pf(s.a1)) + 1, '7.7', 'new price above the new shutdown price', p);
    ok(close(s.Q1, M.D(s.sh, s.P1), 1e-6) && close(s.x1 * M.N, s.Q1, 1e-6), '7.7', 'market Q = 100 firms = 50 consumers', p);
    const pp = M.pf(s.a1), r = bestQ(pp, s.P1);
    ok(close(s.q1, r.x, 1e-3) && close(s.pi1, r.v, 1e-4), '7.7', 'firm output and profit by grid', p);
    ok(['sub', 'income', 'tech'].includes(sc) ? s.pi1 > 0 : s.pi1 < 0, '7.7', 'profit sign (demand up / cost down: profit)', p);
    ok(s.P1 < M.R.P - 1 && s.Q1 < M.R.Q && s.q1 < M.R.q && s.x1 < M.R.x, '7.7', 'everything inside its panel', p);
    ok(M.score(p, { cause: s.dirs[0], dp: s.dirs[1], dq: s.dirs[2] }).total === 100 && M.score(p, { cause: -s.dirs[0], dp: -s.dirs[1], dq: -s.dirs[2] }).total === 0, '7.7', 'scoring', p);
  }));
  for (let i = 0; i < N; i++) { const p = M.random(rng, { sc: 'sub' }); ok(p.sc !== 'sub' && M.mag(p.sc).includes(p.m), '7.7', 'new draws change the story', p); }
  report('7.7 chain', n + ' scenarios x sizes, ' + N);
})();

/* 7.8 market supply */
(function () {
  const M = W.market, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Qsd === 200 && close(s0.Qt, 500) && close(s0.psOne, 150) && close(s0.ps, 15000) && close(s0.piOne, 86) && close(s0.psOne - s0.piOne, 64), '7.8', 'defaults (Fig 7.4: Q 200 at $6, 500 at $45, PS $150 / $15,000, PS - profit = TFC)', s0);
  ok([13, 26].every((P, i) => close(d.n * M.q(P), [300, 400][i])), '7.8', 'textbook: 300 at $13, 400 at $26', d);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), pf = { a: 10, b: 4, F: 64 };
    // sum n separate firms' best outputs, each found by grid search
    const qOne = bestQ(pf, p.Pt).x;
    ok(close(s.Qt, p.n * qOne, p.n * 1e-3), '7.8', 'market Q = n x one firm by grid', p);
    ok(bestQ(pf, 5.98).x === 0 && close(bestQ(pf, 6.02).x * p.n, s.Qsd, p.n * 0.15), '7.8', 'market starts at $6 with 2n', p);
    ok(p.n * M.q(D.Y) <= D.X && D.X / D.xs <= 7 + 1e-9, '7.8', 'market curve in frame', [p, D]);
    ok(M.nMax(p) * M.q(48) <= D.X, '7.8', 'explore n range stays in frame', p);
    ok(M.score(p, { sx: s.Qsd, sy: 6, qt: s.Qt }).total === 100, '7.8', 'perfect scores 100', p);
    ok(M.score(p, { sx: 2, sy: 6, qt: s.qt }).total < 60 || p.n <= 2, '7.8', 'one firm\'s numbers score low', p);
  }
  report('7.8 market', N);
})();

/* 7.9 long run */
(function () {
  const M = W.longrun, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.P1, 45, 1e-6) && close(s0.pi1, 86, 1e-6) && close(s0.QLR, 576) && close(s0.nLR, 144) && close(s0.Q0, 400) && close(s0.Pstar, 26) && close(s0.qstar, 4), '7.9', 'defaults (Example 7.4 / Fig 7.6: $45, $86, then $26, 576, 144 farms)', s0);
  for (let i = 0; i < 5000; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), F = W.firm;
    ok(close(p.n0 * F.supply(p, s.P1), p.A1 - p.B * s.P1, 1e-4), '7.9', 'short-run price clears the market', p);
    ok(close(p.n0 * s.qstar, p.A0 - p.B * s.Pstar, 0.05 * p.n0 / 10 + 0.1), '7.9', 'start is a long-run equilibrium with D', p);
    ok(close(bestQ(p, s.P1).v, s.pi1, 1e-3) && (s.rise ? s.pi1 > 0 : s.pi1 < 0), '7.9', 'short-run profit sign and size by grid', p);
    // with nLR firms each at min ATC = min LAC, the market clears at P* and profit is zero
    ok(close(s.nLR * s.qstar, p.A1 - p.B * s.Pstar, 1e-6) && close(M.at(p, s.nLR, p.A1).P, s.Pstar, 1e-6) && close(M.at(p, s.nLR, p.A1).pi, 0, 1e-6), '7.9', 'long run: zero profit at min LAC', p);
    ok(Math.max(s.QLR, s.Q1, s.Q0) <= D.QX && Math.max(s.nLR, p.n0) * F.supply(p, D.Ph) <= D.QX && Math.max(s.P1, s.Pstar) <= D.PY - 5 && D.QX / D.Qs <= 7 + 1e-9, '7.9', 'frame', [p, D]);
    ok(M.score(p, { P: s.Pstar, n: s.nLR }).total === 100 && M.score(p, { P: Math.round(s.Pstar * 100) / 100, n: Math.round(s.nLR) }).total === 100, '7.9', 'perfect / rounded scores 100', p);
    ok(M.score(p, { P: s.P1, n: p.n0 }).total < 40, '7.9', 'untouched start scores low', p);
  }
  report('7.9 long run', 5000);
})();

console.log(fails ? fails + ' FAILURES' : 'all checks pass');
process.exit(fails ? 1 : 0);
