/* Verifies every Week 4 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week4/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: elasticities by numerical derivatives (dQ/dP x P/Q), arc elasticity by the
 * textbook midpoint formula, revenue peaks by brute-force grid search, consumer surplus by
 * numerical integration under the demand curve, constant-elasticity revenue from actual P x Q,
 * market demand by summing the two demands on a grid, frame fit, perfect guesses score 100,
 * untouched starting guesses score low, defaults equal week4-viz.html. Float tolerance 1e-6. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 4242;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
const Qlin = (a, b, P) => Math.max(0, a - b * P);
// point elasticity by central difference, independent of the closed form -bP/Q
function eNum(qf, P) { const h = 1e-6 * Math.max(1, P); return (qf(P + h) - qf(P - h)) / (2 * h) * P / qf(P); }
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(12) + n + ' draws'); }
function fits(D, a, c) { return a <= 0.97 * D.X && c <= 0.95 * D.Y && D.X / D.xs <= 7 + 1e-9 && Number.isInteger(Math.round(D.X / D.xs * 1e9) / 1e9); }

/* 4.1 point vs arc */
(function () {
  const M = W.arc, d = M.defaults(), s0 = M.solve(d);
  ok(s0.arc.toFixed(2) === '-2.33' && close(s0.arc, -7 / 3, 1e-12) && s0.Pm === 7 && s0.Qm === 30 && s0.e1 === -1.5 && s0.e2 === -4 && s0.Q1 === 40 && s0.Q2 === 20, '4.1', 'Section 4.1.4: $8 -> $6, arc -2.33 at (30, $7); point -4 at A, -1.5 at C', s0);
  ok(d.P2 * s0.Q2 === 160 && d.P1 * s0.Q1 === 240, '4.1', 'Section 4.1.4 revenue check: $160 -> $240', s0);
  ok(((s0.Q1 - s0.Q2) / s0.Q2) / ((d.P1 - d.P2) / d.P2) === -4 && ((s0.Q2 - s0.Q1) / s0.Q1) / ((d.P2 - d.P1) / d.P1) === -1.5, '4.1', 'Section 4.1.4 simple %: -4 from $8, -1.5 from $6', {});
  { const s6 = M.solve({ a: 100, b: 10, P1: 4, P2: 6 }); ok(close(s6.arc, -1, 1e-12) && 4 * s6.Q1 === 240 && 6 * s6.Q2 === 240, '4.1', 'Section 4.1.4: $6 and $4, revenue $240 both, arc exactly -1', s6); }
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), qf = P => Qlin(p.a, p.b, P);
    // textbook midpoint formula, computed from scratch
    const q1 = qf(p.P1), q2 = qf(p.P2), arcE = ((q2 - q1) / ((q1 + q2) / 2)) / ((p.P2 - p.P1) / ((p.P1 + p.P2) / 2));
    ok(close(arcE, s.arc), '4.1', 'arc elasticity = midpoint formula', p);
    ok(close(eNum(qf, s.Pm), s.arc, 1e-5), '4.1', 'point elasticity at the midpoint = arc elasticity', p);
    ok(close(qf(s.Pm), s.Qm), '4.1', 'midpoint lies on the demand line', p);
    ok(close(eNum(qf, p.P1), s.e1, 1e-5) && close(eNum(qf, p.P2), s.e2, 1e-5), '4.1', 'point e at A and B', p);
    ok(fits(D, p.a, s.c), '4.1', 'line fits the frame', D);
    ok(M.score(p, { P: s.Pm }).total === 100, '4.1', 'perfect scores 100', p);
    ok(M.score(p, { P: Math.round(s.Pm * 10) / 10 }).total === 100, '4.1', 'answer reachable on the $0.10 grid', p);
    ok(M.score(p, { P: s.start }).total < 40, '4.1', 'untouched start scores low', p);
    ok(Math.abs(s.e1 - s.arc) > 0.05 || Math.abs(s.e2 - s.arc) > 0.05, '4.1', 'endpoints differ from the arc value', p);
  }
  report('4.1 arc', N);
})();

