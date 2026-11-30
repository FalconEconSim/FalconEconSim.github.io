/* Draw It, week 5: fixed-proportions isoquants, returns to scale along a ray, the MRTS on an isoquant.
 * Textbook chapter 5 (5.4.2, 5.5, 5.7). Labor L is horizontal and capital K vertical; MRTS = -MP_L/MP_K, negative. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num;
  var PLUM = C.plum, ISO = C.green;
  var AX = { xtitle: 'Labor, L', ytitle: 'Capital, K', xname: 'L', yname: 'K' };
  function co(m) { return m === 1 ? '' : String(m); }
  function fr(v) { var t = { 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }; return t[v] || num(v, 2); }

  /* =====================================================================
     5a  Fixed proportions: tap the corners of two isoquants
     ===================================================================== */
  var t5a = DI.task({
    key: 'w5a', topic: 'Fixed-proportions isoquants', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var m = DI.pick(rng, [1, 2, 3]), n = DI.pick(rng, [1, 2, 3]), q1 = DI.pick(rng, [6, 12]), q2 = q1 * DI.pick(rng, [1.5, 2]);
      if (m === n && m > 1) return null;
      var L2 = q2 / m, K2 = q2 / n;
      if (L2 > 24 || K2 > 24 || q1 / m < 2 || q1 / n < 2) return null;
      return { m: m, n: n, q1: q1, q2: q2 };
    },
    solve: function (p) { return { L1: p.q1 / p.m, K1: p.q1 / p.n, L2: p.q2 / p.m, K2: p.q2 / p.n }; },
    domain: function (p) { var M = Math.max(p.q2 / p.m, p.q2 / p.n) * 1.3; M = Math.ceil(M / 2) * 2; return { X: M, Y: M, xs: M > 20 ? 4 : 2, ys: M > 20 ? 4 : 2 }; },
    question: function (f) { return 'Tap the corner of the isoquant for Q = ' + f.p.q1 + ', then the corner for Q = ' + f.p.q2 + '.'; },
    setup: function (f) { var p = f.p; return 'The firm\'s technology is <b>Q = min(' + co(p.m) + 'L, ' + co(p.n) + 'K)</b>: workers and machines are used in a fixed ratio, and an extra unit of either input alone adds nothing.'; },
    steps: [
      { kind: 'place', key: 'a', snap: 0.5, label: function (f) { return 'Corner for Q = ' + f.p.q1; }, prompt: 'Tap the corner of this isoquant.' },
      { kind: 'place', key: 'b', snap: 0.5, label: function (f) { return 'Corner for Q = ' + f.p.q2; }, prompt: 'Now the corner of the higher isoquant.' }
    ],
    hover: { snap: 0.5 },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans');
      if (f.ghostOn()) { if (g.a) D.ghost(g.a.x, g.a.y, { op: f.gOp() }); if (g.b) D.ghost(g.b.x, g.b.y, { op: f.gOp() }); }
      if (t > 0) {
        D.line(0, 0, S.X, S.X * p.m / p.n, { c: C.soft, w: 2, dash: '4 6', pr: t, reg: false });
        [[s.L1, s.K1, p.q1], [s.L2, s.K2, p.q2]].forEach(function (c) {
          D.path([[c[0], S.Y], [c[0], c[1]], [S.X, c[1]]], { c: ISO, w: 4.5, pr: t });
          D.dot(c[0], c[1], { c: C.ink, r: 8, pr: t });
          if (f.t('lab') > 0) D.near(c[0], c[1], 'Q = ' + c[2] + ' at (' + num(c[0], 2) + ', ' + num(c[1], 2) + ')', { c: C.ink, size: S.ss, op: f.t('lab'), d: 16, ring: 120 });
        });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var k1 = g.a ? DI.pxScore(DI.pxDist(S, g.a.x, g.a.y, s.L1, s.K1), 12, 50) : 0, k2 = g.b ? DI.pxScore(DI.pxDist(S, g.b.x, g.b.y, s.L2, s.K2), 12, 50) : 0;
      var swapped = g.a && Math.abs(g.a.x - s.K1) < 0.6 && Math.abs(g.a.y - s.L1) < 0.6 && p.m !== p.n;
      var msg = k1 > 0.8 && k2 > 0.8 ? 'Both corners are right, and both lie on the same ray from the origin.' : swapped ? 'You swapped L and K. With Q = min(' + co(p.m) + 'L, ' + co(p.n) + 'K), making Q needs L = Q/' + p.m + ' and K = Q/' + p.n + '.' : 'The corner is the cheapest bundle that makes exactly that Q: both terms of the min equal Q, so ' + co(p.m) + 'L = Q and ' + co(p.n) + 'K = Q.';
      return {
        total: 50 * k1 + 50 * k2, msg: msg,
        rows: [['Q = ' + p.q1, g.a ? '(' + num(g.a.x, 1) + ', ' + num(g.a.y, 1) + ')' : '-', '(' + num(s.L1, 2) + ', ' + num(s.K1, 2) + ')'], ['Q = ' + p.q2, g.b ? '(' + num(g.b.x, 1) + ', ' + num(g.b.y, 1) + ')' : '-', '(' + num(s.L2, 2) + ', ' + num(s.K2, 2) + ')']],
        why: 'With Q = min(' + co(p.m) + 'L, ' + co(p.n) + 'K) the isoquant is L-shaped. Its corner has ' + co(p.m) + 'L = ' + co(p.n) + 'K = Q, so for Q = ' + p.q1 + ' it is L = ' + num(s.L1, 2) + ', K = ' + num(s.K1, 2) + ', and for Q = ' + p.q2 + ' it is L = ' + num(s.L2, 2) + ', K = ' + num(s.K2, 2) + '. Every corner sits on the ray K = ' + num(p.m / p.n, 3) + 'L; bundles out on the arms have spare units that add no output.'
      };
    }
  });

  /* =====================================================================
     5b  Returns to scale: where along the ray does output double?
     ===================================================================== */
  var EX5 = [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75], [0.5, 0.25], [0.25, 0.5], [0.75, 0.5], [0.5, 0.75], [0.25, 0.75]];
  var t5b = DI.task({
    key: 'w5b', topic: 'Returns to scale on a ray', axes: AX, aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var e = DI.pick(rng, EX5), L0 = DI.pick(rng, [2, 3, 4]), K0 = DI.pick(rng, [2, 3, 4]);
      var t = Math.pow(2, 1 / (e[0] + e[1]));
      if (Math.max(L0, K0) * t > 17) return null;
      if (Math.abs(t - 2) > 0.01 && Math.abs(t - 2) * Math.hypot(L0, K0) < 1.5) return null;   // doubling the inputs must land visibly off the answer
      return { a: e[0], b: e[1], L0: L0, K0: K0 };
    },
    solve: function (p) { var r = p.a + p.b, t = Math.pow(2, 1 / r), Q0 = Math.pow(p.L0, p.a) * Math.pow(p.K0, p.b); return { r: r, t: t, Q0: Q0, L1: p.L0 * t, K1: p.K0 * t }; },
    domain: function () { return { X: 18, Y: 18, xs: 2, ys: 2 }; },
    question: 'Tap the point on the ray where output is twice what it is at A.',
    setup: function (f) { var p = f.p, s = f.sol; return 'The technology is <b>Q = L<sup>' + fr(p.a) + '</sup>K<sup>' + fr(p.b) + '</sup></b>. Bundle A = (' + p.L0 + ', ' + p.K0 + ') makes Q = ' + num(s.Q0, 3) + ' (green isoquant). The dashed ray scales both inputs by the same factor.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.05, label: 'Where output doubles', prompt: 'Tap a point on the dashed ray.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      var iso = function (Q) { return function (L) { return L > 0 ? Math.pow(Q / Math.pow(L, p.a), 1 / p.b) : Infinity; }; };
      D.line(0, 0, S.X, S.X * p.K0 / p.L0, { c: C.soft, w: 2.5, dash: '6 6', pr: b, reg: false });
      D.fn(iso(s.Q0), 0.05, S.X, { c: ISO, w: 4.5, pr: b });
      D.dot(p.L0, p.K0, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) D.near(p.L0, p.K0, 'A', { c: C.ink, size: S.fs, d: 16, ring: 60 });
      DI.tapGhost(f, D);
      if (t > 0) {
        D.fn(iso(2 * s.Q0), 0.05, S.X, { c: ISO, w: 4.5, pr: t, dash: '10 6' });
        D.dot(s.L1, s.K1, { c: C.ink, r: 8, pr: t });
        D.ghost(2 * p.L0, 2 * p.K0, { op: 0.6 * t, r: 7 });
        var l = f.t('lab');
        if (l > 0) {
          D.near(s.L1, s.K1, 'Q = ' + num(2 * s.Q0, 3) + ' at ' + num(s.t, 3) + '×A', { c: C.ink, size: S.ss, op: l, d: 18, ring: 130 });
          if (Math.abs(s.t - 2) > 0.05) D.near(2 * p.L0, 2 * p.K0, '2×A', { c: C.soft, size: S.ss, op: l, d: 14, ring: 60 });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, s.L1, s.K1) : 1e9, k = DI.pxScore(d, 10, 35);
      var kind = s.r > 1.001 ? 'increasing' : s.r < 0.999 ? 'decreasing' : 'constant';
      var atDouble = g && DI.pxDist(S, g.x, g.y, 2 * p.L0, 2 * p.K0) < 14;
      var msg = k > 0.8 ? 'Right: this is ' + kind + ' returns to scale.' : atDouble && kind !== 'constant' ? 'Doubling both inputs does not double output here: the exponents add to ' + num(s.r, 2) + ', so this is ' + kind + ' returns to scale and output ' + (s.r > 1 ? 'more than doubles' : 'less than doubles') + '.' : 'Scale both inputs by t: output scales by t<sup>' + num(s.r, 2) + '</sup>. Set that equal to 2.';
      return {
        total: 100 * k, msg: msg,
        rows: [['Scale factor t', g ? num(g.x / p.L0, 2) : '-', num(s.t, 3)], ['Returns to scale', '', kind]],
        why: 'Multiply both inputs by t: Q = (tL)<sup>' + fr(p.a) + '</sup>(tK)<sup>' + fr(p.b) + '</sup> = t<sup>' + num(s.r, 2) + '</sup> &times; L<sup>' + fr(p.a) + '</sup>K<sup>' + fr(p.b) + '</sup>. The exponents add to ' + num(s.r, 2) + ', so this is <b>' + kind + '</b> returns to scale. Output doubles when t<sup>' + num(s.r, 2) + '</sup> = 2, at t = 2<sup>1/' + num(s.r, 2) + '</sup> = ' + num(s.t, 3) + ': the bundle (' + num(s.L1, 2) + ', ' + num(s.K1, 2) + ').'
      };
    }
  });

  /* =====================================================================
     5c  Where on the isoquant is the MRTS equal to -k?   Q = L^1/2 K^1/2, MRTS = -K/L
     ===================================================================== */
  var KS = [[1, 4], [1, 1], [4, 1], [4, 9], [9, 4], [1, 9], [9, 1]];
  var t5c = DI.task({
    key: 'w5c', topic: 'MRTS on an isoquant', axes: AX, aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var kk = DI.pick(rng, KS), k = kk[0] / kk[1], L0 = DI.ri(rng, 1, 12), K0 = L0 * k;
      if (K0 !== Math.round(K0) || K0 < 1 || K0 > 13 || L0 > 13) return null;
      var Q = Math.sqrt(L0 * K0);
      if (Q !== Math.round(Q) || Q < 3 || Q > 7) return null;
      return { kn: kk[0], kd: kk[1], L0: L0, K0: K0, Q: Q };
    },
    solve: function (p) { return { k: p.kn / p.kd }; },
    domain: function () { return { X: 16, Y: 16, xs: 2, ys: 2 }; },
    question: function (f) { var p = f.p; return 'Tap the bundle on this isoquant where the MRTS is ' + (p.kn === p.kd ? '-1' : '-' + (p.kd === 1 ? p.kn : p.kn + '/' + p.kd)) + '.'; },
    setup: function (f) { var p = f.p; return 'The technology is <b>Q = L<sup>1/2</sup>K<sup>1/2</sup></b>, so <span style="white-space:nowrap">MP<sub>L</sub> = &frac12;L<sup>-1/2</sup>K<sup>1/2</sup></span> and <span style="white-space:nowrap">MP<sub>K</sub> = &frac12;L<sup>1/2</sup>K<sup>-1/2</sup></span>. The curve is the isoquant Q = ' + p.Q + ' (LK = ' + p.Q * p.Q + '). The MRTS is its slope.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.1, label: 'The bundle with that MRTS', prompt: 'Tap the point on the isoquant.' }],
    hover: { snap: 0.5 },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), q2 = p.Q * p.Q;
      var iso = function (L) { return L > 0 ? q2 / L : Infinity; };
      D.fn(iso, q2 / S.Y, S.X, { c: ISO, w: 5, pr: b });
      if (b > 0.9) D.curveLabel('Q = ' + p.Q, iso, [0.9, 0.8], { c: C.tGreen, pref: 'aboveOnly' });
      DI.tapGhost(f, D);
      if (t > 0) {
        var x0 = p.L0, y0 = p.K0, m = -s.k, xa = Math.max(0, x0 - 3.5), xb = Math.min(S.X, x0 + 3.5);
        D.line(xa, y0 + m * (xa - x0), xb, y0 + m * (xb - x0), { c: C.ink, w: 3, dash: '7 6', pr: t });
        D.dot(x0, y0, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { D.drop(x0, y0, { op: f.t('lab'), reg: false }); D.near(x0, y0, 'MRTS = ' + num(m, 3) + ' at (' + x0 + ', ' + y0 + ')', { c: C.ink, size: S.ls, op: f.t('lab'), d: 20, ring: 130 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, p.L0, p.K0) : 1e9, k = DI.pxScore(d, 16, 90);
      var mrts = g && g.x > 0 ? -g.y / g.x : null, onIso = g && Math.abs(g.x * g.y - p.Q * p.Q) / (p.Q * p.Q) < 0.12;
      var msg = k > 0.8 ? 'Right: K/L = ' + num(s.k, 3) + ' there.' : !g ? '' : (onIso ? 'On the isoquant, but the MRTS there is -K/L = ' + num(mrts, 2) + '.' : 'That bundle is not on the isoquant.') + (mrts != null && Math.abs(mrts) > s.k ? ' Move down the curve, where it is flatter.' : mrts != null ? ' Move up the curve, where it is steeper.' : '');
      return {
        total: 100 * k, msg: msg,
        rows: [['Bundle (L, K)', g ? '(' + num(g.x, 1) + ', ' + num(g.y, 1) + ')' : '-', '(' + p.L0 + ', ' + p.K0 + ')'], ['MRTS there', mrts == null ? '-' : num(mrts, 2), num(-s.k, 3)]],
        why: 'MRTS = -MP<sub>L</sub>/MP<sub>K</sub> = -K/L for this technology. Setting -K/L = ' + num(-s.k, 3) + ' gives K = ' + num(s.k, 3) + 'L; on the isoquant LK = ' + p.Q * p.Q + ', so L = ' + p.L0 + ' and K = ' + p.K0 + '. Moving down the isoquant, each extra worker replaces fewer machines: diminishing MRTS.'
      };
    }
  });

  DI.week(5, { tasks: [t5a, t5b, t5c] });
})();
