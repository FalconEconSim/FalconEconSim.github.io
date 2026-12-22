/* Draw It, week 9: the optimal two-part tariff and regulating a natural monopoly.
 * Textbook chapter 9 (9.2.1, 9.3.2). Benchmark: P = 10 - Q, MC = $4; the water utility adds a fixed cost F,
 * so AC = MC + F/Q. Two-part tariff: usage price p = MC, fee = CS at that price. Average-cost pricing: P = AC
 * where demand crosses AC (the larger quantity). */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum, DEM = C.blue, MC = C.orange;
  function dom(p) { var X = Math.ceil(p.a * 1.05 / 2) * 2, Y = Math.ceil((p.a + 2) / 2) * 2; return { X: X, Y: Y, xs: X > 16 ? 2 : 1, ys: Y > 16 ? 2 : 1 }; }
  function drawDM(f, S, D) {
    var p = f.p, b = f.base(), d = DI.line(p.a, -1);
    DI.drawLine(D, S, d, { c: DEM, w: 5, pr: b });
    D.line(0, p.c, S.X, p.c, { c: MC, w: 4.5, pr: b });
    if (b > 0.9) { DI.nameLine(D, S, 'D', d, [0.12, 0.2], { c: C.tBlue, pref: 'aboveOnly' }); DI.nameH(D, S, 'MC = ' + money(p.c), p.c, { c: C.tOrange, size: S.ls }); }
  }

  /* =====================================================================
     9a  The optimal two-part tariff: set the usage price, then tap the fee
     ===================================================================== */
  var t9a = DI.task({
    key: 'w9a', topic: 'The optimal two-part tariff',
    gen: function (rng) { var a = DI.ri(rng, 8, 16), c = DI.ri(rng, 2, Math.floor(a / 2)); if (a - c < 5) return null; return { a: a, c: c }; },
    solve: function (p) {
      var Qc = p.a - p.c, regions = [
        { id: 'fee', name: 'membership fee (her consumer surplus at p = MC)', short: 'fee', pts: [[0, p.a], [Qc, p.c], [0, p.c]], fill: C.gold, tc: C.tGold },
        { id: 'cost', name: 'usage payments, which just cover marginal cost', short: 'usage = cost', pts: DI.box(0, 0, Qc, p.c), fill: C.grey, tc: C.soft }
      ];
      var Qm = (p.a - p.c) / 2;
      return { Qc: Qc, fee: 0.5 * Qc * (p.a - p.c), regions: regions, Qm: Qm, Pm: p.a - Qm, piM: (p.a - Qm - p.c) * Qm };
    },
    domain: dom,
    question: 'Design the profit-maximizing two-part tariff: set the usage price, then tap the area equal to the membership fee.',
    setup: function (f) { var p = f.p; return 'Each consumer has demand <b>P = ' + p.a + ' - Q</b> and all consumers are identical. Marginal cost is a constant <b>' + money(p.c) + '</b>. The firm charges a fixed (membership) fee plus a usage price per unit.'; },
    steps: [
      { kind: 'drag', label: 'The usage price', prompt: 'Drag the plum price line up or down.', check: function (f) { return f.g.mp || 'Drag the price line.'; } },
      { kind: 'place', key: 'pt', label: 'The membership fee', prompt: 'Tap inside the area equal to the fee.' }
    ],
    initGuess: function (f) { return { P: f.p.a * 0.75, mp: false, pt: null }; },
    handles: function (f) {
      if (!f.predicting) return [];
      return [{ x: f.dom.X * 0.85, y: f.g.P, c: PLUM, grip: 'v', step: 0, active: !f.g.mp, snap: { x: 0, y: 0.5 }, kstep: { x: 0, y: 0.5 }, id: 'pu', tag: function (f) { return 'usage price ' + money(f.g.P); },
        set: function (f, X, Y) { f.g.P = clamp(Y, 0.5, f.p.a - 0.5); f.g.mp = true; } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans');
      DI.showRegions(f, S, D, s.regions, 'fee', t);
      drawDM(f, S, D);
      if (f.predicting) D.line(0, g.P, S.X, g.P, { c: PLUM, w: 3.5, layer: 'over', reg: false });
      else if (f.ghostOn()) D.line(0, g.P, S.X, g.P, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      DI.tapGhost(f, D);
      if (t > 0) { D.dot(s.Qc, p.c, { c: C.ink, r: 8, pr: t }); if (f.t('lab') > 0) D.xval(s.Qc, 'Q = ' + s.Qc, { c: C.ink, op: f.t('lab') }); }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, kP = Kit.Score.lin(g.P - p.c, 0.3, 2.5), r = DI.regionGrade(f, s.regions, 'fee');
      var msg = (kP > 0.8 ? '' : Math.abs(g.P - s.Pm) < 0.6 ? 'That is the single monopoly price. With a fee the firm does better by pricing usage at marginal cost and collecting the surplus through the fee. ' : 'The usage price should equal marginal cost, ' + money(p.c) + '. ') +
        (r.total ? (kP > 0.8 ? 'Right on both: p = MC and the fee takes all of her consumer surplus.' : 'The fee area is right.') : 'The fee is her whole consumer surplus at p = MC: the triangle under demand and above MC.');
      return {
        total: 50 * kP + 50 * (r.total / 100), msg: msg,
        rows: [['Usage price', money(g.P), money(p.c)], ['Area you tapped', r.hit ? r.hit.short : '-', 'fee'], ['Fee', '', money(s.fee)]],
        why: 'Price usage at marginal cost, p = ' + money(p.c) + ': she buys ' + s.Qc + ' units, every unit worth more than it costs gets made, and her consumer surplus is the largest it can be, &frac12; &times; ' + s.Qc + ' &times; ' + money(p.a - p.c) + ' = ' + money(s.fee) + '. She would pay up to that much to join, so the fee is ' + money(s.fee) + '. Profit is ' + money(s.fee) + ', compared with ' + money(s.piM) + ' at the single monopoly price of ' + money(s.Pm) + '.'
      };
    }
  });

  /* natural monopoly: P = a - Q, TC = F + cQ, so AC = c + F/Q. Roots r1 < r2 of (a - c)Q - Q^2 = F are whole numbers. */
  function genNM(rng) {
    var r1 = DI.ri(rng, 1, 4), r2 = r1 + DI.ri(rng, 2, 6), c = DI.ri(rng, 2, 5);
    var a = c + r1 + r2; if (a > 20) return null;
    return { a: a, c: c, F: r1 * r2, r1: r1, r2: r2 };
  }
  function drawAC(f, S, D) {
    var p = f.p, b = f.base(), ac = function (q) { return q > 0 ? p.c + p.F / q : Infinity; };
    D.fn(ac, p.F / (S.Y - p.c), S.X, { c: C.red, w: 4.5, pr: b });
    if (b > 0.9) D.curveLabel('AC', ac, [0.9, 0.8], { c: C.tRed, pref: 'aboveOnly' });
  }

  /* =====================================================================
     9b  Average-cost pricing: tap the regulated price and quantity
     ===================================================================== */
  var t9b = DI.task({
    key: 'w9b', topic: 'Average-cost pricing',
    gen: genNM,
    solve: function (p) { return { Q: p.r2, P: p.a - p.r2 }; },
    domain: dom,
    question: 'The regulator sets the lowest price at which the firm breaks even. Tap that price and quantity.',
    setup: function (f) { var p = f.p; return 'A natural monopoly faces demand <b>P = ' + p.a + ' - Q</b>, with <b>TC = ' + p.F + ' + ' + p.c + 'Q</b>: MC = ' + money(p.c) + ' and AC = ' + p.c + ' + ' + p.F + '/Q (red).'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.05, label: 'The regulated outcome', prompt: 'Tap the point (Q, P).' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, t = f.t('ans');
      drawDM(f, S, D); drawAC(f, S, D);
      DI.tapGhost(f, D);
      if (t > 0) {
        D.dot(s.Q, s.P, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { D.drop(s.Q, s.P, { op: f.t('lab'), reg: false }); D.near(s.Q, s.P, 'P = AC: Q = ' + s.Q + ', P = ' + money(s.P), { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 130 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, s.Q, s.P) : 1e9, k = DI.pxScore(d, 14, 60);
      var low = g && DI.pxDist(S, g.x, g.y, p.r1, p.a - p.r1) < 18, mc = g && DI.pxDist(S, g.x, g.y, p.a - p.c, p.c) < 18;
      var msg = k > 0.8 ? 'Right: demand meets AC, so the firm just breaks even.' : low ? 'Demand crosses AC twice. The firm also breaks even there, but the regulator wants the lowest price, the crossing further right.' : mc ? 'That is marginal-cost pricing: efficient, but the firm loses its fixed cost and needs a subsidy.' : 'The break-even price is where demand meets the AC curve.';
      return {
        total: 100 * k, msg: msg,
        rows: [['Q', g ? num(g.x, 2) : '-', s.Q], ['P', g ? money(g.y) : '-', money(s.P)]],
        why: 'Average-cost pricing sets P = AC: ' + p.a + ' - Q = ' + p.c + ' + ' + p.F + '/Q, so Q<sup>2</sup> - ' + (p.a - p.c) + 'Q + ' + p.F + ' = 0, with roots Q = ' + p.r1 + ' and Q = ' + p.r2 + '. The lower price goes with the larger quantity: Q = ' + p.r2 + ', P = ' + money(s.P) + '. Profit is zero; some deadweight loss remains, because units between ' + p.r2 + ' and ' + (p.a - p.c) + ' are worth more than MC but are not produced.'
      };
    }
  });

  /* =====================================================================
     9c  Marginal-cost pricing: tap the firm's loss
     ===================================================================== */
  var t9c = DI.task({
    key: 'w9c', topic: 'Marginal-cost pricing',
    gen: function (rng) { var p = genNM(rng); if (!p) return null; var Qc = p.a - p.c; if (p.F / Qc < 1) return null; return p; },
    solve: function (p) {
      var Qc = p.a - p.c, A = p.c + p.F / Qc;
      return { Qc: Qc, A: A, regions: [
        { id: 'loss', name: 'firm\'s loss', short: 'loss', pts: DI.box(0, p.c, Qc, A), fill: C.red, tc: C.tRed },
        { id: 'vc', name: 'variable cost, covered by revenue', short: 'revenue = VC', pts: DI.box(0, 0, Qc, p.c), fill: C.grey, tc: C.soft }
      ] };
    },
    domain: dom,
    question: 'The regulator forces price down to marginal cost. Tap the area that is the firm\'s loss.',
    setup: function (f) { var p = f.p, s = f.sol; return 'Demand is <b>P = ' + p.a + ' - Q</b> and <b>TC = ' + p.F + ' + ' + p.c + 'Q</b>, so AC = ' + p.c + ' + ' + p.F + '/Q (red). At P = MC = ' + money(p.c) + ' buyers take ' + s.Qc + ' units. Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base();
      DI.showRegions(f, S, D, s.regions, 'loss', f.t('ans'));
      drawDM(f, S, D); drawAC(f, S, D);
      D.line(s.Qc, 0, s.Qc, s.A, { c: C.ink, w: 2.5, dash: '5 5', pr: b, reg: false });
      D.line(0, s.A, s.Qc, s.A, { c: C.tRed, w: 2, dash: '4 5', pr: b, reg: false });
      D.dot(s.Qc, p.c, { c: C.ink, r: 7, pr: b });
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, 'loss');
      return {
        total: r.total, msg: r.total ? 'Right: the gap between AC and the price, on every unit.' : r.msg + ' The loss is (AC - P) &times; Q: between the price and AC at Q = ' + s.Qc + '.',
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', 'loss'], ['Loss', '', money(p.F)]],
        why: 'At P = MC = ' + money(p.c) + ' output is efficient (' + s.Qc + ' units), but AC there is ' + money(s.A) + ', so price falls short of average cost by ' + money(s.A - p.c) + ' and the loss is ' + money(s.A - p.c) + ' &times; ' + s.Qc + ' = ' + money(p.F) + ': exactly the fixed cost. Each unit covers its own marginal cost; nothing is left over for the fixed cost. Without a subsidy the firm would not stay in business.'
      };
    }
  });

  DI.week(9, { tasks: [t9a, t9b, t9c] });
})();