/* 4.2 heatmap */
(function () {
  const M = W.heat, d = M.defaults(), s0 = M.solve(d);
  ok(s0.Pu === 5 && s0.Qu === 50 && close(s0.Pk, 8) && close(s0.Qk, 20), '4.2', 'defaults: M ($5, 50), |e_d| = 4 at A ($8, 20)', s0);
  ok([[8, 20, -4], [6, 40, -1.5], [5, 50, -1], [2, 80, -0.25]].every(r => W.util.Q(d, r[0]) === r[1] && close(W.util.el(d, r[0]), r[2], 1e-12)), '4.2', 'Fig 4.1 table: A, C, M, B', {});
  ok(close(-0.1 * 500 / 50, -1) && close(-5 * 10 / 25, -2) && close(-5 * 5 / 50, -0.5), '4.2', 'Example 4.1: cents -1; D_B -2 at $10, -0.5 at $5', {});
  ok(close(W.heat.priceFor(d, 2), 100 / 15, 1e-12) && close(W.heat.priceFor(d, 0.5), 10 / 3, 1e-12), '4.2', 'CYU 4.2 Q1: |e_d| = 2 at $6.67, 0.5 at $3.33', {});
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), qf = P => Qlin(p.a, p.b, P);
    ok(close(eNum(qf, s.Pu), -1, 1e-5), '4.2', 'numerical e = -1 at the unit point', p);
    ok(close(eNum(qf, s.Pk), -p.k, 1e-5 * p.k), '4.2', 'numerical e = -k at the target', p);
    ok(close(s.ek, -p.k, 1e-9), '4.2', 'closed form e at target', p);
    // elastic above the midpoint, inelastic below
    ok(Math.abs(eNum(qf, s.Pu * 1.2)) > 1 && Math.abs(eNum(qf, s.Pu * 0.8)) < 1, '4.2', 'elastic above, inelastic below', p);
    ok(fits(D, p.a, s.c), '4.2', 'line fits the frame', D);
    const pt = P => ({ x: qf(P), y: P });
    ok(M.score(p, { u: pt(s.Pu), k: pt(s.Pk) }).total === 100, '4.2', 'perfect scores 100', p);
    ok(M.score(p, { u: pt(Math.round(s.Pu * 10) / 10), k: pt(Math.round(s.Pk * 10) / 10) }).total === 100, '4.2', 'answers reachable on the $0.10 grid', p);
    ok(M.score(p, { u: pt(s.Pk), k: pt(s.Pu) }).total < 60, '4.2', 'swapped answers score low', p);
  }
  report('4.2 heat', N);
})();

/* 4.2 explore-first (and 4.1's C tag): the elasticity shown at every point the slider can reach.
 * The handle snaps to $0.10 between 0.02 and 0.98 of the choke price; at each such price the tag shows
 * Q, e_d (eText) and the region. Checks: the grid ends are on the $0.10 grid, the shown e_d equals the
 * numerical elasticity to its printed decimals, the region agrees with the numerical value, and a shown
 * "-1.00" only ever appears at the unit-elastic midpoint. */
(function () {
  const U = W.util, LINES = new Set();
  for (let i = 0; i < 4000; i++) { const p = i ? W.heat.random(rng) : W.heat.defaults(); LINES.add(p.a + ',' + p.b); }
  [[100, 2], [60, 1], [80, 2], [120, 3], [150, 3], [200, 4], [60, 2], [80, 1], [120, 4], [40, 1], [90, 2], [120, 2], [100, 4], [160, 4]].forEach(l => LINES.add(l.join(',')));
  let pts = 0;
  LINES.forEach(k => {
    const [a, b] = k.split(',').map(Number), p = { a: a, b: b }, c = a / b, qf = P => Qlin(a, b, P);
    const lo = 0.02 * c, hi = 0.98 * c;
    ok(close(Math.round(lo * 10) / 10, lo, 1e-9) && close(Math.round(hi * 10) / 10, hi, 1e-9), '4.2', 'slider ends on the $0.10 grid', p);
    for (let j = Math.round(lo * 10); j <= Math.round(hi * 10); j++) {
      const P = j / 10, e = U.el(p, P), en = eNum(qf, P), t = U.eText(e), dp = (t.split('.')[1] || '').length;
      pts++;
      ok(Math.abs(+t - en) <= 0.5 * Math.pow(10, -dp) + 1e-6, '4.2', 'shown e_d = numerical elasticity', { a, b, P, t, en });
      const z = U.zone(e), zn = Math.abs(en) > 1 + 1e-6 ? 'elastic' : Math.abs(en) < 1 - 1e-6 ? 'inelastic' : 'unit elastic';
      ok(z === zn, '4.2', 'region matches the numerical elasticity', { a, b, P, z, zn });
      ok(Math.abs(Math.abs(+t) - 1) > 1e-12 || z === 'unit elastic', '4.2', 'a shown -1 is unit elastic', { a, b, P, t, z });
      ok((z === 'unit elastic') === close(P, c / 2, 1e-9), '4.2', 'unit elastic only at the midpoint', { a, b, P });
    }
  });
  report('4.2 tags', pts);
})();

