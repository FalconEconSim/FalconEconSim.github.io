/* Verifies every Week 8 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week8/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: surplus areas by numerical integration under the curves, quantities traded
 * by scanning both sides of the market, monopoly and block-pricing optima by brute-force search
 * (never the closed forms), third-degree and uniform prices by grid search on profit, welfare
 * identities (CS + PS + DWL = TS max, transfer + DWL = lost CS, dCS + dPS + revenue + DWL = 0),
 * frame fit, perfect guesses score 100, untouched starting guesses and the classic mistakes score
 * low, defaults equal the textbook's Chapter 8 examples (Examples 8.1 to 8.7, Tables 8.1 to 8.3).
 * Natural monopoly and two-tier pricing moved to week 9 (checked by its verify.js).
 * Float tolerance 1e-6 unless a grid sets it. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 8080;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
// integral of f on [a, b] by Simpson's rule
function integ(f, a, b, n) { n = n || 400; if (b <= a) return 0; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; }
// argmax of f on [a, b]: a grid, then a golden-section polish
function argmax(f, a, b, n) {
  n = n || 2000; let best = a, bv = -Infinity;
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = f(x); if (v > bv) { bv = v; best = x; } }
  let lo = Math.max(a, best - (b - a) / n), hi = Math.min(b, best + (b - a) / n);
  for (let k = 0; k < 80; k++) { const m1 = lo + (hi - lo) * 0.382, m2 = lo + (hi - lo) * 0.618; if (f(m1) < f(m2)) lo = m1; else hi = m2; }
  return (lo + hi) / 2;
}
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(14) + n + ' draws'); }
function fits(D, x, y) { return x <= 0.98 * D.X && y <= 0.98 * D.Y && D.X / D.xs <= 7 + 1e-9 && D.Y / D.ys <= 7 + 1e-9 && W.util.isMult(D.X / D.xs, 1) && W.util.isMult(D.Y / D.ys, 1); }
const Nh = Math.max(1000, Math.round(N / 4));

/* 8.1 CS / PS anatomy */
(function () {
  const M = W.welfare, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Qe === 5 && s0.Ps === 7 && s0.TSmax === 25 && s0.Qt === 3 && s0.Qd === 3 && s0.Qs === 7 && close(s0.CS, 4.5) && close(s0.PS, 16.5) && close(s0.DWL, 4), '8.1', 'defaults: Example 8.2 floor of $9 (CS $4.50, PS $16.50, DWL $4)', s0);
  ok(d.a === 12 && d.b === 2, '8.1', 'Example 8.1 curves D: P = 12 - Q, S: P = 2 + Q', d);
  { const e = M.solve({ a: 12, b: 2, P: 7 }); ok(close(e.CS, 12.5) && close(e.PS, 12.5) && close(e.TS, 25) && close(e.DWL, 0), '8.1', 'Example 8.1 at P* = $7: CS = PS = $12.50, TS $25', e); }
  { const e = M.solve({ a: 12, b: 2, P: 6 }); ok(e.Qt === 4 && close(e.DWL, 1), '8.1', 'CYU 8.2 Q2 ceiling $6: 4 traded, DWL $1', e); }
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const dem = q => p.a - q, sup = q => p.b + q;
    // scan: the most units that both a buyer and a seller agree to at price P
    let Qt = 0; for (let q = 0; q <= p.a; q += 0.0005) { if (dem(q) >= p.P - 1e-12 && sup(q) <= p.P + 1e-12) Qt = q; }
    ok(close(Qt, s.Qt, 1e-3), '8.1', 'traded quantity = short side', p);
    ok(close(integ(q => dem(q) - p.P, 0, s.Qt), s.CS, 1e-6) && close(integ(q => p.P - sup(q), 0, s.Qt), s.PS, 1e-6), '8.1', 'CS and PS by integration', p);
    ok(close(integ(q => dem(q) - sup(q), s.Qt, s.Qe), s.DWL, 1e-6), '8.1', 'DWL = lost gains between Qt and Q*', p);
    ok(close(s.CS + s.PS + s.DWL, s.TSmax) && close(integ(q => dem(q) - sup(q), 0, s.Qe), s.TSmax, 1e-6), '8.1', 'CS + PS + DWL = TS max', p);
    ok(close(dem(s.Qe), sup(s.Qe)) && close(dem(s.Qe), s.Ps), '8.1', 'equilibrium', p);
    ok(s.DWL > 0.5, '8.1', 'visible DWL', p);
    ok(fits(D, p.a, p.a), '8.1', 'demand fits the frame', D);
    ok(M.score(p, { Q: s.Qt }).total === 100, '8.1', 'perfect scores 100', p);
    ok(M.score(p, { Q: Math.max(s.Qd, s.Qs) }).total === 0, '8.1', 'the long side scores 0', p);
    ok(M.score(p, { Q: s.Qe }).total <= 35, '8.1', 'answering Q* scores low', p);
    ok(W.util.isMult(s.Qt, 0.5), '8.1', 'answer on the 0.5 handle grid', p);
  }
  report('8.1 welfare', N);
})();

