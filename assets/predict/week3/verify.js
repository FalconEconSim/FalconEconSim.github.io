/* Verifies every Week 3 model against independent numerics, over thousands of random draws.
 * Run: node assets/predict/week3/verify.js [N]   (prints a line per figure, exits 1 on any failure)
 * Independent checks: brute-force utility maximization on the budget line, brute-force expenditure
 * minimization on the original curve (the compensated bundle C), numerical tangency slopes,
 * SE + IE = TE, budget identities, demand-shift directions, scenario answer keys, frame fit,
 * perfect guesses score 100, defaults equal week3-viz.html and the films. Float tolerance 1e-6
 * unless a check says otherwise. */
'use strict';
const W = require('./models.js');
const N = +process.argv[2] || 20000;
let rngState = 4242;
function rng() { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; }
let fails = 0; const kinds = {};
function ok(cond, fig, msg, p) { if (!cond) { fails++; const k = fig + ' ' + msg; kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('FAIL', k, JSON.stringify(p)); } }
const close = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
const cdU = (a, x, y) => Math.pow(x, a) * Math.pow(y, 1 - a);
// brute force: best Cobb-Douglas bundle on a budget line, scanning dollars on X
function bruteCD(a, I, Px, Py) {
  let best = -1, bx = 0;
  for (let i = 1; i < 8000; i++) { const s = I * i / 8000, x = s / Px, y = (I - s) / Py, u = cdU(a, x, y); if (u > best) { best = u; bx = x; } }
  return bx;
}
function report(name, n) { console.log((fails ? 'checked ' : 'ok      ') + name.padEnd(12) + n + ' draws'); }

/* 3.1 */
(function () {
  const M = W.derive, d = M.defaults(), s0 = M.solve(d);
  ok(s0.X0 === 15 && s0.X1 === 30 && s0.Ys === 10, '3.1', 'defaults (textbook 3.2): $2 -> 15, $1 -> 30, Y* = 10', s0);
  ok([3, 2, 1].map(P => M.xAt(d, P)).join() === '10,15,30', '3.1', 'textbook Fig 3.1 table: $3, $2, $1 -> 10, 15, 30', {});
  ok(M.xAt(d, 4) === 7.5, '3.1', 'textbook CYU 3.2 Q4: $4 -> 7.5', {});
  ok([6, 4, 2, 1].map(P => M.xAt(d, P)).join() === '5,7.5,15,30', '3.1', 'film steps 6,4,2,1 -> 5,7.5,15,30 (same curve X = 30 / P)', {});
  for (let i = 0; i < N / 4; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    ok(close(bruteCD(p.a, p.I, p.P1, p.Py), s.X1, 0.004 * s.xI1), '3.1', 'brute-force optimum at new price', p);
    ok(close(bruteCD(p.a, p.I, p.P0, p.Py), s.X0, 0.004 * s.xI0), '3.1', 'brute-force optimum at old price', p);
    ok(close(p.P1 * s.X1 + p.Py * s.Ys, p.I) && close(p.P0 * s.X0 + p.Py * s.Ys, p.I), '3.1', 'optima on their budget lines', p);
    const h = 1e-5, sl = (M.ic(p, s.U1, s.X1 + h) - M.ic(p, s.U1, s.X1 - h)) / (2 * h);
    ok(close(-sl, p.P1 / p.Py, 1e-4), '3.1', 'tangency at the new optimum', p);
    ok(close(s.X1 * p.P1, s.k) && close(s.X0 * p.P0, s.k), '3.1', 'both points on D: X = k / P', p);
    ok(Math.sign(s.X1 - s.X0) === -Math.sign(p.P1 - p.P0), '3.1', 'law of demand', p);
    ok(s.X1 <= 0.8 * D.X && s.X0 <= 0.8 * D.X && s.Ys <= 0.8 * D.Yt && Math.max(p.P0, p.P1) <= 0.85 * D.P, '3.1', 'fits both panels', p);
    ok(D.X / D.xs <= 8 && Number.isInteger(D.X / D.xs) && D.Yt / D.yts <= 5, '3.1', 'ticks', D);
    // background ICs bracket the new optimum: 1.22 x U1 never reaches the new line, 0.82 x U1 cuts it
    let minHi = Infinity, minLo = Infinity;
    for (let x = s.xI1 * 0.001; x < s.xI1; x += s.xI1 / 2000) { const yl = (p.I - p.P1 * x) / p.Py; minHi = Math.min(minHi, M.ic(p, s.U1 * 1.22, x) - yl); minLo = Math.min(minLo, M.ic(p, s.U1 * 0.82, x) - yl); }
    ok(minHi > 0 && minLo < 0, '3.1', 'background ICs either side of the optimum', p);
    ok(M.score(p, { opt: { x: s.X1, y: s.Ys }, dem: { x: s.X1, p: p.P1 } }).total === 100, '3.1', 'perfect scores 100', p);
    ok(M.score(p, { opt: { x: s.X0, y: s.Ys }, dem: { x: s.X0, p: p.P0 } }).total < 70, '3.1', 'staying at A scores under 70', p);
  }
  report('3.1 derive', N / 4);
})();