/* 4.3 revenue rectangle */
(function () {
  const M = W.revenue, d = M.defaults(), s0 = M.solve(d);
  ok(s0.TR0 === 160 && s0.TRmax === 250 && s0.Ps === 5 && s0.Qs === 50 && s0.dir === -1 && s0.e0 === -4, '4.3', 'defaults: A $8 (TR $160) -> peak at M, $5, $250', s0);
  { const q6 = W.util.Q(d, 6); ok(q6 === 40 && 6 * q6 === 240 && (8 - 6) * 20 === 40 && (q6 - 20) * 6 === 120, '4.3', 'Fig 4.3: $8 -> $6 loses $40, gains $120, TR $160 -> $240', {}); }
  ok(M.valid(d), '4.3', 'defaults pass the random-round rules', d);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), qf = P => Qlin(p.a, p.b, P);
    let best = -1, bp = 0;
    for (let k = 0; k <= 20000; k++) { const P = s.c * k / 20000, tr = P * qf(P); if (tr > best) { best = tr; bp = P; } }
    ok(close(bp, s.Ps, s.c / 10000) && close(best, s.TRmax, 1e-6 * s.TRmax), '4.3', 'brute-force revenue peak', p);
    ok(close(eNum(qf, s.Ps), -1, 1e-5), '4.3', 'unit elastic at the peak', p);
    ok(close(s.TR0, p.P0 * qf(p.P0)), '4.3', 'TR0 = P x Q', p);
    // a small move toward the peak raises revenue; elastic <=> a cut raises revenue
    const h = 0.01, up = (p.P0 + s.dir * h) * qf(p.P0 + s.dir * h) > s.TR0;
    ok(up, '4.3', 'moving toward the peak raises TR', p);
    ok((Math.abs(eNum(qf, p.P0)) > 1) === (s.dir < 0), '4.3', 'elastic <=> cut raises revenue', p);
    ok(fits(D, p.a, s.c), '4.3', 'line fits the frame', D);
    ok(M.score(p, { P: s.Ps }).total === 100, '4.3', 'perfect scores 100', p);
    ok(M.score(p, { P: p.P0 - s.dir * 0.2 * s.c }).total < 30, '4.3', 'wrong direction scores low', p);
    ok(Math.abs(p.P0 - s.Ps) >= 0.2 * s.c - 1e-9, '4.3', 'start is well away from the peak', p);
  }
  report('4.3 revenue', N);
})();