/* 8.2 transfer vs destruction */
(function () {
  const M = W.transfer, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Qs === 6 && s0.PQ === 7 && s0.transfer === 9 && s0.dwl === 4.5 && s0.csRem === 4.5 && s0.CSc === 18, '8.2', 'defaults = Fig 8.7 (transfer $9, DWL $4.50, CS $4.50 of $18)', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), dem = q => p.a - p.b * q;
    ok(close(dem(s.Qs), p.c), '8.2', 'Q* where demand meets MC', p);
    ok(close(integ(q => dem(q) - dem(p.Q), 0, p.Q), s.csRem, 1e-6), '8.2', 'remaining CS by integration', p);
    ok(close(integ(q => dem(q) - p.c, p.Q, s.Qs), s.dwl, 1e-6), '8.2', 'DWL by integration', p);
    ok(close(s.transfer + s.dwl, s.lost, 1e-6), '8.2', 'transfer + DWL = lost CS', p);
    // the triangle beats the rectangle exactly below Q*/3
    const q1 = s.Qeq * 0.98, q2 = Math.min(s.Qs, s.Qeq * 1.02), w1 = M.at(p, q1), w2 = M.at(p, q2);
    ok(w1.dwl > w1.transfer && w2.dwl < w2.transfer && close(M.at(p, s.Qeq).dwl, M.at(p, s.Qeq).transfer, 1e-6), '8.2', 'triangle = rectangle at Q*/3', p);
    ok(fits(D, p.a / p.b, p.a), '8.2', 'demand fits the frame', D);
    ok(M.score(p, { P: s.PQ, X: s.Qs, mp: true, mx: true }).total === 100, '8.2', 'perfect scores 100', p);
    ok(M.score(p, { P: p.c, X: p.Q, mp: true, mx: true }).total < 40, '8.2', 'untouched start scores low', p);
  }
  report('8.2 transfer', N);
})();

