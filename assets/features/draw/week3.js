/* Draw It, week 3: income effects (normal and inferior goods), the compensated budget line and the
 * substitution bundle, shifts of the demand curve, a point on the demand curve.
 * Textbook chapter 3 (3.1, 3.3, 3.5, 3.6). Bundles follow the week 3 figures: A the old optimum, B the new one,
 * C the tangency of the compensated budget line with the ORIGINAL indifference curve U_1. As the textbook does
 * (3.5.1, "This book uses the Hicks version throughout"), the compensated line is tangent to U_1; it is NOT the
 * line through A. Do not "correct" this. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp;
  var PLUM = C.plum, BL = C.blue;
  var AX = { xtitle: 'Good X', ytitle: 'Good Y', xname: 'X', yname: 'Y' };
  function blDom(xs, ys) {
    var X = Math.max.apply(null, xs), Y = Math.max.apply(null, ys);
    var st = function (v) { return v > 40 ? 10 : v > 20 ? 5 : v > 10 ? 2 : 1; };
    X = Math.ceil(X * 1.12 / st(X)) * st(X); Y = Math.ceil(Y * 1.12 / st(Y)) * st(Y);
    return { X: X, Y: Y, xs: st(X), ys: st(Y) };
  }
  function blText(px, py, I) { return '<b>' + num(px) + 'X + ' + num(py) + 'Y = ' + num(I) + '</b>'; }

  /* =====================================================================
     3a  Income changes; the good is normal or inferior: where can the new bundle be?
     ===================================================================== */
  var t3a = DI.task({
    key: 'w3a', topic: 'Normal or inferior', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var Px = DI.pick(rng, [2, 3, 4, 5]), Py = DI.pick(rng, [2, 3, 4, 5]), I0 = DI.pick(rng, [60, 80, 100, 120]);
      var up = rng() < 0.7, I1 = up ? I0 * DI.pick(rng, [1.5, 2]) : I0 * DI.pick(rng, [0.5, 0.6]);
      var share = DI.pick(rng, [0.4, 0.5, 0.6]), XA = share * I0 / Px, YA = (1 - share) * I0 / Py;
      if (Math.max(I0, I1) / Px > 70 || Math.max(I0, I1) / Py > 70 || Math.min(I0, I1) / Px < 8 || Math.min(I0, I1) / Py < 8) return null;
      // there must be room on the new line on the side the answer is on
      if (XA > 0.7 * I1 / Px || XA < 0.25 * I1 / Px) return null;
      return { Px: Px, Py: Py, I0: I0, I1: I1, XA: DI.r6(XA), YA: DI.r6(YA), inf: rng() < 0.5 };
    },
    solve: function (p) {
      // an illustrative new bundle for the reveal: normal good, X grows with income; inferior, X falls
      var r = p.I1 / p.I0, XB = p.inf ? p.XA * (r > 1 ? 0.6 : 1.35) : p.XA * (r > 1 ? 1 + 0.7 * (r - 1) : r + 0.15 * (1 - r));
      XB = Math.min(XB, 0.9 * p.I1 / p.Px);
      return { XB: XB, YB: (p.I1 - p.Px * XB) / p.Py, rise: p.I1 > p.I0 };
    },
    domain: function (p) { return blDom([p.I0 / p.Px, p.I1 / p.Px], [p.I0 / p.Py, p.I1 / p.Py]); },
    question: function (f) { var p = f.p; return 'Her income ' + (p.I1 > p.I0 ? 'rises' : 'falls') + ' from ' + money(p.I0) + ' to ' + money(p.I1) + ', and X is ' + (p.inf ? 'an inferior' : 'a normal') + ' good. Tap a bundle she could choose now.'; },
    setup: function (f) { var p = f.p; return 'Prices stay at P<sub>X</sub> = ' + money(p.Px) + ' and P<sub>Y</sub> = ' + money(p.Py) + '. She was at A = (' + num(p.XA, 2) + ', ' + num(p.YA, 2) + ') on the light line; the dark line is her new budget line, ' + blText(p.Px, p.Py, p.I1) + '. Tap a bundle that fits what you know about X.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.5, label: 'Her new bundle B', prompt: 'Tap a bundle on the new budget line.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      var x0 = p.I0 / p.Px, y0 = p.I0 / p.Py, x1 = p.I1 / p.Px, y1 = p.I1 / p.Py;
      if (t > 0) {   // the region where B may be: on the new line, right of A for a normal good, left for an inferior one
        var lo = s.rise === !p.inf ? p.XA : 0, hi = s.rise === !p.inf ? x1 : p.XA;
        D.line(lo, y1 * (1 - lo / x1), hi, y1 * (1 - hi / x1), { c: C.green, w: 13, op: 0.35 * t, layer: 'under', reg: false });
        D.line(p.XA, 0, p.XA, S.Y, { c: C.soft, w: 2, dash: '4 6', op: t, reg: false });
      }
      D.line(0, y0, x0, 0, { c: BL, w: 4, pr: b, op: 0.45 });
      D.line(0, y1, x1, 0, { c: BL, w: 5, pr: b });
      D.dot(p.XA, p.YA, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) D.near(p.XA, p.YA, 'A', { c: C.ink, size: S.fs, d: 16, ring: 60 });
      if (b > 0.9) D.label('new line', D.along(function (x) { return y1 * (1 - x / x1); }, [0.8 * x1, 0.15 * x1, 0.65 * x1], 12), { c: C.tBlue, size: S.ss });
      DI.tapGhost(f, D);
      if (t > 0) {
        D.dot(s.XB, s.YB, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) D.near(s.XB, s.YB, 'B (one possibility)', { c: C.ink, size: S.ss, op: l, d: 16, ring: 120 });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var x1 = p.I1 / p.Px, y1 = p.I1 / p.Py, ln = DI.line(y1, -y1 / x1);
      var onLine = g && DI.lineDistPx(S, g.x, g.y, ln) < 14;
      var wantMore = s.rise === !p.inf, dx = g ? g.x - p.XA : 0;
      var okDir = g && (wantMore ? dx > 0.25 : dx < -0.25);
      var total = okDir && onLine ? 100 : okDir ? 40 : 0, msg;
      if (!g) msg = '';
      else if (okDir && onLine) msg = 'Right: ' + (wantMore ? 'more' : 'less') + ' X than at A, and on the new budget line.';
      else if (okDir) msg = 'Right direction for X, but she spends all her income: the bundle must be on the new budget line.';
      else msg = 'X is ' + (p.inf ? 'inferior' : 'normal') + ', so when income ' + (s.rise ? 'rises' : 'falls') + ' she buys ' + (wantMore ? 'more' : 'less') + ' X: B must be ' + (wantMore ? 'right' : 'left') + ' of A.';
      return {
        total: total, msg: msg,
        rows: [['X compared with A', g ? (Math.abs(dx) <= 0.25 ? 'same' : dx > 0 ? 'more' : 'less') : '-', wantMore ? 'more' : 'less'], ['On the new line', g ? (onLine ? 'yes' : 'no') : '-', 'yes']],
        why: 'An income change shifts the budget line in parallel; prices do not change, so only the income effect is at work. ' +
          (p.inf ? 'For an inferior good the income effect is negative: more income means less X (think of bus rides when people can afford cars).' : 'For a normal good the income effect is positive: more income means more X.') +
          ' So B is on the new line, ' + (wantMore ? 'right' : 'left') + ' of A (the green stretch). How far depends on her preferences.'
      };
    }
  });

  /* =====================================================================
     3b  The compensated budget line and bundle C (Hicks construction, as in the textbook)
     ===================================================================== */
  var t3b = DI.task({
    key: 'w3b', topic: 'The compensated budget line', axes: AX, aspect: 0.85,
    gen: function (rng) {
      var I = DI.pick(rng, [60, 80, 100, 120]), Py = DI.pick(rng, [2, 3, 4, 5]), P0 = DI.pick(rng, [2, 3, 4, 6]);
      var P1 = DI.pick(rng, [P0 / 2, P0 * 2, P0 / 3]);   // big changes, so the line through A and the compensated line differ visibly
      if (P1 < 1 || P1 === P0 || P1 !== Math.round(P1 * 2) / 2) return null;
      if (I / P0 > 70 || I / P1 > 70 || I / Py > 60 || I / Py < 10 || Math.min(I / P0, I / P1) < 8) return null;
      return { I: I, Py: Py, P0: P0, P1: P1 };
    },
    solve: function (p) {
      var XA = p.I / (2 * p.P0), YA = p.I / (2 * p.Py), U = Math.sqrt(XA * YA);
      var XB = p.I / (2 * p.P1), XC = U * Math.sqrt(p.Py / p.P1), YC = U * Math.sqrt(p.P1 / p.Py), Mc = p.P1 * XC + p.Py * YC;
      return { XA: XA, YA: YA, U: U, XB: XB, YB: YA, XC: XC, YC: YC, Mc: Mc, Ms: p.P1 * XA + p.Py * YA };
    },
    domain: function (p) { var U = Math.sqrt(p.I / (2 * p.P0) * p.I / (2 * p.Py)), Mc = 2 * U * Math.sqrt(p.P1 * p.Py); return blDom([p.I / p.P0, p.I / p.P1, Mc / p.P1], [p.I / p.Py, Mc / p.Py]); },
    question: function (f) { return 'The price of X ' + (f.p.P1 < f.p.P0 ? 'falls' : 'rises') + ' from ' + money(f.p.P0) + ' to ' + money(f.p.P1) + '. Draw the compensated budget line, then tap bundle C.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Her utility is <b>U = X<sup>1/2</sup>Y<sup>1/2</sup></b>, income ' + money(p.I) + ', P<sub>Y</sub> = ' + money(p.Py) + '. She was at A = (' + num(s.XA, 2) + ', ' + num(s.YA, 2) + ') on indifference curve U<sub>1</sub> (purple) and moves to B on the new line. The compensated line has the new prices and keeps her on U<sub>1</sub>: drag its plum end on the Y axis.'; },
    steps: [
      { kind: 'drag', label: 'The compensated budget line', prompt: 'Drag the round plum handle on the Y axis. The line keeps the new slope.', check: function (f) { return f.g.mm || 'Drag the knob on the Y axis.'; } },
      { kind: 'place', key: 'pt', snap: 0.1, label: 'Bundle C', prompt: 'Tap the bundle C on U_1 that the compensated line just touches.' }
    ],
    initGuess: function (f) { return { y: f.p.I / f.p.Py * 0.5, mm: false, pt: null }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      var p = f.p;
      return [DI.axisKnob(f, S, 'y', f.g.y, function (f, Y) { f.g.y = clamp(Y, 1, f.dom.Y); f.g.mm = true; }, { step: 0, snap: 0.1, active: !f.g.mm, id: 'cy', tag: function (f) { return 'income ' + money(f.g.y * p.Py); } })];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      var ic = function (x) { return x > 0 ? s.U * s.U / x : Infinity; };
      D.fn(ic, s.U * s.U / S.Y, S.X, { c: C.purple, w: 4.5, pr: b });
      if (b > 0.9) D.curveLabel('U_1', ic, [0.92, 0.85], { c: C.tPurple, pref: 'aboveOnly' });
      D.line(0, p.I / p.Py, p.I / p.P0, 0, { c: BL, w: 4, pr: b, op: 0.45 });
      D.line(0, p.I / p.Py, p.I / p.P1, 0, { c: BL, w: 5, pr: b });
      D.dot(s.XA, s.YA, { c: C.ink, r: 7, pr: b }); D.dot(s.XB, s.YB, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) { D.near(s.XA, s.YA, 'A', { c: C.ink, size: S.fs, d: 16, ring: 50 }); D.near(s.XB, s.YB, 'B', { c: C.ink, size: S.fs, d: 16, ring: 50 }); }
      var gx = g.y * p.Py / p.P1;
      if (f.predicting) { if (g.mm) D.line(0, g.y, gx, 0, { c: PLUM, w: 4, dash: '10 6', layer: 'over' }); }
      else if (f.ghostOn()) D.line(0, g.y, gx, 0, { c: PLUM, w: 3, dash: '5 7', op: f.gOp(), layer: 'over', reg: false });
      DI.tapGhost(f, D);
      if (t > 0) {
        var my = s.Mc / p.Py;
        D.line(0, my, s.Mc / p.P1, 0, { c: C.ink, w: 4, dash: '10 6', pr: t });
        D.dot(s.XC, s.YC, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.near(s.XC, s.YC, 'C', { c: C.ink, size: S.fs, d: 16, ring: 60, op: l });
          D.yval(my, 'compensated income ' + money(s.Mc), { c: C.ink, op: l, size: S.ss });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S, M = g.y * p.Py;
      var kM = DI.relScore(M, s.Mc, 0.025, 0.15), d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.XC, s.YC) : 1e9, kC = DI.pxScore(d, 14, 60);
      var throughA = Math.abs(M - s.Ms) / s.Ms < 0.02 && Math.abs(s.Ms - s.Mc) / s.Mc > 0.03;
      var msg;
      if (kM > 0.8 && kC > 0.8) msg = 'Right: the compensated line has the new slope and just touches U<sub>1</sub> at C.';
      else if (throughA) msg = 'Your line passes through A. That keeps her old bundle affordable (the Slutsky version); this course keeps her on U<sub>1</sub>, so the line is pushed ' + (s.Mc < s.Ms ? 'in' : 'out') + ' until it only touches U<sub>1</sub>.';
      else msg = (kM > 0.8 ? '' : 'The compensated line should just touch U<sub>1</sub>, not cut it or miss it. ') + (kC > 0.8 ? '' : 'C is the point where that line touches U<sub>1</sub>.');
      var dir = p.P1 < p.P0;
      return {
        total: 50 * kM + 50 * kC, msg: msg,
        rows: [['Compensated income', money(M), money(s.Mc)], ['C', g.pt ? '(' + num(g.pt.x, 1) + ', ' + num(g.pt.y, 1) + ')' : '-', '(' + num(s.XC, 2) + ', ' + num(s.YC, 2) + ')'], ['SE / IE on X', '', (s.XC - s.XA >= 0 ? '+' : '') + num(s.XC - s.XA, 2) + ' / ' + (s.XB - s.XC >= 0 ? '+' : '') + num(s.XB - s.XC, 2)]],
        why: 'At the new prices the tangency condition is Y/X = P<sub>X</sub>/P<sub>Y</sub> = ' + num(p.P1 / p.Py, 3) + '. Keeping U = ' + num(s.U, 3) + ' (XY = ' + num(s.U * s.U, 2) + ') gives C = (' + num(s.XC, 2) + ', ' + num(s.YC, 2) + '), which costs ' + money(s.Mc) + ' at the new prices. ' +
          'A to C is the substitution effect (' + (s.XC - s.XA >= 0 ? '+' : '') + num(s.XC - s.XA, 2) + '): X ' + (dir ? 'rises' : 'falls') + ' because it got relatively ' + (dir ? 'cheaper' : 'dearer') + '. C to B is the income effect (' + (s.XB - s.XC >= 0 ? '+' : '') + num(s.XB - s.XC, 2) + ').'
      };
    }
  });

  /* =====================================================================
     3c  What shifts demand for X? Income (normal / inferior), the price of a substitute or complement
     ===================================================================== */
  var EV3 = [
    { t: 'Income rises, and X is a normal good.', d: 1, why: 'For a normal good more income raises the quantity bought at every price' },
    { t: 'Income rises, and X is an inferior good.', d: -1, why: 'For an inferior good more income lowers the quantity bought at every price' },
    { t: 'Income falls, and X is a normal good.', d: -1, why: 'For a normal good less income lowers the quantity bought at every price' },
    { t: 'Income falls, and X is an inferior good.', d: 1, why: 'For an inferior good less income raises the quantity bought at every price' },
    { t: 'The price of Y rises, and Y is a substitute for X.', d: 1, why: 'When a substitute gets dearer, buyers switch toward X at every price of X' },
    { t: 'The price of Y rises, and Y is a complement of X.', d: -1, why: 'When a complement gets dearer, using X costs more overall, so buyers want less X at every price of X' },
    { t: 'The price of Y falls, and Y is a complement of X.', d: 1, why: 'When a complement gets cheaper, buyers want more X at every price of X' },
    { t: 'The price of Y falls, and Y is a substitute for X.', d: -1, why: 'When a substitute gets cheaper, buyers switch away from X at every price of X' }
  ];
  var t3c = DI.task({
    key: 'w3c', topic: 'Shifting the demand curve',
    axes: { xtitle: 'Quantity of X', ytitle: 'Price of X ($)', xname: 'X', yname: 'P_X' },
    gen: function (rng) { var a = DI.ri(rng, 14, 22), b = DI.pick(rng, [1, 0.5]); return { a: a, b: b, ev: DI.ri(rng, 0, EV3.length - 1) }; },
    solve: function (p) { var ev = EV3[p.ev], l = DI.line(p.a, -p.b); return { ev: ev, l1: DI.up(l, -l.b * 4 * ev.d) }; },
    domain: function () { return { X: 40, Y: 28, xs: 5, ys: 4 }; },
    question: function (f) { return f.sol.ev.t + ' Drag her demand curve for X.'; },
    setup: 'The downward-sloping line (blue) is her demand curve for X, D<sub>0</sub>, drawn for given income and a given price of Y. Drag its round plum handle to where the curve goes. The size of the shift is up to you.',
    steps: [{ kind: 'drag', label: 'The new demand curve D_1', prompt: 'Drag the round plum handle left or right.', check: function (f) { return f.g.k.moved || 'Drag the round plum handle.'; } }],
    initGuess: function (f) { return { k: { off: 0, x: DI.r6(Math.round(f.p.a / f.p.b * 0.4 * 2) / 2), moved: false } }; },
    handles: function (f) { if (!f.predicting) return []; var l = DI.line(f.p.a, -f.p.b); return [DI.shiftKnob(f, 'k', l, { step: 0, tag: function (f) { var h = DI.hShift(l, f.g.k.off); return f.g.k.moved ? (h > 0 ? 'right ' : 'left ') + num(Math.abs(h), 1) : 'drag demand'; } })]; },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g.k, b = f.base(), t = f.t('ans'), l = DI.line(p.a, -p.b);
      DI.drawLine(D, S, l, { c: C.blue, w: 5, pr: b });
      if (b > 0.9) DI.nameLine(D, S, 'D_0', l, [0.1, 0.18], { c: C.tBlue, pref: 'aboveOnly' });
      if (g.moved) {
        var l1 = DI.up(l, g.off);
        if (f.predicting) { DI.drawLine(D, S, l1, { c: PLUM, w: 4.5, layer: 'over' }); DI.nameLine(D, S, 'D_1', l1, [0.5, 0.6, 0.4], { c: PLUM }); }
        else if (f.ghostOn()) DI.drawLine(D, S, l1, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      }
      if (t > 0) {
        DI.drawLine(D, S, s.l1, { c: C.blue, w: 5, pr: t });
        DI.nameLine(D, S, 'D_1', s.l1, [0.3, 0.4, 0.2], { c: C.tBlue, op: t });
        var P = p.a * 0.5, q0 = DI.qAt(l, P), q1 = DI.qAt(s.l1, P);
        D.arrow(q0, P, lerp(q0, q1, t), P, { c: C.ink, w: 3, op: 0.8 });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, ev = s.ev, g = f.g.k, l = DI.line(p.a, -p.b), h = DI.hShift(l, g.off);
      var ok = g.moved && Math.sign(h) === ev.d;
      return {
        total: ok ? 100 : 0,
        msg: ok ? 'Right: demand shifts ' + (ev.d > 0 ? 'right' : 'left') + '.' : 'Demand shifts ' + (ev.d > 0 ? 'right' : 'left') + ' here, not ' + (ev.d > 0 ? 'left' : 'right') + '.',
        rows: [['Demand shifts', g.moved ? (h > 0 ? 'right' : 'left') : '-', ev.d > 0 ? 'right' : 'left']],
        why: ev.why + ', so the whole demand curve shifts ' + (ev.d > 0 ? 'right' : 'left') + ' (a change in demand). Only a change in the price of X itself moves her along the curve (a change in quantity demanded).'
      };
    }
  });

  /* =====================================================================
     3d  A point on her demand curve: Cobb-Douglas, X = (a/(a+b)) I / P_X
     ===================================================================== */
  var t3d = DI.task({
    key: 'w3d', topic: 'A point on the demand curve',
    axes: { xtitle: 'Quantity of X', ytitle: 'Price of X ($)', xname: 'X', yname: 'P_X' },
    gen: function (rng) {
      var sh = DI.pick(rng, [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3]]), a = sh[0] / sh[1], I = DI.pick(rng, [60, 120, 180, 240]);
      var P0 = DI.pick(rng, [2, 3, 4, 5, 6]), P1 = DI.pick(rng, [2, 3, 4, 5, 6]);
      if (P1 === P0) return null;
      var X0 = a * I / P0, X1 = a * I / P1;
      if (X0 !== Math.round(X0 * 2) / 2 || X1 !== Math.round(X1 * 2) / 2 || Math.max(X0, X1) > 60 || Math.min(X0, X1) < 6) return null;
      return { n: sh[0], d: sh[1], I: I, P0: P0, P1: P1 };
    },
    solve: function (p) { var a = p.n / p.d; return { a: a, X0: a * p.I / p.P0, X1: a * p.I / p.P1 }; },
    domain: function (p) { var a = p.n / p.d, X = Math.max(a * p.I / p.P0, a * p.I / p.P1); X = Math.ceil(X * 1.25 / 5) * 5; return { X: X, Y: 8, xs: X > 40 ? 10 : 5, ys: 1 }; },
    question: function (f) { return 'The price of X ' + (f.p.P1 < f.p.P0 ? 'falls' : 'rises') + ' to ' + money(f.p.P1) + '. Tap point B on her demand curve.'; },
    setup: function (f) { var p = f.p, s = f.sol, e = p.d - p.n; return 'Her utility is <b>U = X<sup>' + (p.n === 1 ? '' : p.n) + '</sup>Y<sup>' + (e === 1 ? '' : e) + '</sup></b> and her income is ' + money(p.I) + '. At P<sub>X</sub> = ' + money(p.P0) + ' she buys ' + num(s.X0, 2) + ' units of X: point A.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.5, label: 'Point B', prompt: 'Tap the quantity she buys at the new price.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      D.dot(s.X0, p.P0, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) D.near(s.X0, p.P0, 'A', { c: C.ink, size: S.fs, d: 16, ring: 50 });
      D.line(0, p.P1, S.X, p.P1, { c: C.soft, w: 2, dash: '6 6', pr: b, reg: false });
      if (b > 0.5) D.label('P_X = ' + money(p.P1), [{ x: S.x1 - 6, y: S.y(p.P1) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.P1) + 24, anchor: 'end' }], { c: C.soft, size: S.ss, prio: 0 });
      DI.tapGhost(f, D);
      if (t > 0) {
        var dm = function (x) { return x > 0 ? s.a * p.I / x : Infinity; };
        D.fn(dm, s.a * p.I / S.Y, S.X, { c: C.blue, w: 4.5, pr: t });
        D.dot(s.X1, p.P1, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) { D.near(s.X1, p.P1, 'B (' + num(s.X1, 2) + ', ' + money(p.P1) + ')', { c: C.ink, size: S.ls, op: l, d: 18, ring: 100 }); D.curveLabel('D', dm, [0.85, 0.75], { c: C.tBlue, op: l }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt;
      var kX = g ? Kit.Score.lin(g.x - s.X1, 0.3, Math.abs(s.X1 - s.X0) * 0.6 + 0.5) : 0, kP = g ? Kit.Score.lin(g.y - p.P1, 0.15, 0.6) : 0;
      var msg = kX * kP > 0.8 ? 'Right: she keeps spending the same share of her income on X.' :
        kP < 0.8 ? 'B is at the new price, ' + money(p.P1) + ': demand is drawn with the price on the vertical axis.' :
          'Wrong quantity. A Cobb-Douglas consumer spends a fixed share of income on X, so X = share &times; I / P<sub>X</sub>.';
      return {
        total: 100 * kX * kP, msg: msg,
        rows: [['X at ' + money(p.P1), g ? num(g.x, 1) : '-', num(s.X1, 2)]],
        why: 'With U = X<sup>a</sup>Y<sup>b</sup> she spends the share a/(a + b) = ' + p.n + '/' + p.d + ' of her income on X, whatever the price: ' + p.n + '/' + p.d + ' &times; ' + money(p.I) + ' = ' + money(s.a * p.I) + '. So X = ' + num(s.a * p.I) + '/P<sub>X</sub>: at ' + money(p.P1) + ' she buys ' + num(s.X1, 2) + '. Joining A and B traces her demand curve (blue).'
      };
    }
  });

  DI.week(3, { tasks: [t3a, t3b, t3c, t3d] });
})();