/* 4.4 percentage changes in revenue */
(function () {
  const M = W.pricing, d = M.defaults(), s0 = M.solve(d), seen = {};
  ok(close(s0.dQ, -3) && close(s0.dTR, 6.7, 1e-9) && close(s0.approx, 7), '4.4', 'defaults: gasoline -0.3, +10%: -3%, exact +6.70%, shortcut +7%', s0);
  // Section 4.4.1 check: +2% and -3% give -1.06% exactly (shortcut -1%); Example 4.2: +10% price, -12% revenue -> -20% quantity, e_d -2
  ok(close(100 * (1.02 * 0.97 - 1), -1.06, 1e-9) && close(100 * (0.88 / 1.1 - 1), -20, 1e-9), '4.4', 'Section 4.4.1 and Example 4.2 by the same product rule', {});
  M.IND.forEach(i => ok(Math.abs(i.e) >= i.lo && Math.abs(i.e) <= i.hi && close(Math.abs(i.e), (i.lo + i.hi) / 2, 1e-9), '4.4', 'elasticity at the middle of the chapter range: ' + i.key, i));
  ok(M.IND.map(i => i.key).join() === 'gasoline,cigarettes,electricity,restaurant,airline', '4.4', 'the chapter\'s five goods', {});
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), e = M.ind(p.ind).e; seen[p.ind] = 1;
    // from levels: P 10 -> 10 (1 + dp), Q 100 -> 100 (1 + e dp)
    const P1 = 10 * (1 + p.dp / 100), Q1 = 100 * (1 + e * p.dp / 100);
    ok(close(s.dQ, 100 * (Q1 / 100 - 1), 1e-9) && close(s.dQ / p.dp, e, 1e-12), '4.4', '%dQ = e_d x %dP', p);
    ok(close(s.dTR, 100 * (P1 * Q1 - 1000) / 1000, 1e-9), '4.4', '%dTR from actual P x Q', p);
    ok(close(s.approx, p.dp + s.dQ, 1e-12), '4.4', 'shortcut %dP + %dQ', p);
    ok(Math.sign(s.dTR) === (Math.abs(e) > 1 ? -Math.sign(p.dp) : Math.sign(p.dp)), '4.4', 'revenue direction follows elasticity', p);
    const D = M.domain(p), H = D.Y / 2;
    ok(Math.abs(s.dQ) <= 0.85 * H && Math.abs(s.dTR) <= 0.85 * H && Math.abs(p.dp) <= 0.5 * H + 1e-9, '4.4', 'bars fit the frame with room to guess', Object.assign({ H: H }, p));
    ok(Number.isInteger(H / D.ys) && D.Y / D.ys <= 8, '4.4', 'ticks', D);
    ok(M.score(p, { q: s.dQ, tr: s.dTR }).total === 100, '4.4', 'perfect scores 100', p);
    ok(M.score(p, { q: Math.round(s.dQ * 2) / 2, tr: Math.round(s.dTR * 2) / 2 }).total === 100, '4.4', 'answers reachable on the 0.5 grid', p);
    ok(M.score(p, { q: 0, tr: 0 }).total < 100, '4.4', 'untouched bars are not perfect', p);
  }
  ok(Object.keys(seen).length === 5, '4.4', 'all five goods drawn', seen);
  report('4.4 pricing', N);
})();