/* 8.3 trade and tariffs */
(function () {
  const M = W.tariff, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Ps === 14 && s0.Qa === 16 && s0.Pt === 12 && s0.Qs0 === 8 && s0.Qd0 === 20 && s0.Qs === 12 && s0.Qd === 18 && s0.imp0 === 12 && s0.imp === 6 && s0.dCS === -38 && s0.dPS === 20 && s0.rev === 12 && s0.dwlP === 4 && s0.dwlC === 2 && s0.dwl === 6, '8.3', 'defaults = Example 8.4 / Table 8.1 (-38, +20, 12, b 4 + d 2)', s0);
  ok(s0.CSa === 128 && s0.PSa === 64 && s0.CS0 === 200 && s0.PS0 === 16 && s0.gain === 24, '8.3', 'Example 8.3: no trade CS $128, PS $64; free trade CS $200, PS $16, gain $24', s0);
  ok(M.at(d, 10, 6).prohibitive && M.at(d, 10, 6).rev === 0 && M.at(d, 10, 6).Pt === 14, '8.3', 'prohibitive tariff caps at autarky', {});
  { const c = M.at({ a: 20, b: 2, s: 0.5 }, 6, 1); ok(c.Ps === 8 && c.Qs0 === 8 && c.Qd0 === 14 && c.Qs === 10 && c.Qd === 13 && c.imp === 3 && c.dCS === -13.5 && c.dPS === 9 && c.rev === 3 && c.dwl === 1.5, '8.3', 'CYU 8.3 Q1-Q2 (P = 20 - Q, P = 2 + 0.5Q, P_W $6, t $1)', c); }
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), dem = q => p.a - q, sup = q => p.b + p.s * q;
    ok(!s.prohibitive && close(s.Pt, p.Pw + p.t), '8.3', 'tariff passes through to the domestic price', p);
    ok(close(sup(s.Qs), s.Pt) && close(dem(s.Qd), s.Pt) && close(sup(s.Qs0), p.Pw) && close(dem(s.Qd0), p.Pw), '8.3', 'quantities on the curves', p);
    const CS = P => integ(q => dem(q) - P, 0, p.a - P), PS = P => integ(q => P - sup(q), 0, Math.max(0, (P - p.b) / p.s));
    ok(close(CS(s.Pt) - CS(p.Pw), s.dCS, 1e-6) && close(PS(s.Pt) - PS(p.Pw), s.dPS, 1e-6), '8.3', 'dCS and dPS by integration', p);
    ok(close(s.dCS + s.dPS + s.rev + s.dwl, 0, 1e-6), '8.3', 'dCS + dPS + revenue = -DWL', p);
    ok(close(CS(p.Pw) + PS(p.Pw) - CS(s.Ps) - PS(s.Ps), s.gain, 1e-6) && s.gain > 0, '8.3', 'gains from trade by integration, positive', p);
    ok(close(s.rev, p.t * (s.Qd - s.Qs)) && s.imp < s.imp0, '8.3', 'revenue = t x imports; imports shrink', p);
    ok(fits(D, s.Qd0, s.Ps + 2) && D.X >= 1.18 * s.Qd0 - 1e-9, '8.3', 'trade band fits the frame', D);
    ok(W.util.isMult(s.Qs, 0.5) && W.util.isMult(s.Qd, 0.5) && W.util.isMult(s.Pt, 0.5), '8.3', 'answers on the 0.5 handle grids', p);
    const g = { P: s.Pt, qs: s.Qs, qd: s.Qd, mp: true, ms: true, md: true };
    ok(M.score(p, g).total === 100, '8.3', 'perfect scores 100', p);
    ok(M.score(p, { P: p.Pw, qs: s.Qs0, qd: s.Qd0, mp: true, ms: true, md: true }).total < 45, '8.3', 'ignoring the tariff scores low', p);
  }
  report('8.3 tariff', N);
})();

/* 8.4 monopoly two-step */
(function () {
  const M = W.mono, d = M.defaults(), s0 = M.solve(d);
  ok(s0.mr0 === 5 && s0.Qm === 3 && s0.Pm === 7 && s0.pi === 9 && s0.CS === 4.5 && s0.DWL === 4.5 && s0.Qc === 6 && s0.CSc === 18, '8.4', 'defaults = Example 8.5 (MC $4: Q_M 3, P_M $7, profit $9)', s0);
  { const TR = Q => (d.a - Q) * Q; ok(TR(4) - TR(3) === 3 && (d.a - 4) === 6 && 3 * ((d.a - 3) - (d.a - 4)) === 3, '8.4', 'Fig 8.5: 3 to 4 units, gain $6, loss $3, MR $3', {}); }
  { const L = (s0.Pm - d.c) / s0.Pm, e = -1 * s0.Pm / s0.Qm; ok(close(L, 3 / 7) && close(e, -7 / 3) && close(L, -1 / e), '8.4', 'Lerner 3/7, e_d = -2.33', {}); }
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const prof = Q => (p.a - Q) * Q - p.c * Q, TR = Q => (p.a - Q) * Q, h = 1e-5;
    ok(close(argmax(prof, 0, p.a), s.Qm, 1e-5), '8.4', 'brute-force profit max', p);
    ok(close((TR(s.Qm + h) - TR(s.Qm - h)) / (2 * h), p.c, 1e-5), '8.4', 'MR = MC at Q_M', p);
    ok(close((TR(s.mr0 + h) - TR(s.mr0 - h)) / (2 * h), 0, 1e-5), '8.4', 'MR = 0 at a/2', p);
    ok(close(prof(s.Qm), s.pi, 1e-9) && close(integ(q => p.a - q - s.Pm, 0, s.Qm), s.CS) && close(integ(q => p.a - q - p.c, s.Qm, s.Qc), s.DWL), '8.4', 'profit, CS, DWL', p);
    ok(close(s.pi + s.CS + s.DWL, s.CSc), '8.4', 'CS + profit + DWL = competitive TS', p);
    ok(fits(D, p.a, p.a), '8.4', 'demand fits the frame', D);
    ok(M.score(p, { mr: s.mr0, q: s.Qm, p: s.Pm, mm: true, mq: true, mp: true }).total === 100, '8.4', 'perfect scores 100', p);
    ok(M.score(p, { mr: s.mr0, q: s.Qm, p: p.c, mm: true, mq: true, mp: true }).total <= 65, '8.4', 'price read off MR loses the price part', p);
    ok(M.score(p, { mr: p.a, q: s.Qc, p: p.c, mm: true, mq: true, mp: true }).total === 0, '8.4', 'the competitive answer scores 0', p);
  }
  report('8.4 monopoly', N);
})();

