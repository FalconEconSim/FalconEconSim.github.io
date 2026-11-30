/* Draw It, week 4: the unit-elastic point of a straight-line demand curve, the change in consumer surplus,
 * kinked market demand. Textbook chapter 4 (4.2, 4.4, 4.5.2, 4.6.1). Demand is written Q = a - bP, with the
 * price on the vertical axis; its unit-elastic point is the midpoint, P = a/(2b), Q = a/2. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum, DEM = C.blue;
  function qText(a, b) { return 'Q = ' + num(a) + ' - ' + (b === 1 ? '' : num(b)) + 'P'; }
  function nice(v) { var s = v > 80 ? 20 : v > 40 ? 10 : v > 20 ? 5 : v > 10 ? 2 : 1; return { M: Math.ceil(v * 1.08 / s) * s, s: s }; }
  function dom(Qmax, Pmax) { var x = nice(Qmax), y = nice(Pmax); return { X: x.M, Y: y.M, xs: x.s, ys: y.s }; }

  /* =====================================================================
     4a  Where is demand unit elastic (and revenue highest)?
     ===================================================================== */
  var t4a = DI.task({
    key: 'w4a', topic: 'The unit-elastic point',
    gen: function (rng) {
      var b = DI.pick(rng, [1, 2, 4, 5, 10]), ch = DI.pick(rng, [8, 10, 12, 16, 20, 24]), a = b * ch;
      if (a > 200 || a < 16 || a % 2) return null;
      return { a: a, b: b, ask: DI.pick(rng, ['unit', 'rev']) };
    },
    solve: function (p) { return { Q: p.a / 2, P: p.a / (2 * p.b), ch: p.a / p.b }; },
    domain: function (p) { return dom(p.a, p.a / p.b); },
    question: function (f) { return f.p.ask === 'unit' ? 'Tap the point on this demand curve where demand is unit elastic.' : 'Tap the point on this demand curve where total revenue is highest.'; },
    setup: function (f) { var p = f.p; return 'Demand is <b>' + qText(p.a, p.b) + '</b>: buyers take ' + num(p.a) + ' units at a zero price and none at ' + money(p.a / p.b) + ' or more.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'The point', prompt: 'Tap a point on the demand curve. You can drag it after.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      D.line(0, s.ch, p.a, 0, { c: DEM, w: 5, pr: b });
      if (b > 0.9) D.label('D: ' + qText(p.a, p.b), D.along(function (q) { return (p.a - q) / p.b; }, [0.75 * p.a, 0.85 * p.a, 0.65 * p.a], 12), { c: C.tBlue, size: S.fs });
      DI.tapGhost(f, D);
      if (t > 0) {
        D.line(0, s.ch, s.Q, s.P, { c: C.red, w: 9, op: 0.3 * t, reg: false, layer: 'under' });
        D.line(s.Q, s.P, p.a, 0, { c: C.green, w: 9, op: 0.3 * t, reg: false, layer: 'under' });
        D.dot(s.Q, s.P, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.drop(s.Q, s.P, { op: l, reg: false });
          D.near(s.Q, s.P, 'unit elastic: Q = ' + num(s.Q) + ', P = ' + money(s.P), { c: C.ink, size: S.ls, op: l, d: 18, ring: 120 });
          D.near(s.Q * 0.4, (p.a - s.Q * 0.4) / p.b, 'elastic', { c: C.tRed, size: S.ss, op: l, ring: 60 });
          D.near(s.Q * 1.6, (p.a - s.Q * 1.6) / p.b, 'inelastic', { c: C.tGreen, size: S.ss, op: l, ring: 60 });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S;
      var d = g ? DI.pxDist(S, g.x, g.y, s.Q, s.P) : 1e9, k = DI.pxScore(d, 14, 70), msg;
      if (k > 0.8) msg = p.ask === 'unit' ? 'Right: the midpoint of a straight-line demand curve.' : 'Right: revenue peaks where demand is unit elastic, the midpoint.';
      else if (!g) msg = '';
      else msg = (g.y > s.P ? 'Above the midpoint demand is elastic' + (p.ask === 'rev' ? ', so a price cut would still raise revenue' : '') : 'Below the midpoint demand is inelastic' + (p.ask === 'rev' ? ', so a price rise would still raise revenue' : '')) + '. The answer is halfway down the line.';
      return {
        total: 100 * k, msg: msg,
        rows: [['Q', g ? num(g.x, 1) : '-', num(s.Q)], ['P', g ? money(g.y) : '-', money(s.P)], ['Revenue there', g ? money(g.x * g.y) : '-', money(s.Q * s.P)]],
        why: 'On Q = a - bP the elasticity is -bP/Q. Setting it to -1 gives bP = a - bP, so P = a/(2b) = ' + money(s.P) + ' and Q = a/2 = ' + num(s.Q) + ': the midpoint. Above it demand is elastic (|elasticity| > 1) and a price cut raises revenue; below it demand is inelastic and a price rise raises revenue, so revenue P &times; Q is highest at the midpoint (' + money(s.P * s.Q) + ').'
      };
    }
  });

  /* =====================================================================
     4b  The price changes: tap the change in consumer surplus (the band under demand)
     ===================================================================== */
  var t4b = DI.task({
    key: 'w4b', topic: 'The change in consumer surplus',
    gen: function (rng) {
      var b = DI.pick(rng, [1, 2, 5]), ch = DI.pick(rng, [10, 12, 15, 20]), a = b * ch;
      var P0 = DI.ri(rng, 2, ch - 5), P1 = P0 + DI.pick(rng, [2, 3, 4, -2]);
      if (P1 < 1 || P1 > ch - 2 || Math.abs(P1 - P0) < 2) return null;
      return { a: a, b: b, P0: P0, P1: P1 };
    },
    solve: function (p) {
      var ch = p.a / p.b, Ph = Math.max(p.P0, p.P1), Pl = Math.min(p.P0, p.P1), Qh = p.a - p.b * Ph, Ql = p.a - p.b * Pl, P1 = p.P1, Q1 = p.a - p.b * P1;
      var regions = [
        { id: 'cs', name: 'consumer surplus that buyers keep', short: 'CS kept', pts: [[0, ch], [Qh, Ph], [0, Ph]], fill: C.blue, tc: C.tBlue },
        { id: 'band', name: 'change in consumer surplus', short: 'change in CS', pts: [[0, Ph], [Qh, Ph], [Ql, Pl], [0, Pl]], fill: C.red, tc: C.tRed },
        { id: 'spend', name: 'what buyers spend at the ' + (P1 > p.P0 ? 'old' : 'new') + ' lower price', short: 'spending', pts: DI.box(0, 0, Ql, Pl), fill: C.grey, tc: C.soft }
      ];
      var dCS = (Ph - Pl) * Qh + 0.5 * (Ph - Pl) * (Ql - Qh);
      return { ch: ch, Ph: Ph, Pl: Pl, Qh: Qh, Ql: Ql, regions: regions, dCS: dCS, rise: p.P1 > p.P0 };
    },
    domain: function (p) { return dom(p.a, p.a / p.b); },
    question: function (f) { return 'The price ' + (f.sol.rise ? 'rises' : 'falls') + ' from ' + money(f.p.P0) + ' to ' + money(f.p.P1) + '. Tap the area that is the ' + (f.sol.rise ? 'consumer surplus buyers lose' : 'consumer surplus buyers gain') + '.'; },
    setup: function (f) { var p = f.p; return 'Demand is <b>' + qText(p.a, p.b) + '</b>. The two dashed lines are the old and new prices. Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      DI.showRegions(f, S, D, s.regions, 'band', t);
      D.line(0, s.ch, p.a, 0, { c: DEM, w: 5, pr: b });
      if (b > 0.9) D.label('D', D.along(function (q) { return (p.a - q) / p.b; }, [0.8 * p.a, 0.9 * p.a], 12), { c: C.tBlue, size: S.fs });
      [p.P0, p.P1].forEach(function (P, i) {
        D.line(0, P, S.X, P, { c: C.ink, w: 2.5, dash: '8 7', pr: b, layer: 'over', reg: false });
        if (b > 0.5) D.label((i ? 'new ' : 'old ') + money(P), [{ x: S.x1 - 6, y: S.y(P) + (P === s.Ph ? -10 : 24), anchor: 'end' }], { c: C.ink, size: S.ss, prio: 0 });
      });
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, 'band');
      return {
        total: r.total, msg: r.total ? 'Right: the band between the two prices, under demand.' : r.msg + ' The change is the band between the two price lines, under the demand curve.',
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', 'change in CS'], ['Change in CS', '', (s.rise ? '-' : '+') + money(s.dCS)]],
        why: 'Consumer surplus is the area under demand and above the price. When the price ' + (s.rise ? 'rises' : 'falls') + ' it ' + (s.rise ? 'loses' : 'gains') + ' the band between ' + money(s.Pl) + ' and ' + money(s.Ph) + ': a rectangle (' + money(s.Ph - s.Pl) + ' &times; ' + num(s.Qh) + ', the buyers who buy at both prices) plus a triangle (&frac12; &times; ' + money(s.Ph - s.Pl) + ' &times; ' + num(s.Ql - s.Qh) + ', the buyers who buy only at the lower price). Total ' + money(s.dCS) + '.'
      };
    }
  });

  /* =====================================================================
     4c  Two buyers: where does market demand kink, and where does it end?
     ===================================================================== */
  var t4c = DI.task({
    key: 'w4c', topic: 'Kinked market demand',
    gen: function (rng) {
      var c1 = DI.ri(rng, 4, 8), c2 = c1 + DI.ri(rng, 3, 6), b1 = DI.pick(rng, [1, 2, 3]), b2 = DI.pick(rng, [1, 2]);
      var a1 = b1 * c1, a2 = b2 * c2;
      if (a1 + a2 > 40 || c2 > 16 || a1 < 4) return null;
      return { a1: a1, b1: b1, a2: a2, b2: b2 };
    },
    solve: function (p) { var c1 = p.a1 / p.b1, c2 = p.a2 / p.b2; return { c1: c1, c2: c2, kq: p.a2 - p.b2 * c1, Qend: p.a1 + p.a2 }; },
    domain: function (p) { return dom(p.a1 + p.a2, p.a2 / p.b2); },
    question: 'Build the market demand curve: tap its kink, then the point where it reaches the quantity axis.',
    setup: function (f) { var p = f.p; return 'Two buyers. Buyer 1: <b>Q<sub>1</sub> = ' + num(p.a1) + ' - ' + (p.b1 === 1 ? '' : p.b1) + 'P</b>. Buyer 2: <b>Q<sub>2</sub> = ' + num(p.a2) + ' - ' + (p.b2 === 1 ? '' : p.b2) + 'P</b>. Their demand curves are drawn thin. Market demand adds the quantities at each price.'; },
    steps: [
      { kind: 'place', key: 'k', label: 'The kink', prompt: 'Tap the kink of market demand.' },
      { kind: 'place', key: 'e', label: 'Where it ends', prompt: 'Tap where market demand reaches the quantity axis (P = 0).' }
    ],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), g = f.g;
      D.line(0, s.c1, p.a1, 0, { c: C.orange, w: 3, pr: b }); D.line(0, s.c2, p.a2, 0, { c: C.green, w: 3, pr: b });
      if (b > 0.9) {
        D.label('buyer 1', D.along(function (q) { return (p.a1 - q) / p.b1; }, [0.6 * p.a1, 0.4 * p.a1, 0.8 * p.a1], 10, 'below'), { c: C.tOrange, size: S.ss });
        D.label('buyer 2', D.along(function (q) { return (p.a2 - q) / p.b2; }, [0.7 * p.a2, 0.5 * p.a2, 0.85 * p.a2], 10), { c: C.tGreen, size: S.ss });
      }
      if (f.ghostOn()) { if (g.k) D.ghost(g.k.x, g.k.y, { op: f.gOp() }); if (g.e) D.ghost(g.e.x, g.e.y, { op: f.gOp() }); }
      if (t > 0) {
        D.path([[0, s.c2], [s.kq, s.c1], [s.Qend, 0]], { c: DEM, w: 5, pr: t });
        D.dot(s.kq, s.c1, { c: C.ink, r: 8, pr: t }); D.dot(s.Qend, 0, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.near(s.kq, s.c1, 'kink (' + num(s.kq) + ', ' + money(s.c1) + ')', { c: C.ink, size: S.ls, op: l, d: 18, ring: 120 });
          D.label('Q = ' + num(s.Qend), [{ x: S.x(s.Qend), y: S.y0 - 26, anchor: 'end' }], { c: C.ink, size: S.ls, op: l, prio: 0 });
          D.label('market D', D.along(function (q) { return q <= s.kq ? s.c2 - q / p.b2 : (s.Qend - q) / (p.b1 + p.b2); }, [0.75 * s.Qend, 0.85 * s.Qend], 12), { c: C.tBlue, size: S.fs, op: l });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kK = g.k ? DI.pxScore(DI.pxDist(S, g.k.x, g.k.y, s.kq, s.c1), 14, 60) : 0, kE = g.e ? DI.pxScore(DI.pxDist(S, g.e.x, g.e.y, s.Qend, 0), 14, 60) : 0;
      var cross = null; if (Math.abs(p.b1 - p.b2) > 1e-9) { var P = (p.a1 - p.a2) / (p.b1 - p.b2); if (P > 0) cross = [p.a1 - p.b1 * P, P]; }
      var msg = kK > 0.8 && kE > 0.8 ? 'Right on both.' :
        (kK > 0.8 ? '' : (cross && g.k && DI.pxDist(S, g.k.x, g.k.y, cross[0], cross[1]) < 20 ? 'Where the two curves cross is not the kink. ' : '') + 'The kink is at buyer 1\'s choke price, ' + money(s.c1) + ', where buyer 1 enters; market demand there is buyer 2\'s quantity alone. ') +
        (kE > 0.8 ? '' : 'At P = 0 both buyers buy their most: ' + num(p.a1) + ' + ' + num(p.a2) + '.');
      return {
        total: 50 * kK + 50 * kE, msg: msg,
        rows: [['Kink', g.k ? '(' + num(g.k.x, 1) + ', ' + money(g.k.y) + ')' : '-', '(' + num(s.kq) + ', ' + money(s.c1) + ')'], ['Ends at Q', g.e ? num(g.e.x, 1) : '-', num(s.Qend)]],
        why: 'Add quantities sideways (horizontally) at each price. Above ' + money(s.c1) + ' only buyer 2 buys, so market demand is Q = ' + num(p.a2) + ' - ' + (p.b2 === 1 ? '' : p.b2) + 'P, from ' + money(s.c2) + ' down to ' + money(s.c1) + '. At ' + money(s.c1) + ' buyer 1 enters: that is the kink, at Q = ' + num(s.kq) + '. Below it Q = ' + num(p.a1 + p.a2) + ' - ' + num(p.b1 + p.b2) + 'P, which reaches ' + num(s.Qend) + ' at P = 0.'
      };
    }
  });

  DI.week(4, { tasks: [t4a, t4b, t4c] });
})();