/* 4.6 consumer surplus */
(function () {
  const M = W.surplus, d = M.defaults(), s0 = M.solve(d);
  ok(s0.CS0 === 180 && s0.CS1 === 80 && s0.rect === 80 && s0.tri === 20 && s0.area === 100 && s0.TR0 === 240 && s0.TR1 === 240, '4.6', 'Example 4.4: $4 -> $6, CS $180 -> $80 = 80 + 20; revenue $240 both', s0);
  ok(M.CS(d, 5) === 125, '4.6', 'Example 4.3: CS $125 at $5', {});
  ok(close((s0.Phi - s0.Plo) * (s0.Qhi + s0.Qlo) / 2, s0.area), '4.6', 'eq. 4.6: (P_H - P_L)(Q_H + Q_L)/2', s0);
  let rises = 0;
  // CS by midpoint-rule integration of (inverse demand - price) over quantity
  const csNum = (p, P) => { const qmax = Qlin(p.a, p.b, P), n = 4000; let s = 0; for (let k = 0; k < n; k++) { const q = (k + 0.5) * qmax / n; s += ((p.a - q) / p.b - P) * qmax / n; } return s; };
  for (let i = 0; i < N / 4; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p); if (s.rise) rises++;
    ok(close(csNum(p, p.P0), s.CS0, 1e-6 * Math.max(1, s.CS0)) && close(csNum(p, p.P1), s.CS1, 1e-6 * Math.max(1, s.CS1)), '4.6', 'CS by integration', p);
    ok(close(Math.abs(s.CS1 - s.CS0), s.area, 1e-6), '4.6', 'rectangle + triangle = change in CS', p);
    ok((s.CS1 < s.CS0) === s.rise, '4.6', 'a rise loses CS, a fall gains it', p);
    ok(fits(D, p.a, s.c), '4.6', 'line fits the frame', D);
    ok(M.score(p, { xb: s.Qhi, xt: s.Qlo }).total === 100, '4.6', 'perfect scores 100', p);
    ok(M.score(p, { xb: Math.round(s.Qhi * 2) / 2, xt: Math.round(s.Qlo * 2) / 2 }).total === 100, '4.6', 'answer reachable on the 0.5 grid', p);
    const x0 = Math.round(D.X * 0.12);
    ok(M.score(p, { xb: x0, xt: x0 }).total < 40, '4.6', 'untouched handles score low', p);
    ok(M.score(p, { xb: s.Qlo, xt: s.Qlo }).total < 90, '4.6', 'forgetting the triangle is not "spot on"', p);
    // symmetric-difference area against a numerical scan, for a random guess
    const g = { xb: rng() * D.X, xt: rng() * D.X }, h = s.Phi - s.Plo; let num = 0;
    for (let k = 0; k < 2000; k++) { const t = (k + 0.5) / 2000, xg = g.xb + (g.xt - g.xb) * t, xtr = s.Qhi + (s.Qlo - s.Qhi) * t; num += Math.abs(xg - xtr) * h / 2000; }
    ok(close(M.symdiff(p, g), num, 1e-3 * Math.max(1, num)), '4.6', 'shaded-area error matches numerics', Object.assign({ g: g }, p));
  }
  ok(rises > N / 4 * 0.5 && rises < N / 4 * 0.9, '4.6', 'mix of rises and falls (' + rises + ')', {});
  report('4.6 surplus', N / 4);
})();

/* 4.7 surge pricing */
(function () {
  const M = W.surge, d = M.defaults(), s0 = M.solve(d);
  ok(s0.TRn === 150 && s0.Pm === 10 && s0.TRm === 200 && s0.Pb === 15 && s0.TRb === 150 && s0.CSn === 225 && s0.CSb === 25 && s0.Qn === 30, '4.7', 'defaults', s0);
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), qf = P => Qlin(p.a, p.b, P);
    let best = -1, bp = 0, hiOK = 0;
    for (let k = 0; k <= 20000; k++) { const P = s.c * k / 20000, tr = P * qf(P); if (tr > best) { best = tr; bp = P; } if (tr >= s.TRn - 1e-9) hiOK = P; }
    ok(close(bp, s.Pm, s.c / 10000), '4.7', 'brute-force revenue peak', p);
    ok(close(hiOK, s.Pb, s.c / 10000 + 1e-9), '4.7', 'highest fare with revenue >= normal', p);
    ok(close(s.TRb, s.TRn, 1e-9), '4.7', 'revenue back to normal at Pb', p);
    ok(s.CSb < s.CSm && s.CSm < s.CSn, '4.7', 'surplus falls as the fare rises', p);
    ok(fits(D, p.a, s.c), '4.7', 'line fits the frame', D);
    ok(M.score(p, { m: s.Pm, bk: s.Pb }).total === 100, '4.7', 'perfect scores 100', p);
    ok(M.score(p, { m: p.Pn, bk: p.Pn }).total < 40, '4.7', 'untouched start scores low', p);
  }
  report('4.7 surge', N);
})();