/* 8.5 biggest profit rectangle */
(function () {
  const M = W.compare, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Pm === 7 && s0.pi === 9 && s0.CS === 4.5 && s0.DWL === 4.5 && s0.CSc === 18 && M.start(d) === 5, '8.5', 'defaults = Table 8.2', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    ok(close(argmax(P => M.profit(p, P), p.c, p.a), s.Pm, 1e-5), '8.5', 'brute-force best rectangle price', p);
    ok(close(M.profit(p, s.Pm), s.pi), '8.5', 'profit at the best price', p);
    ok(fits(D, p.a, p.a), '8.5', 'demand fits the frame', D);
    ok(M.score(p, { P: s.Pm }).total === 100, '8.5', 'perfect scores 100', p);
    ok(M.score(p, { P: M.start(p) }).total <= 10, '8.5', 'untouched start scores low', p);
    ok(M.score(p, { P: p.c }).total === 0, '8.5', 'the competitive price scores 0', p);
  }
  report('8.5 compare', N);
})();

/* 8.7 perfect price discrimination */
(function () {
  const M = W.ppd, d = M.defaults(), s0 = M.solve(d);
  ok(s0.ppdQ === 6 && s0.ppdP === 4 && s0.ppdPi === 18 && s0.Qm === 3, '8.7', 'defaults = Fig 8.8 (sells 6, profit $18)', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    // a perfectly discriminating seller earns the area under demand above MC up to Q
    const prof = Q => integ(q => p.a - q - p.c, 0, Q, 200);
    ok(close(argmax(prof, 0, p.a, 800), s.ppdQ, 1e-4), '8.7', 'brute-force PPD output', p);
    ok(close(prof(s.ppdQ), s.ppdPi, 1e-6) && close(s.ppdPi, s.CSc), '8.7', 'PPD profit = competitive TS', p);
    ok(close(p.a - s.ppdQ, p.c), '8.7', 'last unit sells at MC', p);
    ok(fits(D, p.a, p.a), '8.7', 'demand fits the frame', D);
    ok(M.score(p, { Q: s.ppdQ }).total === 100, '8.7', 'perfect scores 100', p);
    ok(M.score(p, { Q: s.Qm }).total === 0, '8.7', 'staying at the monopoly point scores 0', p);
  }
  report('8.7 PPD', N);
})();