/* 3.2 */
(function () {
  const M = W.slutsky, d = M.defaults(), s0 = M.solve(d);
  ok(s0.XA === 15 && s0.YA === 10 && s0.XB === 30 && s0.YB === 10 && close(s0.XC, Math.sqrt(450), 1e-9) && close(s0.YC, Math.sqrt(450) / 3, 1e-9), '3.2', 'Example 3.2: A (15,10), C = (sqrt 450, sqrt 450 / 3), B (30,10)', s0);
  ok(s0.XC.toFixed(2) === '21.21' && s0.YC.toFixed(2) === '7.07', '3.2', 'Example 3.2: C = (21.21, 7.07)', s0);
  ok(s0.SE.toFixed(2) === '6.21' && s0.IE.toFixed(2) === '8.79' && close(s0.TE, 15), '3.2', 'Example 3.2: SE +6.21, IE +8.79, TE +15', s0);
  ok(s0.Mc.toFixed(2) === '42.43' && (60 - s0.Mc).toFixed(2) === '17.57', '3.2', 'Section 3.5.1: compensated line X + 3Y = $42.43, worth $17.57', s0);
  ok(close(s0.XA * s0.YA, 150) && close(s0.XC * s0.YC, 150, 1e-9), '3.2', 'Example 3.2: staying on U1 means XY = 150', s0);
  ok(M.valid(d), '3.2', 'defaults pass the random-round rules (frame, sizes)', d);
  ok(W.derive.valid(W.derive.defaults()), '3.1', 'defaults pass the random-round rules (frame, sizes)', {});
  // the practice page's formula (a = 0.5 only): XC = XA sqrt(PxOld / PxNew), YC = XC PxNew / Py
  for (let P = 1.25; P <= 6; P += 0.25) { const p = Object.assign({}, d, { P1: P }), s = M.solve(p); ok(close(s.XC, s.XA * Math.sqrt(2 / P)) && close(s.YC, s.XC * P / 3), '3.2', 'matches X_C = X_A sqrt(P_old / P_new) over the explore range', p); }
  for (let i = 0; i < N / 4; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p).X;
    // C by brute force: the cheapest bundle on U1 at the new prices
    let best = Infinity, bx = 0;
    for (let k = 1; k < 20000; k++) { const x = 4 * D * k / 20000, y = M.ic(p, s.UA, x), e = p.P1 * x + p.Py * y; if (e < best) { best = e; bx = x; } }
    ok(close(bx, s.XC, 0.002 * D) && close(best, s.Mc, 1e-3 * s.Mc), '3.2', 'brute-force expenditure minimum is C', p);
    ok(close(cdU(p.a, s.XC, s.YC), s.UA, 1e-9 * s.UA), '3.2', 'C is on the original curve U1', p);
    const h = 1e-5, sl = (M.ic(p, s.UA, s.XC + h) - M.ic(p, s.UA, s.XC - h)) / (2 * h);
    ok(close(-sl, p.P1 / p.Py, 1e-4), '3.2', 'compensated line tangent to U1 at C (new slope)', p);
    ok(close(bruteCD(p.a, p.I, p.P1, p.Py), s.XB, 0.004 * s.xIB), '3.2', 'brute-force B', p);
    ok(close(s.SE + s.IE, s.TE, 1e-9), '3.2', 'SE + IE = TE', p);
    ok(Math.sign(s.SE) === -Math.sign(p.P1 - p.P0), '3.2', 'SE opposite to the price change', p);
    ok(Math.sign(s.IE) === Math.sign(s.TE), '3.2', 'IE same sign as TE (normal good)', p);
    ok(Math.max(s.XA, s.XB, s.XC, s.YA, s.YC) <= 0.85 * D, '3.2', 'fits frame', p);
    ok(M.score(p, { M: s.Mc, cx: s.XC }).total === 100, '3.2', 'perfect scores 100', p);
    ok(M.score(p, { M: p.I, cx: s.XA }).total < 60, '3.2', 'untouched guess scores low', p);
  }
  report('3.2 slutsky', N / 4);
})();

