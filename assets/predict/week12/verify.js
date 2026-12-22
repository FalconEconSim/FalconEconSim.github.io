/* Verifies every Week 12 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week12/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: the knife-edge p* by bisection on the mixture p WTP_peach + (1 - p) WTP_lemon,
 * the outcome at p0 by playing out the exit rule (peach owners leave when the offer is below their
 * reserve, buyers then price a pool of lemons only), the Spence separating range by brute-force scan of
 * thresholds against both incentive constraints, frame fit, perfect guesses score 100, untouched
 * starting guesses and the classic mistakes score low, defaults equal week12-viz.html. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 1212;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(14) + n + ' draws'); }

/* 12.1 lemons */
(function () {
  const M = W.lemons, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.ps, 2 / 3, 1e-12) && s0.fn === 2 && s0.fd === 3 && s0.E0 === 1800 && !s0.pool && s0.top === 1200 && s0.lo === 1000 && s0.gainH === 400 && s0.gainL === 200,
    '12.1', 'defaults: p* = 2/3, offer $1,800 at p = 0.5, lemons only at most $1,200', s0);
  ok(M.E(d, 0.75) === 2100 && M.E(d, 0.25) === 1500 && M.solve(Object.assign({}, d, { p0: 0.75 })).pool, '12.1', 'textbook cases p = 0.75 and 0.25', {});
  const Dd = M.domain(d);
  ok(Dd.Y0 === 1000 && Dd.Y0 + Dd.Y === 2600 && Dd.ys === 200, '12.1', 'default frame $1,000 to $2,600 as on the site', Dd);
  // textbook Example 12.1 and Check Your Understanding 1, through the same solver
  ok(close(M.solve({ WL: 1000, WH: 3600, vL: 800, vH: 3000, p0: 0.6 }).ps, 2000 / 2600, 1e-12) && !M.solve({ WL: 1000, WH: 3600, vL: 800, vH: 3000, p0: 0.6 }).pool, '12.1', 'textbook Example 12.1', {});
  ok(close(M.solve({ WL: 700, WH: 2200, vL: 500, vH: 1800, p0: 0.8 }).ps, 1100 / 1500, 1e-12) && M.solve({ WL: 700, WH: 2200, vL: 500, vH: 1800, p0: 0.8 }).pool, '12.1', 'textbook CYU 1', {});
  let pools = 0;
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    if (s.pool) pools++;
    const mix = x => x * p.WH + (1 - x) * p.WL;
    // bisection for mix(p) = vH
    let a = 0, b = 1; for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (mix(m) < p.vH) a = m; else b = m; }
    ok(close(a, s.ps, 1e-9), '12.1', 'p* by bisection', p);
    ok(close(s.fn / s.fd, s.ps, 1e-12) && Number.isInteger(s.fn) && Number.isInteger(s.fd), '12.1', 'p* fraction', p);
    ok(close(M.E(p, p.p0), mix(p.p0)), '12.1', 'E[WTP] is the mixture', p);
    // play out the market at p0: peach owners stay iff the pooled offer covers their reserve
    const offer = mix(p.p0), peachesStay = offer >= p.vH, topPrice = peachesStay ? offer : p.WL;
    ok(s.pool === peachesStay && close(s.top, topPrice), '12.1', 'outcome at p0 by the exit rule', p);
    ok(peachesStay ? offer >= p.vH && offer >= p.vL : p.WL >= p.vL && p.WL < p.vH, '12.1', 'whoever is left still trades', p);
    ok(p.vL < p.WL && p.WL < p.vH && p.vH < p.WH, '12.1', 'gains from trade for both types, and a lemons problem', p);
    ok(Math.abs(p.p0 - s.ps) >= 0.1 - 1e-9, '12.1', 'p0 well away from the knife-edge', p);
    // frame: both ends of E[WTP] and the reserve inside, ticks
    ok(D.Y0 <= p.WL - 100 && D.Y0 + D.Y >= p.WH + 100 && D.Y0 >= 0 && D.Y / D.ys <= 8 && Number.isInteger(D.Y / D.ys) && D.Y0 % D.ys === 0, '12.1', 'frame', D);
    ok(M.score(p, { ps: s.ps, top: s.top }).total === 100, '12.1', 'perfect scores 100', p);
    ok(M.score(p, { ps: Math.round(s.ps * 100) / 100, top: Math.round(s.top / 10) * 10 }).total === 100, '12.1', 'answers reachable on the 0.01 / $10 grid', p);
    const st = M.start(D);
    ok(M.score(p, st).total < 40, '12.1', 'untouched start scores low', Object.assign({ st: st }, p));
    ok(st.top <= D.Y0 + D.Y && st.top > s.top + 0.25 * (p.WH - p.WL), '12.1', 'price handle starts well away', p);
    // the classic mistake: quoting the pooled average when peaches have left
    if (!s.pool) ok(M.score(p, { ps: s.ps, top: offer }).parts[1] === 0, '12.1', 'average offer below p* earns nothing on step 2', p);
  }
  ok(pools > N * 0.2 && pools < N * 0.6, '12.1', 'mix of pooling and separating (' + pools + ')', {});
  report('12.1 lemons', N);
})();