/* 8.8 block pricing */
(function () {
  const M = W.blocks, d = M.defaults(), s0 = M.solve(d);
  ok(s0.q.join() === '1.5,3,4.5' && s0.prices.join() === '8.5,7,5.5' && s0.pi === 13.5 && s0.cs === 3.375 && s0.dwl === 1.125, '8.8', 'defaults n = 3 on the benchmark (MC $4)', s0);
  const n1 = M.solve({ a: 10, c: 4, n: 1 });
  ok(n1.q[0] === 3 && n1.prices[0] === 7 && n1.pi === 9 && n1.dwl === 4.5, '8.8', 'n = 1 is the plain monopoly (Example 8.5)', n1);
  for (let n = 1; n <= 10; n++) { const s = M.solve({ a: 10, c: 4, n: n }); ok(close(s.dwl, 18 / ((n + 1) * (n + 1))) && close(s.pi, 18 * n / (n + 1)), '8.8', 'formulas DWL = 18/(n+1)^2, profit = 18n/(n+1)', { n: n }); }
  for (let i = 0; i < Nh; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    // brute force: coordinate ascent on the block ends, from a deliberately bad start
    const prof = qs => M.outcome(p, qs).pi;
    let qs = M.start(p).slice();
    for (let it = 0; it < 60; it++) for (let k = 0; k < p.n; k++) {
      const lo = k ? qs[k - 1] : 0, hi = k < p.n - 1 ? qs[k + 1] : p.a;
      qs[k] = argmax(x => { const t = qs.slice(); t[k] = x; return prof(t); }, lo, hi, 200);
    }
    ok(qs.every((q, k) => close(q, s.q[k], 1e-3)), '8.8', 'brute-force block ends = i Q*/(n+1)', { p: p, qs: qs });
    const o = M.outcome(p, s.q);
    ok(close(o.pi, s.pi) && close(o.cs, s.cs) && close(o.dwl, s.dwl) && close(o.pi + o.cs + o.dwl, s.TS), '8.8', 'profit, CS, DWL add up to TS', p);
    ok(s.prices.every((P, k) => close(P, p.a - s.q[k]) && P > p.c), '8.8', 'each block priced at its last buyer\'s WTP, above MC', p);
    ok(fits(D, p.a, p.a), '8.8', 'demand fits the frame', D);
    ok(s.q.every(q => W.util.isMult(q, 0.25)), '8.8', 'answers on the 0.25 handle grid', p);
    ok(M.score(p, { q: s.q.slice() }).total === 100, '8.8', 'perfect scores 100', p);
    ok(M.score(p, { q: M.start(p) }).total < 30, '8.8', 'untouched start scores low', p);
  }
  report('8.8 blocks', Nh);
})();

/* 8.9 market separation */
(function () {
  const M = W.separate, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Q1 === 40 && s0.P1 === 60 && s0.Q2 === 30 && s0.P2 === 35 && s0.pi === 2050 && close(s0.uP, 130 / 3) && close(s0.uPi, 4900 / 3) && close(s0.gain, 2050 - 4900 / 3) && s0.uQ1 + s0.uQ2 === 70 && close(s0.TS, 3075) && close(s0.uTS, 9850 / 3) && close(s0.dTS, -625 / 3), '8.9', 'defaults = Examples 8.6, 8.7 and Table 8.3 (TS falls by $208.33)', s0);
  ok(close(s0.e1, -1.5) && close(s0.e2, -7 / 3), '8.9', 'e_d -1.5 and -2.33 at the prices', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const p1 = P => (P - p.c) * M.q1(p, P), p2 = P => (P - p.c) * M.q2(p, P), pu = P => (P - p.c) * (M.q1(p, P) + M.q2(p, P));
    ok(close(argmax(p1, p.c, p.a1), s.P1, 1e-5) && close(argmax(p2, p.c, p.a2), s.P2, 1e-5), '8.9', 'brute-force price in each market', p);
    ok(close(argmax(pu, p.c, p.a1, 20000), s.uP, 1e-4) && close(pu(s.uP), s.uPi, 1e-6), '8.9', 'brute-force uniform price', p);
    ok(s.gain > 0 && s.P1 > s.P2, '8.9', 'discrimination pays; group 1 pays more', p);
    { const csu = integ(q => p.a1 - q - s.uP, 0, s.uQ1) + integ(q => p.a2 - q / 2 - s.uP, 0, s.uQ2), csd = integ(q => p.a1 - q - s.P1, 0, s.Q1) + integ(q => p.a2 - q / 2 - s.P2, 0, s.Q2);
      ok(close(csu + s.uPi, s.uTS, 1e-6) && close(csd + s.pi, s.TS, 1e-6), '8.9', 'total surplus by integration', p); }
    // MR1 = MR2 = MC at the chosen quantities (numerical MR)
    const h = 1e-5, TR1 = Q => (p.a1 - Q) * Q, TR2 = Q => (p.a2 - Q / 2) * Q;
    ok(close((TR1(s.Q1 + h) - TR1(s.Q1 - h)) / (2 * h), p.c, 1e-5) && close((TR2(s.Q2 + h) - TR2(s.Q2 - h)) / (2 * h), p.c, 1e-5), '8.9', 'MR1 = MR2 = MC', p);
    // the less elastic market (smaller |e|) has the higher price; Lerner = -1/e
    ok(Math.abs(s.e1) < Math.abs(s.e2) && close(s.L1, -1 / s.e1, 1e-9) && close(s.L2, -1 / s.e2, 1e-9), '8.9', 'Lerner = -1/e; less elastic pays more', p);
    ok(fits(D, Math.max(p.a1, 2 * p.a2), p.a1), '8.9', 'both demands fit the frame', D);
    ok(M.score(p, { P1: s.P1, P2: s.P2, m1: true, m2: true }).total === 100, '8.9', 'perfect scores 100', p);
    ok(M.score(p, { P1: s.start, P2: s.start, m1: true, m2: true }).total < 60, '8.9', 'one uniform price scores low', p);
  }
  report('8.9 separate', N);
})();