/* 3.3 */
(function () {
  const M = W.income, d = M.defaults(), s0 = M.solve(d);
  ok(s0.X0 === 15 && s0.Y0 === 10 && s0.X1 === 20 && close(s0.Y1, 40 / 3), '3.3', 'defaults (Maria, Sections 3.3 to 3.4): $60 -> (15, 10), $80 -> (20, 13.33)', s0);
  ok(M.x('normal', 40) === 10 && close(M.y('normal', 40), 20 / 3), '3.3', 'Section 3.3.1: $40 -> (10, 6.67)', {});
  const inf = M.solve({ type: 'inferior', I0: 100, I1: 140 });
  ok(inf.X0 === 20 && close(inf.Y0, 6) && inf.X1 === 10 && close(inf.Y1, 12), '3.3', 'Jordan (Section 3.3.3): $100 -> A (20, 6), $140 -> B (10, 12)', inf);
  ok(close(2 * 20 + 10 * 6, 100) && close(2 * 10 + 10 * 12, 140), '3.3', 'Jordan: bundles cost his budgets', {});
  for (const I of [40, 60, 80]) ok(close(I, 4 * M.x('normal', I)), '3.3', 'Maria Engel curve I = 4X', { I });
  for (const I of [70, 100, 140, 150]) ok(close(I, 180 - 4 * M.x('inferior', I)), '3.3', 'Jordan Engel curve I = 180 - 4Z', { I });
  ok(close(M.y('normal', 60) / M.x('normal', 60), 2 / 3) && close(M.y('normal', 80) / M.x('normal', 80), 2 / 3), '3.3', 'Maria ICC is the ray Y = 2X/3', {});
  const seen = {};
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p), Px = M.pr(p.type).Px, Py = M.pr(p.type).Py;
    seen[p.type + (s.rise ? '+' : '-')] = 1;
    ok(close(Px * s.X1 + Py * s.Y1, p.I1) && close(Px * s.X0 + Py * s.Y0, p.I0), '3.3', 'bundles on their budget lines', p);
    ok(s.Y0 > 0 && s.Y1 > 0 && s.X1 > 0, '3.3', 'bundles affordable and positive', p);
    const h = 1e-3, dx = (M.x(p.type, p.I1 + h) - M.x(p.type, p.I1 - h)) / (2 * h);
    ok(close(dx, s.dxdi, 1e-6), '3.3', 'dX*/dI matches', p);
    ok(Math.sign(s.dX) === Math.sign(p.I1 - p.I0) * (p.type === 'normal' ? 1 : -1), '3.3', 'normal moves with income, inferior against', p);
    ok(close(s.k1 / Px, s.X1) && close(s.k0 / Px, s.X0), '3.3', 'demand curves pass through X* at PX = $2', p);
    if (p.type === 'normal') ok(close(bruteCD(0.5, p.I1, Px, Py), s.X1, 0.004 * p.I1 / Px), '3.3', 'brute-force Cobb-Douglas bundle', p);
    // the drawn IC through B: tangent to the budget line there, never above it nearby (convex, on the line only at B)
    const ic = M.ic(p.type, p.I1), sl = (ic.fn(s.X1 + h) - ic.fn(s.X1 - h)) / (2 * h);
    ok(close(sl, -Px / Py, 1e-5) && close(ic.fn(s.X1), s.Y1, 1e-9), '3.3', 'IC tangent to budget line at B', p);
    let below = false; for (let x = 0.2; x < Math.min(ic.b, p.I1 / Px); x += 0.05) if (ic.fn(x) < (p.I1 - Px * x) / Py - 1e-9) below = true;
    ok(!below, '3.3', 'no affordable bundle beats B on the drawn IC', p);
    ok(Math.max(s.X0, s.X1) <= 0.8 * D.X && Math.max(s.Y0, s.Y1) <= 0.95 * D.Yt && Px <= 0.5 * D.P && Math.max(p.I0, p.I1) <= 0.9 * M.EI, '3.3', 'fits panels (incl. the Engel panel)', p);
    ok(close(Px * s.X1 + Py * M.y(p.type, p.I1), p.I1) && s.Y1 > 0, '3.3', 'Y* positive in the income range', p);
    ok(M.score(p, { x: s.X1, q: s.X1 }).total === 100, '3.3', 'perfect scores 100', p);
    ok(M.score(p, { x: s.X0 - s.dX, q: s.X0 - s.dX }).total === 0, '3.3', 'wrong direction scores 0', p);
  }
  ok(Object.keys(seen).length === 4, '3.3', 'normal/inferior x rise/fall all drawn', seen);
  report('3.3 income', N);
})();

