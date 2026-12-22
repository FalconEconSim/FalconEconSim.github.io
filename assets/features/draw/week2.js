/* Draw It, week 2: moving the budget line, the Cobb-Douglas optimum, corners and kinks.
 * Textbook chapter 2 (2.1, 2.2, 2.5, 2.6). Budget line P_X X + P_Y Y = I; intercepts I/P_X and I/P_Y.
 * Cobb-Douglas U = X^alpha Y^beta spends the share alpha/(alpha+beta) on X (p.a, p.b hold alpha, beta). Perfect
 * substitutes go to a corner; perfect complements sit at the kink (shown as min(mX, nY) with numbers). */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum, BL = C.blue;
  var AX = { xtitle: 'Good X', ytitle: 'Good Y', xname: 'X', yname: 'Y' };
  function frac(a) { var m = { 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }; if (m[a]) return m[a]; if (Math.abs(a - 1 / 3) < 1e-9) return '1/3'; if (Math.abs(a - 2 / 3) < 1e-9) return '2/3'; return num(a, 3); }
  function budget(p) { return '<b>' + num(p.Px) + 'X + ' + num(p.Py) + 'Y = ' + num(p.I) + '</b>'; }
  function blDom(xs, ys) {
    var X = Math.max.apply(null, xs), Y = Math.max.apply(null, ys);
    var st = function (v) { return v > 40 ? 10 : v > 20 ? 5 : v > 10 ? 2 : 1; };
    X = Math.ceil(X * 1.15 / st(X)) * st(X); Y = Math.ceil(Y * 1.15 / st(Y)) * st(Y);
    return { X: X, Y: Y, xs: st(X), ys: st(Y) };
  }

  /* =====================================================================
     2a  Income or a price changes: move the budget line
     ===================================================================== */
  var t2a = DI.task({
    key: 'w2a', topic: 'Moving the budget line', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var I = DI.pick(rng, [60, 80, 100, 120, 150]), Px = DI.pick(rng, [2, 3, 4, 5, 6]), Py = DI.pick(rng, [2, 3, 4, 5, 6]);
      var ev = DI.pick(rng, ['I', 'Px', 'Py']), I1 = I, Px1 = Px, Py1 = Py;
      if (ev === 'I') I1 = DI.pick(rng, [I * 0.5, I * 1.5, I * 0.75, I * 1.25]);
      if (ev === 'Px') Px1 = DI.pick(rng, [Px / 2, Px * 2, Px + 1, Px - 1]);
      if (ev === 'Py') Py1 = DI.pick(rng, [Py / 2, Py * 2, Py + 1, Py - 1]);
      if (Px1 < 1 || Py1 < 1 || Px1 !== Math.round(Px1 * 2) / 2 || Py1 !== Math.round(Py1 * 2) / 2) return null;
      var xs = [I / Px, I1 / Px1], ys = [I / Py, I1 / Py1];
      if (xs.concat(ys).some(function (v) { return v !== Math.round(v * 2) / 2 || v > 80 || v < 6; })) return null;
      if (Math.max(xs[0], xs[1]) / Math.max(ys[0], ys[1]) > 2.6 || Math.max(ys[0], ys[1]) / Math.max(xs[0], xs[1]) > 2.6) return null;
      return { I: I, Px: Px, Py: Py, ev: ev, I1: I1, Px1: Px1, Py1: Py1 };
    },
    solve: function (p) { return { x0: p.I / p.Px, y0: p.I / p.Py, x1: p.I1 / p.Px1, y1: p.I1 / p.Py1 }; },
    domain: function (p) { return blDom([p.I / p.Px, p.I1 / p.Px1], [p.I / p.Py, p.I1 / p.Py1]); },
    question: function (f) {
      var p = f.p;
      if (p.ev === 'I') return 'Her income ' + (p.I1 > p.I ? 'rises' : 'falls') + ' from ' + money(p.I) + ' to ' + money(p.I1) + '. Drag the ends of her budget line to the new line.';
      var g = p.ev === 'Px' ? 'X' : 'Y', a = p.ev === 'Px' ? p.Px : p.Py, b = p.ev === 'Px' ? p.Px1 : p.Py1;
      return 'The price of ' + g + ' ' + (b > a ? 'rises' : 'falls') + ' from ' + money(a) + ' to ' + money(b) + '. Drag the ends of her budget line to the new line.';
    },
    setup: function (f) { var p = f.p; return 'Her income is ' + money(p.I) + ', P<sub>X</sub> = ' + money(p.Px) + ' and P<sub>Y</sub> = ' + money(p.Py) + ': the straight line (blue) is ' + budget(p) + '. Drag the plum ends along the axes (leave an end where it is if it does not move).'; },
    steps: [{ kind: 'drag', label: 'The new budget line', prompt: 'Drag one or both plum ends along the axes.', check: function (f) { return f.g.mx || f.g.my || 'Drag at least one end.'; } }],
    initGuess: function (f) { return { x: f.p.I / f.p.Px, y: f.p.I / f.p.Py, mx: false, my: false }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      return [
        DI.axisKnob(f, S, 'x', f.g.x, function (f, X) { f.g.x = clamp(X, 1, f.dom.X); f.g.mx = true; }, { step: 0, active: !f.g.mx && !f.g.my, id: 'bx', tag: function (f) { return 'X = ' + num(f.g.x, 1); } }),
        DI.axisKnob(f, S, 'y', f.g.y, function (f, Y) { f.g.y = clamp(Y, 1, f.dom.Y); f.g.my = true; }, { step: 0, active: !f.g.mx && !f.g.my, id: 'by', tag: function (f) { return 'Y = ' + num(f.g.y, 1); } })
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      D.line(0, s.y0, s.x0, 0, { c: BL, w: 5, pr: b });
      if (b > 0.9) D.label('BL_0', D.along(function (x) { return s.y0 * (1 - x / s.x0); }, [0.55 * s.x0, 0.7 * s.x0, 0.4 * s.x0], 12), { c: C.tBlue, size: S.fs });
      if (f.predicting) { if (g.mx || g.my) D.line(0, g.y, g.x, 0, { c: PLUM, w: 4.5, layer: 'over' }); }
      else if (f.ghostOn()) D.line(0, g.y, g.x, 0, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      if (t > 0) {
        D.line(0, s.y1, s.x1, 0, { c: C.ink, w: 5, pr: t });
        D.dot(s.x1, 0, { c: C.ink, r: 7, pr: t }); D.dot(0, s.y1, { c: C.ink, r: 7, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.label('BL_1', D.along(function (x) { return s.y1 * (1 - x / s.x1); }, [0.5 * s.x1, 0.65 * s.x1, 0.35 * s.x1], 12, 'below'), { c: C.ink, size: S.fs, op: l });
          D.label('X = ' + num(s.x1, 2), [{ x: S.x(s.x1), y: S.y0 - 30, anchor: 'middle' }, { x: S.x(s.x1) + 14, y: S.y0 - 26, anchor: 'start' }], { c: C.ink, op: l, size: S.ls });
          D.label('Y = ' + num(s.y1, 2), [{ x: S.x0 + 24, y: S.y(s.y1) + 6, anchor: 'start' }, { x: S.x0 + 22, y: S.y(s.y1) - 20, anchor: 'start' }], { c: C.ink, op: l, size: S.ls });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var kx = Kit.Score.lin(g.x - s.x1, s.x1 * 0.04 + 0.3, Math.max(1.5, s.x1 * 0.15)), ky = Kit.Score.lin(g.y - s.y1, s.y1 * 0.04 + 0.3, Math.max(1.5, s.y1 * 0.15));
      var total = 100 * kx * ky, msg;   // both ends must be right: one right end is not half of a right line
      var movedBoth = Math.abs(g.x - s.x0) > 0.6 && Math.abs(g.y - s.y0) > 0.6;
      if (kx > 0.8 && ky > 0.8) msg = p.ev === 'I' ? 'Right: an income change shifts the line in parallel; both ends move by the same percentage.' : 'Right: a price change pivots the line around the other good\'s intercept.';
      else if (p.ev !== 'I' && movedBoth) msg = 'Only one end moves. The price of ' + (p.ev === 'Px' ? 'X' : 'Y') + ' changes how much ' + (p.ev === 'Px' ? 'X' : 'Y') + ' she can buy, but spending everything on ' + (p.ev === 'Px' ? 'Y' : 'X') + ' buys exactly what it did before.';
      else if (p.ev === 'I' && !movedBoth) msg = 'Both ends move. More (or less) income changes how much of either good she can buy: the line shifts in parallel.';
      else msg = 'The ends are at I/P<sub>X</sub> and I/P<sub>Y</sub>' + (kx > 0.8 ? '; your Y end is off.' : ky > 0.8 ? '; your X end is off.' : '. Both of yours are off.');
      return {
        total: total, msg: msg,
        rows: [['X intercept', num(g.x, 1), num(s.x1, 2)], ['Y intercept', num(g.y, 1), num(s.y1, 2)], ['Slope -P_X/P_Y', num(-g.y / g.x, 2), num(-p.Px1 / p.Py1, 2)]],
        why: 'The new line is <b>' + num(p.Px1) + 'X + ' + num(p.Py1) + 'Y = ' + num(p.I1) + '</b>. Its intercepts are I/P<sub>X</sub> = ' + num(p.I1) + '/' + num(p.Px1) + ' = ' + num(s.x1, 2) + ' and I/P<sub>Y</sub> = ' + num(p.I1) + '/' + num(p.Py1) + ' = ' + num(s.y1, 2) + '. ' +
          (p.ev === 'I' ? 'Income shifts the line in parallel: the slope -P<sub>X</sub>/P<sub>Y</sub> = ' + num(-p.Px / p.Py, 2) + ' does not change.' : 'A price change pivots the line around the intercept of the other good, and the slope becomes ' + num(-p.Px1 / p.Py1, 2) + '.')
      };
    }
  });

  /* =====================================================================
     2b  The Cobb-Douglas optimum: tap the best bundle on the line
     ===================================================================== */
  var EXPS = [[0.5, 0.5], [0.25, 0.75], [0.75, 0.25], [1 / 3, 2 / 3], [2 / 3, 1 / 3], [0.5, 0.5]];
  var t2b = DI.task({
    key: 'w2b', topic: 'The Cobb-Douglas optimum', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var e = DI.pick(rng, EXPS), I = DI.pick(rng, [60, 80, 90, 120, 150, 180]), Px = DI.pick(rng, [1, 2, 3, 4, 5, 6]), Py = DI.pick(rng, [1, 2, 3, 4, 5, 6]);
      var x = e[0] * I / Px, y = e[1] * I / Py;
      if (x !== Math.round(x * 2) / 2 || y !== Math.round(y * 2) / 2 || I / Px > 70 || I / Py > 70 || I / Px < 12 || I / Py < 12) return null;
      if (I / Px / (I / Py) > 2.4 || I / Py / (I / Px) > 2.4) return null;
      return { a: e[0], b: e[1], I: I, Px: Px, Py: Py };
    },
    solve: function (p) { var x = p.a * p.I / p.Px, y = p.b * p.I / p.Py; return { x: x, y: y, U: Math.pow(x, p.a) * Math.pow(y, p.b) }; },
    domain: function (p) { return blDom([p.I / p.Px], [p.I / p.Py]); },
    question: 'Tap her best affordable bundle.',
    setup: function (f) { var p = f.p; return 'Her utility is <b>U = X<sup>' + frac(p.a) + '</sup>Y<sup>' + frac(p.b) + '</sup></b> and her budget line is ' + budget(p) + ' (income ' + money(p.I) + ', P<sub>X</sub> = ' + money(p.Px) + ', P<sub>Y</sub> = ' + money(p.Py) + ').'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.5, label: 'Her optimal bundle', prompt: 'Tap the bundle on the budget line. You can drag it after.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), xI = p.I / p.Px, yI = p.I / p.Py;
      D.line(0, yI, xI, 0, { c: BL, w: 5, pr: b });
      if (b > 0.9) D.label('BL', D.along(function (x) { return yI * (1 - x / xI); }, [0.85 * xI, 0.15 * xI, 0.7 * xI], 12), { c: C.tBlue, size: S.fs });
      DI.tapGhost(f, D);
      if (t > 0) {
        var ic = function (x) { return x > 0 ? Math.pow(s.U / Math.pow(x, p.a), 1 / p.b) : Infinity; };
        D.fn(ic, 0.05, S.X, { c: C.purple, w: 4.5, pr: t });
        D.dot(s.x, s.y, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) { D.drop(s.x, s.y, { op: l, reg: false }); D.near(s.x, s.y, '(' + num(s.x, 2) + ', ' + num(s.y, 2) + ')', { c: C.ink, size: S.ls, op: l, d: 18, ring: 110 }); D.curveLabel('U = ' + num(s.U, 2), ic, [0.9, 0.8], { c: C.tPurple, op: l, size: S.ss }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      if (!g) return { total: 0, msg: '', rows: [['Bundle', '-', '(' + num(s.x, 2) + ', ' + num(s.y, 2) + ')']], why: why() };
      var d = DI.pxDist(S, g.x, g.y, s.x, s.y), k = DI.pxScore(d, 14, 70);
      var cost = p.Px * g.x + p.Py * g.y, share = p.Px * g.x / p.I;
      var msg = k > 0.8 ? 'Right: she spends ' + Math.round(100 * p.a / (p.a + p.b)) + '% of her income on X.' :
        Math.abs(cost - p.I) / p.I > 0.08 ? 'That bundle is ' + (cost > p.I ? 'not affordable' : 'inside the line, so she would leave money unspent') + ' (it costs ' + money(cost) + '). The optimum is on the line.' :
          'On the line, but she spends ' + Math.round(100 * share) + '% on X there. Cobb-Douglas spends the share &alpha;/(&alpha; + &beta;) = ' + Math.round(100 * p.a / (p.a + p.b)) + '% on X.';
      function why() { return 'For U = X<sup>&alpha;</sup>Y<sup>&beta;</sup> she spends the fixed share &alpha;/(&alpha; + &beta;) on X: X = (&alpha;/(&alpha; + &beta;)) &times; I/P<sub>X</sub> = ' + frac(p.a / (p.a + p.b)) + ' &times; ' + num(p.I) + '/' + num(p.Px) + ' = ' + num(s.x, 2) + ', and Y = ' + frac(p.b / (p.a + p.b)) + ' &times; ' + num(p.I) + '/' + num(p.Py) + ' = ' + num(s.y, 2) + '. There the indifference curve (purple) is tangent to the budget line: |MRS| = P<sub>X</sub>/P<sub>Y</sub> = ' + num(p.Px / p.Py, 2) + '.'; }
      return { total: 100 * k, msg: msg, rows: [['X', num(g.x, 1), num(s.x, 2)], ['Y', num(g.y, 1), num(s.y, 2)], ['Cost', money(cost), money(p.I)]], why: why() };
    }
  });

  /* =====================================================================
     2c  Perfect substitutes (a corner) or perfect complements (the kink)
     ===================================================================== */
  var t2c = DI.task({
    key: 'w2c', topic: 'Corners and kinks', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var I = DI.pick(rng, [60, 72, 90, 120]), Px = DI.pick(rng, [2, 3, 4, 5, 6]), Py = DI.pick(rng, [2, 3, 4, 5, 6]);
      if (I / Px > 50 || I / Py > 50 || I / Px < 10 || I / Py < 10) return null;
      if (I / Px !== Math.round(I / Px) || I / Py !== Math.round(I / Py)) return null;
      var type = DI.pick(rng, ['subs', 'comp']), m = DI.ri(rng, 1, 3), n = DI.ri(rng, 1, 3);
      if (type === 'subs' && m / Px === n / Py) return null;
      if (type === 'comp') { var x = I / (Px + Py * m / n); if (x * 2 !== Math.round(x * 2) || (m / n) * x * 2 !== Math.round((m / n) * x * 2)) return null; if (m === 3 && n === 3 || m === 2 && n === 2) return null; }
      return { I: I, Px: Px, Py: Py, type: type, m: m, n: n };
    },
    solve: function (p) {
      if (p.type === 'subs') { var onX = p.m / p.Px > p.n / p.Py; return { x: onX ? p.I / p.Px : 0, y: onX ? 0 : p.I / p.Py, onX: onX }; }
      var x = p.I / (p.Px + p.Py * p.m / p.n); return { x: x, y: x * p.m / p.n };
    },
    domain: function (p) { return blDom([p.I / p.Px], [p.I / p.Py]); },
    question: 'Tap her best affordable bundle.',
    setup: function (f) {
      var p = f.p, u = p.type === 'subs' ? 'U = ' + (p.m === 1 ? '' : p.m) + 'X + ' + (p.n === 1 ? '' : p.n) + 'Y' : 'U = min(' + (p.m === 1 ? '' : p.m) + 'X, ' + (p.n === 1 ? '' : p.n) + 'Y)';
      return 'Her utility is <b>' + u + '</b> (' + (p.type === 'subs' ? 'perfect substitutes' : 'perfect complements') + ') and her budget line is ' + budget(p) + '.';
    },
    steps: [{ kind: 'place', key: 'pt', snap: 0.5, label: 'Her optimal bundle', prompt: 'Tap the bundle. You can drag it after.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), xI = p.I / p.Px, yI = p.I / p.Py;
      D.line(0, yI, xI, 0, { c: BL, w: 5, pr: b });
      if (b > 0.9) D.label('BL', D.along(function (x) { return yI * (1 - x / xI); }, [0.5 * xI, 0.7 * xI, 0.3 * xI], 12), { c: C.tBlue, size: S.fs });
      DI.tapGhost(f, D);
      if (t > 0) {
        if (p.type === 'subs') {
          var U = p.m * s.x + p.n * s.y;   // the indifference line through the corner
          D.line(0, U / p.n, U / p.m, 0, { c: C.purple, w: 4.5, pr: t });
        } else {
          D.line(s.x, s.y, s.x, S.Y, { c: C.purple, w: 4.5, pr: t }); D.line(s.x, s.y, S.X, s.y, { c: C.purple, w: 4.5, pr: t });
          D.line(0, 0, S.X, S.X * p.m / p.n, { c: C.soft, w: 2, dash: '4 6', pr: t, reg: false });
        }
        D.dot(s.x, s.y, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) D.near(s.x, s.y, (p.type === 'subs' ? 'corner ' : 'kink ') + '(' + num(s.x, 2) + ', ' + num(s.y, 2) + ')', { c: C.ink, size: S.ls, op: l, d: 18, ring: 140 });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, s.x, s.y) : 1e9, k = DI.pxScore(d, 14, 60), msg;
      if (k > 0.8) msg = p.type === 'subs' ? 'Right: a corner, all on ' + (s.onX ? 'X' : 'Y') + '.' : 'Right: the kink, where she buys the goods in the fixed ratio.';
      else if (p.type === 'subs') msg = g && (g.x < 1 || g.y < 1) ? 'Wrong corner. Compare the bang for the buck: MU<sub>X</sub>/P<sub>X</sub> = ' + num(p.m / p.Px, 3) + ' and MU<sub>Y</sub>/P<sub>Y</sub> = ' + num(p.n / p.Py, 3) + '.' : 'Straight indifference curves never give a tangency here: she goes to a corner.';
      else msg = 'For perfect complements the optimum is the kink, where ' + (p.m === 1 ? '' : p.m) + 'X = ' + (p.n === 1 ? '' : p.n) + 'Y, on the budget line. Any other bundle has spare units that add nothing.';
      var why = p.type === 'subs' ? 'With U = ' + (p.m === 1 ? '' : p.m) + 'X + ' + (p.n === 1 ? '' : p.n) + 'Y, |MRS| = ' + num(p.m / p.n, 2) + ' everywhere, while P<sub>X</sub>/P<sub>Y</sub> = ' + num(p.Px / p.Py, 2) + '. ' +
        (s.onX ? '|MRS| is bigger, so every swap of Y for X helps her: she spends it all on X, X = ' + num(p.I) + '/' + num(p.Px) + ' = ' + num(s.x, 2) + '.' : '|MRS| is smaller, so every swap of X for Y helps her: she spends it all on Y, Y = ' + num(p.I) + '/' + num(p.Py) + ' = ' + num(s.y, 2) + '.')
        : 'Every kink lies on the ray ' + (p.m === 1 ? '' : p.m) + 'X = ' + (p.n === 1 ? '' : p.n) + 'Y, so Y = ' + num(p.m / p.n, 3) + 'X. Put that in the budget: ' + num(p.Px) + 'X + ' + num(p.Py) + '(' + num(p.m / p.n, 3) + 'X) = ' + num(p.I) + ', so X = ' + num(s.x, 2) + ' and Y = ' + num(s.y, 2) + '.';
      return { total: 100 * k, msg: msg, rows: [['X', g ? num(g.x, 1) : '-', num(s.x, 2)], ['Y', g ? num(g.y, 1) : '-', num(s.y, 2)]], why: why };
    }
  });

  DI.week(2, { tasks: [t2a, t2b, t2c] });
})();