/* 12.2 Spence signaling */
(function () {
  const M = W.spence, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  ok(d.a === 10 && d.b === 30 && s0.lo === 2 && s0.hi === 6 && s0.hiLo === 80 && D0.X === 8 && D0.Y === 120, '12.2', 'chapter defaults: c_H = 10s, c_L = 30s, s* from 2 to 6 years, frame 8 years', Object.assign({ D: D0 }, s0));
  // the chapter's warning: plugging the pooling wage 70 in place of 40 gives the wrong range 1 to 3
  ok((100 - 70) / 30 === 1 && (100 - 70) / 10 === 3 && M.high(d, 2) - d.yL === 40, '12.2', 'pooling-wage mistake gives 1 to 3; high type nets 80 at s* = 2', d);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    // brute force: thresholds where the low type stays out and the high type signals
    let lo = null, hi = null;
    for (let k = 0; k <= 40000; k++) {
      const t = D.X * k / 40000, lowOut = p.yH - p.b * t <= p.yL + 1e-9, highIn = p.yH - p.a * t >= p.yL - 1e-9;
      if (lowOut && highIn) { if (lo == null) lo = t; hi = t; }
    }
    ok(lo != null && close(lo, s.lo, D.X / 40000 + 1e-9) && close(hi, s.hi, D.X / 40000 + 1e-9), '12.2', 'separating range by scan', p);
    ok(close(M.low(p, s.lo), p.yL) && close(M.high(p, s.hi), p.yL), '12.2', 'each edge is where one type is indifferent', p);
    ok(p.b > p.a && s.sep, '12.2', 'single crossing', p);
    ok(M.high(p, s.lo) > p.yL, '12.2', 'high type strictly gains at the least-cost threshold', p);
    ok(Number.isInteger(s.lo) && Number.isInteger(s.hi), '12.2', 'whole-number edges', p);
    ok(s.hi <= 0.82 * D.X && s.lo >= 0.18 * D.X && s.hi <= 8 && p.yH <= 0.95 * D.Y && D.X / D.xs <= 8 && D.Y / D.ys <= 8, '12.2', 'frame (at most 8 years)', D);
    ok(M.score(p, { lo: s.lo, hi: s.hi }).total === 100, '12.2', 'perfect scores 100', p);
    const st = M.start(D);
    ok(M.score(p, st).total < 40, '12.2', 'untouched start scores low', Object.assign({ st: st }, p));
    ok(M.score(p, { lo: s.hi, hi: s.lo }).total < 40, '12.2', 'swapped edges score low', p);
  }
  report('12.2 spence', N);
})();