/* 3.4 */
(function () {
  const M = W.drill, S = M.SCEN;
  ok(S.length === 25, '3.4', 'all 25 page scenarios', {});
  // the page's answer key, in its order
  const key = 'm s s s m s s m s m s s m s s m s s s s m s s m s'.split(' ');
  S.forEach((sc, i) => ok((sc.kind === 'movement' ? 'm' : 's') === key[i], '3.4', 'kind matches the page answer #' + i, sc));
  S.forEach((sc, i) => {
    const p = { i }, s = M.solve(p);
    if (sc.kind === 'movement') {
      ok(sc.P0 > 0 && sc.P1 > 0 && sc.P0 <= 11 && sc.P1 <= 11 && s.Q0 > 0 && s.Q1 > 0, '3.4', 'movement inside the frame #' + i, sc);
      ok(close(s.Q1 - s.Q0, -M.B * (sc.P1 - sc.P0)), '3.4', 'movement follows the curve #' + i, s);
      const m = /from \$(\d+(?:\.\d+)?) to \$(\d+(?:\.\d+)?)/.exec(sc.t); ok(m && +m[1] === sc.P0 && +m[2] === sc.P1, '3.4', 'prices match the text #' + i, sc);
      ok(M.score(p, { mode: 'move', P: sc.P1, dq: 0 }).total === 100, '3.4', 'perfect movement 100 #' + i, sc);
      ok(M.score(p, { mode: 'shift', P: s.P0, dq: 5 }).total === 0 && M.score(p, { mode: 'shift', P: s.P0, dq: -5 }).total === 0, '3.4', 'a shift scores 0 #' + i, sc);
      ok(M.score(p, { mode: 'move', P: 2 * sc.P0 - sc.P1, dq: 0 }).total === 60, '3.4', 'wrong direction 60 #' + i, sc);
    } else {
      ok(sc.dir === 1 || sc.dir === -1, '3.4', 'shift has a direction #' + i, sc);
      ok(/right/.test(sc.why) === (sc.dir > 0) && /left/.test(sc.why) === (sc.dir < 0), '3.4', 'direction matches the explanation #' + i, sc);
      ok(M.score(p, { mode: 'shift', P: s.P0, dq: 6 * sc.dir }).total === 100, '3.4', 'perfect shift 100 #' + i, sc);
      ok(M.score(p, { mode: 'move', P: s.P0 + 1, dq: 0 }).total === 0, '3.4', 'a movement scores 0 #' + i, sc);
      ok(s.Q0 + 12 <= M.domain().X && s.Q0 - 6 >= 0, '3.4', 'shifted point in frame #' + i, s);
    }
    ok(/[Ss]hift|[Mm]ovement|moves .*along/.test(sc.why), '3.4', 'explanation names the kind #' + i, sc);
  });
  const seen = {}; let prev = null;
  for (let i = 0; i < N; i++) { const p = M.random(rng, prev); ok(!prev || p.i !== prev.i, '3.4', 'new scenario each round', p); seen[p.i] = 1; prev = p; }
  ok(Object.keys(seen).length === 25, '3.4', 'every scenario reachable', seen);
  report('3.4 drill', N);
})();