/* Pullable iso-profit curves (rule 3) on 8.5 and 8.9: the tangent level is the brute-force best
 * profit on demand, the start level cuts demand (two crossings, so it gives nothing away), and the
 * range reaches well past the tangent level on both sides. */
(function () {
  // highest (P - c) q(P) - F over prices on a fine grid, q(P) = (A - P) / b
  const best = (A, b, c, F) => { let m = -Infinity; for (let i = 0; i <= 20000; i++) { const P = c + (A - c) * i / 20000; m = Math.max(m, (P - c) * (A - P) / b - F); } return m; };
  // number of crossings of P = c + (L + F)/Q with P = A - bQ, Q > 0, counted on a grid
  const cuts = (A, b, c, F, L) => { let n = 0, prev = null; for (let i = 1; i <= 40000; i++) { const Q = (A / b) * i / 40000, d = (A - b * Q) - (c + (L + F) / Q), s = d > 0; if (prev !== null && s !== prev) n++; prev = s; } return n; };
  const chk = (fig, o, top, cutList, p) => {
    ok(close(o.top, top, 1e-3 * Math.max(1, Math.abs(top))), fig, 'pull: tangent level = brute-force best profit', p);
    ok(o.lo < o.start && o.start < o.top && o.hi > o.top + 0.3 * Math.abs(o.top) && o.top - o.lo > 0.3 * Math.abs(o.top), fig, 'pull: start inside, range wide on both sides', o);
    ok(W.util.isMult(o.start, o.step) && o.step > 0 && (o.hi - o.lo) / o.step <= 1200, fig, 'pull: start on the grid, a usable number of steps', o);
    ok(cutList.every(n => n === 2), fig, 'pull: the start curve cuts demand twice', p);
  };
  for (let i = 0; i < Nh; i++) {
    let p = i ? W.compare.random(rng) : W.compare.defaults(), o = W.compare.pull(p);
    chk('8.5', o, best(p.a, 1, p.c, 0), [cuts(p.a, 1, p.c, 0, o.start)], p);
    p = i ? W.separate.random(rng) : W.separate.defaults(); o = W.separate.pull(p);
    const b1 = best(p.a1, 1, p.c, 0), b2 = best(p.a2, 0.5, p.c, 0);
    chk('8.9', o, Math.max(b1, b2), [cuts(p.a1, 1, p.c, 0, o.start), cuts(p.a2, 0.5, p.c, 0, o.start)], p);
    ok(o.start < Math.min(b1, b2) && o.lo < Math.min(b1, b2), '8.9', 'pull: both tangent levels inside the range, start below both', p);
  }
  report('pull curves', Nh);
})();

if (fails) { console.log('\n' + fails + ' failures'); process.exit(1); }
console.log('\nall checks pass');