/* 4.8 market demand */
(function () {
  const M = W.market, d = M.defaults(), s0 = M.solve(d);
  ok(s0.top === 8 && s0.Pk === 5 && s0.Qk === 3 && s0.Qsum === 18 && s0.bsum === 3 && s0.ah === 8 && s0.bh === 1, '4.8', 'Example 4.5: kink (3, 5); Q_M = 8 - P above, 18 - 3P below', s0);
  ok([[7, 0, 1, 1], [5, 0, 3, 3], [4, 2, 4, 6], [2, 6, 6, 12]].every(r => M.q1(d, r[0]) === r[1] && M.q2(d, r[0]) === r[2] && M.Qm(d, r[0]) === r[3]), '4.8', 'Example 4.5 table', {});
  { const e = M.els(d, 4); ok(e.e1 === -4 && e.e2 === -1 && e.em === -2 && close(e.w1 * e.e1 + e.w2 * e.e2, e.em, 1e-12), '4.8', 'Example 4.5: at $4, -4 and -1 average to -2 = (2/6)(-4) + (4/6)(-1)', e); }
  { const c = M.cs(d, 2), each = M.csEach(d, 2); ok(c.parts.join() === '4.5,9,13.5' && c.total === 27 && each.join() === '9,18' && c.wrong === 36, '4.8', 'Example 4.6: CS at $2 = 4.5 + 9 + 13.5 = $27 = $9 + $18, not $36', c); }
  // ten identical buyers q = 10 - P: market 100 - 10P, same elasticity at each price (Section 4.6 box)
  for (const P of [2, 5, 8]) ok(close(-1 * P / (10 - P), -10 * P / (100 - 10 * P), 1e-12), '4.8', 'flatter, not more elastic: same e_d at $' + P, {});
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    const qm = P => Qlin(p.a1, p.b1, P) + Qlin(p.a2, p.b2, P);
    ok(qm(s.top) === 0 && qm(s.top - 0.01) > 0, '4.8', 'market starts at the higher choke price', p);
    ok(close(qm(0), s.Qsum) && close(qm(s.Pk), s.Qk), '4.8', 'end point and kink by summation', p);
    const h = 1e-4, above = (qm(s.Pk + 2 * h) - qm(s.Pk + h)) / h, below = (qm(s.Pk - h) - qm(s.Pk - 2 * h)) / h;
    ok(close(above, -s.bh, 1e-6) && close(below, -s.bsum, 1e-6), '4.8', 'slopes either side of the kink', p);
    ok(close(s.ah - s.bh * ((s.top + s.Pk) / 2), qm((s.top + s.Pk) / 2)) && close(s.Qsum - s.bsum * s.Pk / 2, qm(s.Pk / 2)), '4.8', 'segment equations match the sum', p);
    ok(s.Qsum <= 0.95 * D.X && s.top <= 0.95 * D.Y && D.X / D.xs <= 7 && D.Y / D.ys <= 7, '4.8', 'fits frame', D);
    ok(M.score(p, { top: s.top, kx: s.Qk, ky: s.Pk, bot: s.Qsum }).total === 100, '4.8', 'perfect scores 100', p);
    for (const P of [0.25 * s.Pk, 0.5 * s.Pk, 0.5 * (s.Pk + s.top)]) {
      const c = M.cs(p, P), each = M.csEach(p, P), e = M.els(p, P);
      ok(close(c.total, each[0] + each[1], 1e-9), '4.8', 'kinked CS shapes = sum of the buyers\' triangles', { p, P });
      let num = 0; for (let k = 0; k < 4000; k++) { const pp = P + (s.top - P) * (k + 0.5) / 4000; num += qm(pp) * (s.top - P) / 4000; }
      ok(close(c.total, num, 1e-3 * Math.max(1, num)), '4.8', 'kinked CS by integration', { p, P });
      const h2 = 1e-6, en = (qm(P + h2) - qm(P - h2)) / (2 * h2) * P / qm(P);
      ok(close(e.em, en, 1e-5) && close((e.e1 == null ? 0 : e.w1 * e.e1) + (e.e2 == null ? 0 : e.w2 * e.e2), e.em, 1e-9), '4.8', 'market e_d numerical and = weighted average', { p, P });
    }
    const st = M.start(D);
    ok(M.score(p, st).total < 45, '4.8', 'untouched handles score low', Object.assign({ st: st }, p));
  }
  report('4.8 market', N);
})();

Object.keys(kinds).forEach(k => console.log('  ' + kinds[k] + ' x ' + k));
console.log(fails ? fails + ' FAILURES' : 'all checks passed');
process.exit(fails ? 1 : 0);