/* 3.5 */
(function () {
  const M = W.cross, d = M.defaults(), s0 = M.solve(d);
  ok(close(s0.s0, 0.5) && close(s0.X0, 12.5) && close(s0.s1, 0.62) && close(s0.X1, 15.5), '3.5', 'defaults: s 0.5 -> 0.62, X 12.5 -> 15.5', s0);
  const seen = {};
  for (let i = 0; i < N; i++) {
    const p = i ? M.random(rng) : d, s = M.solve(p), D = M.domain(p);
    seen[p.rel + (p.Py1 > p.Py0 ? '+' : '-')] = 1;
    // page formula: shareX = 0.5 + dir 0.06 (Py - 4), X = shareX I / Px, Y = (I - shareX I) / Py
    const dir = p.rel === 'sub' ? 1 : -1;
    ok(close(s.X1, (0.5 + dir * 0.06 * (p.Py1 - 4)) * p.I / p.Px), '3.5', 'matches week3-viz redrawV5', p);
    ok(close(p.Px * s.X1 + p.Py1 * s.Y1, p.I) && s.Y1 > 0, '3.5', 'bundle exhausts income', p);
    ok(s.dir === dir * Math.sign(p.Py1 - p.Py0), '3.5', 'substitutes shift with PY, complements against', p);
    for (const P of [1, 2.5, 5]) ok(Math.sign(s.k1 / P - s.k0 / P) === s.dir, '3.5', 'shift is the same at every PX', p);
    ok(Math.max(s.X0, s.X1) <= 0.7 * D.X && p.Px <= 0.6 * D.Y, '3.5', 'fits frame', p);
    ok(M.score(p, { x: s.X1 }).total === 100, '3.5', 'perfect scores 100', p);
    ok(M.score(p, { x: 2 * s.X0 - s.X1 }).total === 0, '3.5', 'wrong direction scores 0', p);
  }
  ok(Object.keys(seen).length === 4, '3.5', 'subs/comp x up/down all drawn', seen);
  report('3.5 cross', N);
})();

/* Pullable level curves (SWITCHOVER rule 3): the settings figs.js uses for 3.1 and 3.3. The start level
 * must cut the budget line (inside, so it does not show the answer), the range must hold the tangent level
 * with room on both sides, and in 3.3 the family must be nested with its level = least cost to reach it. */