/* 12.3 moral hazard (Fig 12.4, Table 12.1) */
(function () {
  const M = W.agent, d = M.defaults(), s0 = M.solve(d), D0 = M.domain(d);
  const T = s0.S.map(c => [c.e, c.profit, c.w0, c.pay, c.keep]);
  ok(JSON.stringify(T) === JSON.stringify([[0, 0, 20, 20, -20], [2.5, 50, 7.5, 32.5, 17.5], [5, 100, -30, 70, 30]]), '12.3', 'Fig 12.4 schemes S1 / S2 / S3', T);
  // Table 12.1: effort, profit, effort cost, risk premium, keep with luck, keep without
  const rows = [0, 0.25, 0.5, 0.75, 1].map(b => { const l = M.at(d, b, true), n = M.at(d, b, false); return [b, l.e, l.profit, l.cost, l.rp, l.keep, n.keep]; });
  const want = [[0, 0, 0, 0, 0, -20, -20], [0.25, 1.25, 25, 3.125, 3.125, -1.25, 1.875], [0.5, 2.5, 50, 12.5, 12.5, 5, 17.5], [0.75, 3.75, 75, 28.125, 28.125, -1.25, 26.875], [1, 5, 100, 50, 50, -20, 30]];
  ok(rows.every((r, i) => r.every((v, j) => close(v, want[i][j]))), '12.3', 'Table 12.1 row by row', rows);
  ok(s0.betaLuck === 0.5 && s0.keepLuck === 5 && M.at(d, 0.5, true).w0 === 20, '12.3', 'with luck: beta* = 1/2, keep 5, salary raised to 20', s0);
  ok(M.solve(Object.assign({}, d, { rv: 200 })).betaLuck === 1 / 3, '12.3', 'twice as risk-averse: beta* = 1/3', {});
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    for (const c of s.S) {
      // the CEO's effort by grid search over e, given the contract (salary and share)
      let be = 0, bu = -Infinity; for (let k = 0; k <= 20000; k++) { const e = 2 * s.eFB * k / 20000, u = c.w0 + c.beta * p.k * e - p.m * e * e; if (u > bu) { bu = u; be = e; } }
      ok(close(be, c.e, 2 * s.eFB / 20000 + 1e-9) && close(bu, p.U, 1e-6), '12.3', 'effort by search; participation binds', Object.assign({ beta: c.beta }, p));
      ok(close(c.profit, p.k * c.e) && close(c.keep, c.profit - c.pay), '12.3', 'profit and the shareholders\' take', p);
      ok(c.pay - Y(D) >= 0 && c.pay <= D.Y0 + D.Y && c.profit <= D.X, '12.3', 'dot inside the frame', D);
    }
    // the shareholders' best share by grid search, without and with luck
    let bb = 0, bk = -Infinity, lb = 0, lk = -Infinity;
    for (let k = 0; k <= 1000; k++) { const b = k / 1000, n = M.at(p, b, false).keep, l = M.at(p, b, true).keep; if (n > bk + 1e-12) { bk = n; bb = b; } if (l > lk + 1e-12) { lk = l; lb = b; } }
    ok(bb === 1 && close(bk, s.keepBest), '12.3', 'no luck: the franchise is best', p);
    ok(close(lb, s.betaLuck, 1e-3) && close(lk, s.keepLuck, 1e-3), '12.3', 'with luck: beta* = P1 / (P1 + r sigma^2)', p);
    ok(Math.min(p.U - s.P1 / 2, 0) >= D.Y0 && p.U + s.P1 / 2 <= D.Y0 + D.Y && D.Y / D.ys <= 8 && D.X / D.xs <= 8 && s.P1 <= 0.9 * D.X, '12.3', 'frame', D);
    ok(Number.isInteger(s.S[1].profit) && Number.isInteger(s.S[2].profit), '12.3', 'answers on the whole-number grid', p);
    ok(M.score(p, { a: s.S[1].profit, b: s.S[2].profit }).total === 100, '12.3', 'perfect scores 100', p);
    const st = M.start(D);
    ok(M.score(p, st).total < 40, '12.3', 'untouched start scores low', p);
    ok(M.score(p, { a: s.S[2].profit, b: s.S[2].profit }).total <= 60, '12.3', '"any pay for performance gets full effort" is not close', p);
  }
  report('12.3 agent', N);
  function Y(D) { return D.Y0; }
})();

Object.keys(kinds).forEach(k => console.log('  ' + kinds[k] + ' x ' + k));
console.log(fails ? fails + ' FAILURES' : 'all checks passed');
process.exit(fails ? 1 : 0);
