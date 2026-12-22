/* Draw It, week 6: the cost-minimizing bundle, isocost lines, where SMC cuts AVC and ATC.
 * Textbook chapter 6 (6.2, 6.3, 6.5, 6.6). TC = wL + rK; short-run cost STC = TFC + TVC with the
 * benchmark shape STC = F + aq - bq^2 + q^3 (the chapter's benchmark firm, section 6.6.1, is
 * 64 + 10q - 4q^2 + q^3; Maria's kitchen is q = sqrt(KL) with w = 4, r = 1). */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum, ISO = C.green;
  var AX = { xtitle: 'Labor, L', ytitle: 'Capital, K', xname: 'L', yname: 'K' };

  /* =====================================================================
     6a  The cheapest way to make q: tap the bundle on the isoquant   Q = L^1/2 K^1/2
     ===================================================================== */
  var RAT = [[1, 1], [4, 1], [1, 4], [9, 4], [4, 9], [9, 1], [1, 9]];   // w : r, a square ratio so the answer is whole
  var t6a = DI.task({
    key: 'w6a', topic: 'The cost-minimizing bundle', axes: AX, aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var rt = DI.pick(rng, RAT), m = DI.pick(rng, [1, 2, 3, 5]), w = rt[0] * m, r = rt[1] * m, q = DI.ri(rng, 3, 8);
      var L = q * Math.sqrt(r / w), K = q * Math.sqrt(w / r);
      if (L !== Math.round(L) || K !== Math.round(K) || L > 14 || K > 14 || L < 1 || K < 1 || (L === K && rng() < 0.5)) return null;
      return { w: w, r: r, q: q };
    },
    solve: function (p) { var L = p.q * Math.sqrt(p.r / p.w), K = p.q * Math.sqrt(p.w / p.r); return { L: L, K: K, TC: p.w * L + p.r * K }; },
    domain: function () { return { X: 16, Y: 16, xs: 2, ys: 2 }; },
    question: function (f) { return 'What is the cheapest way to make Q = ' + f.p.q + '? Tap the bundle on the isoquant.'; },
    setup: function (f) { var p = f.p; return 'The technology is <b>Q = L<sup>1/2</sup>K<sup>1/2</sup></b> (so MRTS = -K/L). A worker costs <b>w = ' + money(p.w) + '</b> and a machine <b>r = ' + money(p.r) + '</b>. The curved line (green) is the isoquant Q = ' + p.q + '.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.1, label: 'The cheapest bundle', prompt: 'Tap the bundle on the isoquant.' }],
    hover: { snap: 0.5, value: function (f, x, y) { return 'TC = ' + money(f.p.w * x + f.p.r * y); } },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), q2 = p.q * p.q;
      var iso = function (L) { return L > 0 ? q2 / L : Infinity; };
      D.fn(iso, q2 / S.Y, S.X, { c: ISO, w: 5, pr: b });
      if (b > 0.9) D.curveLabel('Q = ' + p.q, iso, [0.9, 0.8], { c: C.tGreen, pref: 'aboveOnly' });
      DI.tapGhost(f, D);
      if (t > 0) {
        D.line(0, s.TC / p.r, s.TC / p.w, 0, { c: C.ink, w: 3.5, dash: '9 6', pr: t });
        D.dot(s.L, s.K, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { D.drop(s.L, s.K, { op: f.t('lab'), reg: false }); D.near(s.L, s.K, '(' + s.L + ', ' + s.K + '), TC = ' + money(s.TC), { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 140 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, s.L, s.K) : 1e9, k = DI.pxScore(d, 16, 80);
      var cost = g ? p.w * g.x + p.r * g.y : 0, onIso = g && Math.abs(g.x * g.y - p.q * p.q) / (p.q * p.q) < 0.12;
      var msg = k > 0.8 ? 'Right: there the isocost line is tangent to the isoquant.' : !g ? '' : !onIso ? 'That bundle does not make exactly Q = ' + p.q + '. Stay on the isoquant.' :
        // near the answer both costs round to the same dollar ("$30, more than $30": pilot S08), so show cents
        (money(cost) === money(s.TC)
          ? 'On the isoquant and close: it costs $' + cost.toFixed(2) + ', a little more than the cheapest $' + s.TC.toFixed(2) + '. '
          : 'On the isoquant, but it costs ' + money(cost) + ', more than ' + money(s.TC) + '. ') + (g.y / g.x > p.w / p.r ? 'Use more labor and less capital.' : 'Use more capital and less labor.');
      return {
        total: 100 * k, msg: msg,
        rows: [['Bundle (L, K)', g ? '(' + num(g.x, 1) + ', ' + num(g.y, 1) + ')' : '-', '(' + s.L + ', ' + s.K + ')'], ['Cost'].concat(g && money(cost) === money(s.TC) && Math.abs(cost - s.TC) > 0.004 ? ['$' + cost.toFixed(2), '$' + s.TC.toFixed(2)] : [g ? money(cost) : '-', money(s.TC)])],
        why: 'The cheapest bundle is where the isocost line just touches the isoquant: MRTS = -w/r, so K/L = w/r = ' + num(p.w / p.r, 3) + ' and K = ' + num(p.w / p.r, 3) + 'L. On the isoquant LK = ' + p.q * p.q + ', so L = ' + s.L + ' and K = ' + s.K + '. It costs ' + money(p.w) + ' &times; ' + s.L + ' + ' + money(p.r) + ' &times; ' + s.K + ' = ' + money(s.TC) + '. The input that is relatively cheaper is used more.'
      };
    }
  });

  /* =====================================================================
     6b  The wage changes: draw the new isocost line for the same spending
     ===================================================================== */
  var t6b = DI.task({
    key: 'w6b', topic: 'Moving the isocost line', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var TC = DI.pick(rng, [60, 80, 100, 120]), w = DI.pick(rng, [2, 4, 5, 10]), r = DI.pick(rng, [2, 4, 5, 10]);
      var ev = DI.pick(rng, ['w', 'r', 'C']), w1 = w, r1 = r, C1 = TC;
      if (ev === 'w') w1 = DI.pick(rng, [w * 2, w / 2]); else if (ev === 'r') r1 = DI.pick(rng, [r * 2, r / 2]); else C1 = DI.pick(rng, [TC * 1.5, TC / 2]);
      var v = [TC / w, TC / r, C1 / w1, C1 / r1];
      if (v.some(function (x) { return x !== Math.round(x) || x > 60 || x < 5; })) return null;
      return { TC: TC, w: w, r: r, ev: ev, w1: w1, r1: r1, C1: C1 };
    },
    solve: function (p) { return { x0: p.TC / p.w, y0: p.TC / p.r, x1: p.C1 / p.w1, y1: p.C1 / p.r1 }; },
    domain: function (p) { var M = Math.max(p.TC / p.w, p.C1 / p.w1, p.TC / p.r, p.C1 / p.r1) * 1.12, st = M > 40 ? 10 : M > 20 ? 5 : 2; M = Math.ceil(M / st) * st; return { X: M, Y: M, xs: st, ys: st }; },
    question: function (f) {
      var p = f.p;
      if (p.ev === 'C') return 'The firm\'s spending ' + (p.C1 > p.TC ? 'rises' : 'falls') + ' from ' + money(p.TC) + ' to ' + money(p.C1) + '. Drag the ends of the isocost line to the new line.';
      return (p.ev === 'w' ? 'The wage ' : 'The rental rate of capital ') + ((p.ev === 'w' ? p.w1 > p.w : p.r1 > p.r) ? 'rises' : 'falls') + ' from ' + money(p.ev === 'w' ? p.w : p.r) + ' to ' + money(p.ev === 'w' ? p.w1 : p.r1) + '. Drag the ends of the ' + money(p.TC) + ' isocost line to the new line.';
    },
    setup: function (f) { var p = f.p; return 'w = ' + money(p.w) + ', r = ' + money(p.r) + '. The straight line (blue) is every bundle that costs ' + money(p.TC) + ': <b>' + num(p.w) + 'L + ' + num(p.r) + 'K = ' + num(p.TC) + '</b>. Drag the plum ends along the axes; leave an end alone if it does not move.'; },
    steps: [{ kind: 'drag', label: 'The new isocost line', prompt: 'Drag one or both plum ends.', check: function (f) { return f.g.mx || f.g.my || 'Drag at least one end.'; } }],
    initGuess: function (f) { return { x: f.p.TC / f.p.w, y: f.p.TC / f.p.r, mx: false, my: false }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      return [
        DI.axisKnob(f, S, 'x', f.g.x, function (f, X) { f.g.x = clamp(X, 1, f.dom.X); f.g.mx = true; }, { step: 0, active: !f.g.mx && !f.g.my, id: 'ix', tag: function (f) { return 'L = ' + num(f.g.x, 1); } }),
        DI.axisKnob(f, S, 'y', f.g.y, function (f, Y) { f.g.y = clamp(Y, 1, f.dom.Y); f.g.my = true; }, { step: 0, active: !f.g.mx && !f.g.my, id: 'iy', tag: function (f) { return 'K = ' + num(f.g.y, 1); } })
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      D.line(0, s.y0, s.x0, 0, { c: C.blue, w: 5, pr: b });
      if (f.predicting) { if (g.mx || g.my) D.line(0, g.y, g.x, 0, { c: PLUM, w: 4.5, layer: 'over' }); }
      else if (f.ghostOn()) D.line(0, g.y, g.x, 0, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      if (t > 0) {
        D.line(0, s.y1, s.x1, 0, { c: C.ink, w: 5, pr: t });
        D.dot(s.x1, 0, { c: C.ink, r: 7, pr: t }); D.dot(0, s.y1, { c: C.ink, r: 7, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.label('L = ' + num(s.x1, 2), [{ x: S.x(s.x1), y: S.y0 - 30, anchor: 'middle' }, { x: S.x(s.x1) + 14, y: S.y0 - 26, anchor: 'start' }], { c: C.ink, op: l, size: S.ls });
          D.label('K = ' + num(s.y1, 2), [{ x: S.x0 + 24, y: S.y(s.y1) + 6, anchor: 'start' }, { x: S.x0 + 22, y: S.y(s.y1) - 20, anchor: 'start' }], { c: C.ink, op: l, size: S.ls });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var kx = Kit.Score.lin(g.x - s.x1, s.x1 * 0.04 + 0.3, Math.max(1.5, s.x1 * 0.15)), ky = Kit.Score.lin(g.y - s.y1, s.y1 * 0.04 + 0.3, Math.max(1.5, s.y1 * 0.15));
      var msg = kx * ky > 0.8 ? (p.ev === 'C' ? 'Right: more or less spending shifts the line in parallel.' : 'Right: an input price change pivots the line around the other input\'s intercept.') :
        p.ev === 'C' ? 'Both ends move: TC/w and TC/r both change, the slope -w/r does not.' : 'Only the ' + (p.ev === 'w' ? 'labor' : 'capital') + ' end moves: spending everything on the other input buys what it did before.';
      return {
        total: 100 * kx * ky, msg: msg,
        rows: [['L intercept', num(g.x, 1), num(s.x1, 2)], ['K intercept', num(g.y, 1), num(s.y1, 2)]],
        why: 'The new line is <b>' + num(p.w1) + 'L + ' + num(p.r1) + 'K = ' + num(p.C1) + '</b>, with intercepts TC/w = ' + num(s.x1, 2) + ' and TC/r = ' + num(s.y1, 2) + ' and slope -w/r = ' + num(-p.w1 / p.r1, 2) + '. ' + (p.ev === 'w' ? 'When wages ' + (p.w1 > p.w ? 'rise' : 'fall') + ' and r does not, the line gets ' + (p.w1 > p.w ? 'steeper' : 'flatter') + '.' : p.ev === 'r' ? 'When r ' + (p.r1 > p.r ? 'rises' : 'falls') + ' the line gets ' + (p.r1 > p.r ? 'flatter' : 'steeper') + '.' : 'Input prices are unchanged, so the slope is too.')
      };
    }
  });

  /* =====================================================================
     6c  Where does SMC cut AVC and ATC?  STC = F + aq - bq^2 + q^3
     ===================================================================== */
  function cost(p) {
    var avc = function (q) { return p.a - p.b * q + q * q; }, atc = function (q) { return q > 0 ? p.F / q + avc(q) : Infinity; }, smc = function (q) { return p.a - 2 * p.b * q + 3 * q * q; };
    var qv = p.b / 2, lo = 0.1, hi = 30;   // min ATC: 2q^3 - bq^2 - F = 0
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (2 * m * m * m - p.b * m * m - p.F > 0) hi = m; else lo = m; }
    return { avc: avc, atc: atc, smc: smc, qv: qv, v: avc(qv), qa: lo, at: atc(lo) };
  }
  var t6c = DI.task({
    key: 'w6c', topic: 'Where SMC cuts the averages',
    axes: { xtitle: 'Output, q', ytitle: '$ per unit', xname: 'q', yname: '$' },
    gen: function (rng) {
      var b = DI.pick(rng, [2, 4, 6]), a = b * b / 4 + DI.pick(rng, [4, 6, 8, 10]), F = DI.pick(rng, [16, 32, 54, 64, 108]);
      var c = cost({ a: a, b: b, F: F });
      if (c.qa > 7 || c.at > 60 || c.qa - c.qv < 1 || c.v < c.at / 5) return null;   // the AVC minimum must sit clear of the axis
      return { a: a, b: b, F: F };
    },
    solve: function (p) { return cost(p); },
    domain: function (p) { var c = cost(p), Y = Math.ceil(c.at * 1.9 / 10) * 10; return { X: Math.ceil(c.qa * 1.8), Y: Y, xs: 1, ys: Y > 60 ? 10 : 5 }; },
    question: 'SMC is not drawn. Tap where it crosses AVC, then where it crosses ATC.',
    setup: function (f) { var p = f.p; return 'Short-run cost is <b>STC = ' + p.F + ' + ' + num(p.a) + 'q - ' + p.b + 'q<sup>2</sup> + q<sup>3</sup></b>. The higher U-shaped curve (orange) is ATC and the lower one (green) is AVC.'; },
    steps: [
      { kind: 'place', key: 'v', snap: 0.05, label: 'SMC crosses AVC', prompt: 'Tap where SMC crosses AVC.' },
      { kind: 'place', key: 'a', snap: 0.05, label: 'SMC crosses ATC', prompt: 'Tap where SMC crosses ATC.' }
    ],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      D.fn(s.atc, 0.3, S.X, { c: C.orange, w: 5, pr: b }); D.fn(s.avc, 0, S.X, { c: C.green, w: 5, pr: b });
      if (b > 0.9) { D.curveLabel('ATC', s.atc, [0.95, 0.9, 0.12], { c: C.tOrange }); D.curveLabel('AVC', s.avc, [0.95, 0.88], { c: C.tGreen, pref: 'below' }); }
      if (f.ghostOn()) { if (g.v) D.ghost(g.v.x, g.v.y, { op: f.gOp() }); if (g.a) D.ghost(g.a.x, g.a.y, { op: f.gOp() }); }
      if (t > 0) {
        D.fn(s.smc, 0, S.X, { c: C.blue, w: 5, pr: t });
        D.dot(s.qv, s.v, { c: C.ink, r: 8, pr: t }); D.dot(s.qa, s.at, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.curveLabel('SMC', s.smc, [0.62, 0.7, 0.55], { c: C.tBlue, op: l });
          D.near(s.qv, s.v, 'min AVC ' + money(s.v), { c: C.ink, size: S.ss, op: l, d: 16, ring: 110 });
          D.near(s.qa, s.at, 'min ATC ' + money(s.at), { c: C.ink, size: S.ss, op: l, d: 16, ring: 110 });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kv = g.v ? DI.pxScore(DI.pxDist(S, g.v.x, g.v.y, s.qv, s.v), 14, 60) : 0, ka = g.a ? DI.pxScore(DI.pxDist(S, g.a.x, g.a.y, s.qa, s.at), 14, 60) : 0;
      var msg = kv > 0.8 && ka > 0.8 ? 'Right: SMC cuts each average curve at its minimum.' : 'SMC cuts each average curve at that curve\'s lowest point: while SMC is below an average it pulls the average down, once above it pulls it up.' + (kv > 0.8 ? '' : ' Check AVC.') + (ka > 0.8 ? '' : ' Check ATC.');
      return {
        total: 50 * kv + 50 * ka, msg: msg,
        rows: [['SMC = AVC at', g.v ? 'q = ' + num(g.v.x, 2) : '-', 'q = ' + num(s.qv, 2) + ', ' + money(s.v)], ['SMC = ATC at', g.a ? 'q = ' + num(g.a.x, 2) : '-', 'q = ' + num(s.qa, 2) + ', ' + money(s.at)]],
        why: 'SMC = ' + num(p.a) + ' - ' + 2 * p.b + 'q + 3q<sup>2</sup>. AVC = ' + num(p.a) + ' - ' + p.b + 'q + q<sup>2</sup> is lowest at q = ' + num(s.qv, 2) + ' (' + money(s.v) + '), and SMC equals AVC exactly there. ATC = ' + p.F + '/q + AVC is lowest at q = ' + num(s.qa, 2) + ' (' + money(s.at) + '), where SMC = ATC. The ATC minimum is to the right of the AVC minimum, because spreading the fixed cost keeps pulling ATC down.'
      };
    }
  });

  DI.week(6, { tasks: [t6a, t6b, t6c] });
})();