(function () {
  const cuts = (fn, line, X) => { for (let i = 1; i < 2000; i++) { const x = X * i / 2000, y = fn(x); if (isFinite(y) && y < line(x) - 1e-9 && line(x) > 0) return true; } return false; };
  const misses = (fn, line, X) => { for (let i = 1; i < 2000; i++) { const x = X * i / 2000, y = fn(x); if (isFinite(y) && line(x) > 0 && y < line(x) - 1e-9) return false; } return true; };
  let n = 0;
  // 3.1: U range [0.3, 1.9] x U1, start 0.72 U1, curve family = Cobb-Douglas ICs
  { const M = W.derive;
    for (let i = 0; i < N / 10; i++) {
      const p = i ? M.random(rng) : M.defaults(), s = M.solve(p), D = M.domain(p), line = x => (p.I - p.P1 * x) / p.Py;
      ok(cuts(x => M.ic(p, 0.72 * s.U1, x), line, s.xI1), '3.1 pull', 'start level cuts the new budget line', p);
      ok(misses(x => M.ic(p, 1.0001 * s.U1, x), line, s.xI1), '3.1 pull', 'just above U1 misses the line (U1 is the touching level)', p);
      const st = Math.pow(10, Math.floor(Math.log10(s.U1 / 40)));
      ok(st > 0 && (1.9 - 1) * s.U1 >= 10 * st && (1 - 0.3) * s.U1 >= 10 * st, '3.1 pull', 'range spans 10+ steps each side', p);
      n++;
    }
    report('3.1 pull', n); }
  // 3.3: levels L in dollars, range [0.4, 1.8] x I1, start 0.75 I1, step $1
  n = 0;
  { const M = W.income;
    for (let i = 0; i < N / 10; i++) {
      const p = i ? M.random(rng) : M.defaults(), s = M.solve(p), D = M.domain(p), Px = M.pr(p.type).Px, Py = M.pr(p.type).Py, line = x => (p.I1 - Px * x) / Py, X = Math.min(D.X, p.I1 / Px);
      const R = M.pullRange(p.type, p.I1);
      ok(R[0] < Math.round(0.75 * p.I1) && Math.round(0.75 * p.I1) < p.I1 && p.I1 + 20 <= R[1], '3.3 pull', 'range holds the start and 20+ dollars above I1', { p, R });
      const tan = M.icL(p.type, p.I1);
      ok(close(tan(s.X1), s.Y1, 1e-6), '3.3 pull', 'level I1 passes through B', p);
      const h = 1e-5, sl = (tan(s.X1 + h) - tan(s.X1 - h)) / (2 * h);
      ok(close(sl, -Px / Py, 1e-4), '3.3 pull', 'level I1 is tangent to the new line at B', p);
      ok(close(M.need(p.type, s.X1, s.Y1), p.I1, 1e-6), '3.3 pull', 'need() at B = I1', p);
      ok(cuts(M.icL(p.type, Math.round(0.75 * p.I1)), line, X), '3.3 pull', 'start level cuts the new budget line', p);
      ok(misses(M.icL(p.type, p.I1 + 1), line, X), '3.3 pull', 'one dollar above I1 misses the line', p);
      // least cost on a random level = the level; need() inverts icL; nested in L at every x in the frame
      const L = Math.round(R[0] + (R[1] - R[0]) * rng()), fn = M.icL(p.type, L);
      let mc = Infinity; for (let k = 1; k <= 4000; k++) { const x = D.X * 1.4 * k / 4000, y = fn(x); if (isFinite(y)) mc = Math.min(mc, Px * x + Py * y); }
      ok(close(mc, L, 0.002 * L), '3.3 pull', 'cheapest bundle on level L costs L', { p, L, mc });
      const xr = 0.5 + rng() * (D.X - 0.5), yv = fn(xr);
      if (isFinite(yv) && yv > 0) ok(close(M.need(p.type, xr, yv), L, 1e-6), '3.3 pull', 'need() inverts icL', { p, L, xr });
      const fn2 = M.icL(p.type, L + 1);
      for (let k = 1; k <= 50; k++) { const x = D.X * k / 50, a = fn(x), b = fn2(x); if (isFinite(a) && isFinite(b)) ok(b > a, '3.3 pull', 'levels nested (never cross)', { p, L, x }); }
      n++;
    }
    report('3.3 pull', n); }
})();

/* 3.6 The full story: the chapter's three decompositions (Example 3.2, Section 3.6.2, Section 3.7) */
(function () {
  const M = W.full, want = { normal: ['6.21', '8.79', '15.00'], inferior: ['24.90', '-6.10', '18.80'], giffen: ['5.00', '-7.00', '-2.00'] };
  let prev = null; const seen = {};
  for (let i = 0; i < 6; i++) { const p = M.random(rng, prev); ok(!prev || p.c !== prev.c, '3.6', 'new case each round', p); seen[p.c] = 1; prev = p; }
  ok(Object.keys(seen).length === 3 && M.defaults().c === 'normal', '3.6', 'all three cases reachable, Maria first', seen);
  for (const c of M.CASES) {
    const p = { c }, s = M.solve(p), k = s.k, D = M.domain(p), h = 1e-5;
    ok([s.SE, s.IE, s.TE].map(v => v.toFixed(2)).join() === want[c].join(), '3.6', c + ': SE, IE, total as in the chapter', { c, SE: s.SE, IE: s.IE, TE: s.TE });
    ok(close(s.SE + s.IE, s.TE, 1e-9) && s.SE > 0, '3.6', c + ': SE + IE = total, SE positive for a price fall', { c });
    ok(s.type === c, '3.6', c + ': sign pattern classifies the good', { c, type: s.type });
    const line = (P, M0) => x => (M0 - P * x) / k.Py;
    ok(close(k.P0 * k.A[0] + k.Py * k.A[1], k.I, 0.01), '3.6', c + ': A on the old budget line', k.A);
    ok(close(k.P1 * k.B[0] + k.Py * k.B[1], k.I, 0.01), '3.6', c + ': B on the new budget line', k.B);
    ok(close(k.P1 * k.C[0] + k.Py * k.C[1], k.Mc, 0.01), '3.6', c + ': C on the compensated line', k.C);
    const sl = (fn, x) => (fn(x + h) - fn(x - h)) / (2 * h);
    ok(close(s.u1(k.A[0]), k.A[1], 1e-9) && close(sl(s.u1, k.A[0]), -k.P0 / k.Py, 1e-4), '3.6', c + ': U1 through A, tangent to the old line', { c, sl: sl(s.u1, k.A[0]) });
    ok(close(s.u1(k.C[0]), k.C[1], 1e-6) && close(sl(s.u1, k.C[0]), -k.P1 / k.Py, 1e-4), '3.6', c + ': U1 through C, tangent to the compensated line', { c, sl: sl(s.u1, k.C[0]) });
    ok(close(s.u2(k.B[0]), k.B[1], 1e-6) && close(sl(s.u2, k.B[0]), -k.P1 / k.Py, 1e-4), '3.6', c + ': U2 through B, tangent to the new line', { c, sl: sl(s.u2, k.B[0]) });
    // convex, downward sloping, U2 above U1 wherever either is in the frame, and each curve on or above its lines
    let conv = true, down = true, nest = true, above = true;
    for (let x = 0.5; x < D.X; x += 0.25) {
      const a = s.u1(x), b = s.u2(x);
      if (s.u1(x - 0.25) + s.u1(x + 0.25) - 2 * a < -1e-9 || s.u2(x - 0.25) + s.u2(x + 0.25) - 2 * b < -1e-9) conv = false;
      if (sl(s.u1, x) >= 0 || sl(s.u2, x) >= 0) down = false;
      if ((a <= D.Y || b <= D.Y) && (a >= 0 || b >= 0) && b <= a) nest = false;
      if (a < line(k.P0, k.I)(x) - 1e-9 || a < line(k.P1, k.Mc)(x) - 1e-6 || b < line(k.P1, k.I)(x) - 1e-6) above = false;
    }
    ok(conv && down, '3.6', c + ': curves convex and downward sloping', { c, conv, down });
    ok(nest, '3.6', c + ': U2 above U1 in the frame (curves never cross)', { c });
    ok(above, '3.6', c + ': no bundle on U1 is cheaper than A (old) or C (compensated), none on U2 cheaper than B', { c });
    ok(Math.max(k.A[0], k.B[0], k.C[0]) <= 0.9 * D.X && Math.max(k.A[1], k.B[1], k.C[1], s.yI) <= D.Y && D.X / D.xs <= 8 && D.Y / D.ys <= 8, '3.6', c + ': fits the frame', { c, D });
  }
  const n = M.solve({ c: 'normal' });
  ok(close(n.k.C[0], W.slutsky.solve(W.slutsky.defaults()).XC, 1e-9) && close(n.k.Mc, W.slutsky.solve(W.slutsky.defaults()).Mc, 1e-9), '3.6', 'Maria matches Fig 3.2 (Example 3.2)', {});
  const j = M.solve({ c: 'inferior' }).k, r = M.solve({ c: 'giffen' }).k;
  ok(j.Mc.toFixed(1) === '69.7' && j.B[1].toFixed(1) === '6.1' && j.C[1].toFixed(1) === '2.5', '3.6', 'Jordan: compensated intercept 69.7, B Y 6.1, C Y 2.5 (Fig 3.6)', j);
  ok(r.P0 * r.A[0] === 48 && r.P0 * r.A[0] / r.I === 0.8 && (r.P0 - r.P1) * r.A[0] === 16, '3.6', 'rice: $48 = 80% of $60, the cut frees $16 (Section 3.7)', r);
  report('3.6 full', 3);
})();

Object.keys(kinds).forEach(k => console.log('  ' + kinds[k] + ' x ' + k));
console.log(fails ? fails + ' FAILURES' : 'all checks passed');
process.exit(fails ? 1 : 0);
