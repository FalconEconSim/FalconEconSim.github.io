/* Draw It, week 8: price controls, monopoly (MR, the two-step rule, the welfare areas) and tariffs.
 * Textbook chapter 8 (8.2.2, 8.2.3, 8.3.2, 8.4). Colours as on week8-viz: demand blue, supply green, MC orange,
 * MR purple dashed; CS blue, PS / profit gold, DWL red, tariff revenue slate. Plum is the student. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp;
  var PLUM = C.plum, DEM = C.blue, SUP = C.green, MC = C.orange, MR = C.purple, SLATE = '#2c3e50';
  var line = DI.line, at = DI.at, qAt = DI.qAt, meet = DI.meet, box = DI.box;

  function eqn(l, nm) { var b = Math.abs(l.b), s = b === 1 ? 'Q' : b === 0.5 ? 'Q/2' : num(b) + 'Q'; return (nm ? nm + ': ' : '') + 'P = ' + num(l.a) + (l.b < 0 ? ' - ' : ' + ') + s; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* =====================================================================
     8a  A price ceiling or floor: tap the deadweight loss (or CS, or PS)
     ===================================================================== */
  var t8a = DI.task({
    key: 'w8a', topic: 'Price controls and surplus',
    gen: function (rng) {
      var bD = DI.pick(rng, [1, 1, 0.5, 2]), bS = DI.pick(rng, [1, 1, 0.5, 2]);
      var Qe = DI.ri(rng, 6, 11), Pe = DI.ri(rng, 9, 14), a = Pe + bD * Qe, c = Pe - bS * Qe;
      if (a > 30 || c < 1 || a / bD > 30) return null;
      var ceil = rng() < 0.5, gap = DI.pick(rng, [2, 3, 4]), P = ceil ? Pe - gap : Pe + gap;
      var Qt = Math.min(qAt(line(a, -bD), P), qAt(line(c, bS), P));
      if (Qt < 2.5 || Qe - Qt < 1.5) return null;
      var ask = DI.pick(rng, ['dwl', 'dwl', 'dwl', 'cs', 'ps']);
      return { a: a, bD: bD, c: c, bS: bS, Qe: Qe, Pe: Pe, ceil: ceil, P: P, ask: ask };
    },
    solve: function (p) {
      var d = line(p.a, -p.bD), s = line(p.c, p.bS), Qt = Math.min(qAt(d, p.P), qAt(s, p.P));
      var Pd = at(d, Qt), Ps = at(s, Qt);
      var regions = [
        { id: 'cs', name: 'consumer surplus', short: 'CS', pts: [[0, p.a], [Qt, Pd], [Qt, p.P], [0, p.P]], fill: C.blue, tc: C.tBlue },
        { id: 'ps', name: 'producer surplus', short: 'PS', pts: [[0, p.P], [Qt, p.P], [Qt, Ps], [0, p.c]], fill: C.gold, tc: C.tGold },
        { id: 'dwl', name: 'deadweight loss', short: 'DWL', pts: [[Qt, Pd], [p.Qe, p.Pe], [Qt, Ps]], fill: C.red, tc: C.tRed }
      ];
      var CS = 0.5 * (p.a - Pd) * Qt + (Pd - p.P) * Qt, PS = (p.P - p.c) * Qt - 0.5 * (Ps - p.c) * Qt, DWL = 0.5 * (Pd - Ps) * (p.Qe - Qt);
      return { Qt: Qt, Pd: Pd, Ps: Ps, regions: regions, CS: CS, PS: PS, DWL: DWL };
    },
    domain: function (p) { return { X: 20, Y: Math.max(20, Math.ceil((p.a + 2) / 4) * 4), xs: 4, ys: 4 }; },
    question: function (f) { var p = f.p, w = { dwl: 'the deadweight loss', cs: 'the consumer surplus', ps: 'the producer surplus' }[p.ask]; return 'A price ' + (p.ceil ? 'ceiling' : 'floor') + ' of ' + money(p.P) + ' is imposed. Tap ' + w + ' under the ' + (p.ceil ? 'ceiling' : 'floor') + '.'; },
    setup: function (f) { var p = f.p; return 'Demand is <b>' + eqn(line(p.a, -p.bD), 'D') + '</b> and supply is <b>' + eqn(line(p.c, p.bS), 'S') + '</b>; without the rule they cross at P* = ' + money(p.Pe) + ', Q* = ' + p.Qe + '. Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it. You can drag the point after.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      DI.showRegions(f, S, D, s.regions, p.ask, t);
      var d = line(p.a, -p.bD), sp = line(p.c, p.bS);
      DI.drawLine(D, S, d, { c: DEM, w: 5, pr: b }); DI.drawLine(D, S, sp, { c: SUP, w: 5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'D', d, [0.75, 0.85, 0.65, 0.92], { c: C.tBlue }); DI.nameLine(D, S, 'S', sp, [0.85, 0.75, 0.92], { c: C.tGreen }); }
      D.line(0, p.P, S.X, p.P, { c: C.ink, w: 2.5, dash: '8 7', pr: b, layer: 'over' });
      if (b > 0.5) DI.nameH(D, S, (p.ceil ? 'ceiling ' : 'floor ') + money(p.P), p.P, { c: C.ink, size: S.ls });
      D.dot(p.Qe, p.Pe, { c: C.ink, r: 6, pr: b, op: 0.7 });
      if (t > 0) { D.line(s.Qt, 0, s.Qt, s.Pd, { c: C.ink, w: 2.5, dash: '5 5', pr: t, reg: false }); D.xval(s.Qt, 'Q = ' + num(s.Qt, 2), { c: C.ink, op: t }); }
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, p.ask);
      var hint = '';
      if (r.total < 100 && p.ask === 'dwl') hint = ' It is the triangle between demand and supply, from the ' + num(s.Qt, 2) + ' units that trade out to Q* = ' + p.Qe + '.';
      return {
        total: r.total, msg: r.msg + hint,
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', s.regions.filter(function (x) { return x.id === p.ask; })[0].short], ['Units traded', '', num(s.Qt, 2)], ['DWL', '', money(s.DWL)]],
        why: 'A ' + (p.ceil ? 'ceiling binds below P*: buyers want more than sellers supply, so the quantity traded is the quantity supplied, ' : 'floor binds above P*: sellers want to sell more than buyers buy, so the quantity traded is the quantity demanded, ') + num(s.Qt, 2) + ' units. ' +
          'CS is the area under demand and above the ' + money(p.P) + ' price on those units (' + money(s.CS) + '); PS is the area above supply and below the price (' + money(s.PS) + '). ' +
          'Units ' + num(s.Qt, 2) + ' to ' + p.Qe + ' are worth more to buyers than they cost sellers but are no longer traded: DWL = &frac12; &times; ' + num(p.Qe - s.Qt, 2) + ' &times; ' + money(s.Pd - s.Ps) + ' = <b>' + money(s.DWL) + '</b>.'
      };
    }
  });

  /* monopoly numbers: D: P = a - bQ, MC = c, Q_M = (a - c)/2b */
  function genMono(rng) {
    var b = DI.pick(rng, [1, 1, 0.5, 2]), a = DI.ri(rng, 6, 14) * 2, c = DI.ri(rng, 1, 6) * 2;
    if (a - c < 8) return null;
    var X = a / b; if (X > 30 || X < 10) return null;
    var Qm = (a - c) / (2 * b); if (Qm !== Math.round(Qm * 2) / 2) return null;
    return { a: a, b: b, c: c };
  }
  function solveMono(p) {
    var Qm = (p.a - p.c) / (2 * p.b), Pm = p.a - p.b * Qm, Qc = (p.a - p.c) / p.b;
    return { Qm: Qm, Pm: Pm, Qc: Qc, mr0: p.a / (2 * p.b), CS: 0.5 * Qm * (p.a - Pm), PI: (Pm - p.c) * Qm, DWL: 0.5 * (Qc - Qm) * (Pm - p.c) };
  }
  function monoDom(p) { var X = Math.ceil(p.a / p.b / 4) * 4; return { X: X, Y: Math.ceil((p.a + 2) / 4) * 4, xs: X > 20 ? 4 : 2, ys: 4 }; }
  function drawMono(f, S, D, o) {
    var p = f.p, b = f.base(), d = line(p.a, -p.b);
    DI.drawLine(D, S, d, { c: DEM, w: 5, pr: b });
    D.line(0, p.c, S.X, p.c, { c: MC, w: 4.5, pr: b });
    if (b > 0.9) { DI.nameLine(D, S, 'D', d, [0.15, 0.25, 0.08], { c: C.tBlue, pref: 'aboveOnly' }); DI.nameH(D, S, 'MC = ' + money(p.c), p.c, { c: C.tOrange }); }
    if (o && o.mr) {
      D.line(0, p.a, p.a / (2 * p.b), 0, { c: MR, w: 4, dash: '10 7', pr: o.mr });
      DI.nameLine(D, S, 'MR', line(p.a, -2 * p.b), [0.3, 0.25, 0.35], { c: C.tPurple, op: o.mr, pref: 'below' });
    }
  }

  /* =====================================================================
     8b  Monopoly: draw MR, then tap the monopoly price and quantity
     ===================================================================== */
  var t8b = DI.task({
    key: 'w8b', topic: 'The monopoly two-step',
    gen: genMono, solve: solveMono, domain: monoDom,
    question: 'Draw marginal revenue, then tap the monopolist\'s price and quantity.',
    setup: function (f) { var p = f.p; return 'A monopolist faces demand <b>' + eqn(line(p.a, -p.b), 'D') + '</b> and has a constant marginal cost of <b>' + money(p.c) + '</b>. MR starts where demand starts; drag its plum end along the quantity axis to where MR reaches zero.'; },
    steps: [
      { kind: 'drag', label: 'The MR curve', prompt: 'Drag the round plum handle on the quantity axis to where MR hits zero.', check: function (f) { return f.g.mm || 'Drag the knob on the quantity axis.'; } },
      { kind: 'place', key: 'pt', label: 'The monopoly price and quantity', prompt: 'Tap the point (Q, P) the monopolist picks.' }
    ],
    initGuess: function (f) { return { mr: f.dom.X * 0.85, mm: false, pt: null }; },
    handles: function (f, S) {
      // MR is locked once the student moves on to the tap step, so a tap near the axis never grabs its knob
      if (!f.predicting || f.cur > 0) return [];
      return [DI.axisKnob(f, S, 'x', f.g.mr, function (f, X) { f.g.mr = clamp(X, 0.5, f.dom.X); f.g.mm = true; }, { step: 0, active: !f.g.mm, id: 'mr', tag: function (f) { return 'MR = 0 at Q = ' + num(f.g.mr, 1); } })];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans');
      drawMono(f, S, D, { mr: t });
      if (f.predicting) {
        D.line(0, p.a, g.mr, 0, { c: PLUM, w: 4, layer: 'over' });
        if (g.mm) DI.nameLine(D, S, 'your MR', line(p.a, -p.a / g.mr), [0.25, 0.35, 0.15], { c: PLUM, size: S.ss, pref: 'below' });
      } else if (f.ghostOn()) {
        D.line(0, p.a, g.mr, 0, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      }
      DI.tapGhost(f, D);
      var l = f.t('lab');
      if (l > 0) {
        D.line(s.Qm, 0, s.Qm, s.Pm, { c: C.ink, w: 2.5, dash: '5 5', pr: l, reg: false });
        D.line(0, s.Pm, s.Qm, s.Pm, { c: C.ink, w: 2.5, dash: '5 5', pr: l, reg: false });
        D.dot(s.Qm, p.c, { c: MR, r: 7, pr: l });
        D.dot(s.Qm, s.Pm, { c: C.ink, r: 8, pr: l });
        D.near(s.Qm, s.Pm, 'Q_M = ' + num(s.Qm) + ', P_M = ' + money(s.Pm), { c: C.ink, size: S.ls, op: l, d: 18, ring: 120 });
      }
    },
    reveal: function () { return [['ghost', 0, 350], ['ans', 250, 900], ['lab', 1000, 600]]; },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kM = Kit.Score.lin(g.mr - s.mr0, 0.4, s.mr0 * 0.5);
      var d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.Qm, s.Pm) : 1e9, kP = DI.pxScore(d, 16, 80);
      var total = 35 * kM + 65 * kP, msg;
      var onMC = g.pt && DI.pxDist(S, g.pt.x, g.pt.y, s.Qm, p.c) < 22, comp = g.pt && DI.pxDist(S, g.pt.x, g.pt.y, s.Qc, p.c) < 22;
      if (kP > 0.8) msg = kM > 0.8 ? 'Both steps right: MR = MC gives the quantity, and the price is read up on demand.' : 'The price and quantity are right, but your MR is off: for a straight demand line MR is twice as steep, so it hits zero at half the demand intercept.';
      else if (onMC) msg = 'You found Q<sub>M</sub> but read the price off MR = MC. Step 2: go straight up from Q<sub>M</sub> to the demand curve.';
      else if (comp) msg = 'That is the competitive outcome, P = MC. A monopolist restricts output to where MR = MC.';
      else msg = 'Step 1: Q<sub>M</sub> is where MR crosses MC. Step 2: the price is on demand directly above it.' + (kM > 0.8 ? '' : ' MR hits zero at Q = ' + num(s.mr0) + ', half of where demand does.');
      return {
        total: total, msg: msg,
        rows: [['MR hits zero at', num(g.mr, 1), num(s.mr0)], ['Quantity Q_M', g.pt ? num(g.pt.x, 1) : '-', num(s.Qm)], ['Price P_M', g.pt ? money(g.pt.y) : '-', money(s.Pm)]],
        why: 'With demand ' + eqn(line(p.a, -p.b)) + ', revenue is TR = (' + num(p.a) + ' - ' + (p.b === 1 ? '' : num(p.b)) + 'Q)Q, so <b>MR = ' + num(p.a) + ' - ' + num(2 * p.b) + 'Q</b>: same intercept, twice the slope. ' +
          'Step 1: MR = MC gives ' + num(p.a) + ' - ' + num(2 * p.b) + 'Q = ' + num(p.c) + ', so Q<sub>M</sub> = ' + num(s.Qm) + '. Step 2: read the price up on demand, never off MR: P<sub>M</sub> = ' + money(s.Pm) + '. The firm charges ' + money(s.Pm - p.c) + ' over marginal cost.'
      };
    }
  });

  /* =====================================================================
     8c  Monopoly welfare: tap the DWL (or the profit, or the CS)
     ===================================================================== */
  var t8c = DI.task({
    key: 'w8c', topic: 'Monopoly welfare areas',
    gen: function (rng) { var p = genMono(rng); if (!p) return null; p.ask = DI.pick(rng, ['dwl', 'dwl', 'pi', 'cs']); return p; },
    solve: function (p) {
      var s = solveMono(p);
      s.regions = [
        { id: 'cs', name: 'consumer surplus', short: 'CS', pts: [[0, p.a], [s.Qm, s.Pm], [0, s.Pm]], fill: C.blue, tc: C.tBlue },
        { id: 'pi', name: 'monopoly profit', short: 'profit', pts: box(0, p.c, s.Qm, s.Pm), fill: C.gold, tc: C.tGold },
        { id: 'dwl', name: 'deadweight loss', short: 'DWL', pts: [[s.Qm, s.Pm], [s.Qc, p.c], [s.Qm, p.c]], fill: C.red, tc: C.tRed }
      ];
      return s;
    },
    domain: monoDom,
    question: function (f) { return 'Tap the ' + { dwl: 'deadweight loss of monopoly', pi: 'monopolist\'s profit', cs: 'consumer surplus under monopoly' }[f.p.ask] + '.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Demand is <b>' + eqn(line(p.a, -p.b), 'D') + '</b>, marginal cost is a constant <b>' + money(p.c) + '</b> (no fixed cost). The monopolist sets MR = MC and sells Q<sub>M</sub> = ' + num(s.Qm) + ' at P<sub>M</sub> = ' + money(s.Pm) + ' (the black point). Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base();
      DI.showRegions(f, S, D, s.regions, p.ask, f.t('ans'));
      drawMono(f, S, D, { mr: b });
      D.line(s.Qm, 0, s.Qm, s.Pm, { c: C.ink, w: 2.5, dash: '5 5', pr: b, reg: false });
      D.line(0, s.Pm, s.Qm, s.Pm, { c: C.ink, w: 2.5, dash: '5 5', pr: b, reg: false });
      D.dot(s.Qm, s.Pm, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) { D.xval(s.Qm, 'Q_M', { c: C.ink }); D.yval(s.Pm, 'P_M', { c: C.ink }); }
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, p.ask), extra = '';
      if (r.total < 100 && p.ask === 'dwl') extra = ' It is the triangle between demand and MC, from Q<sub>M</sub> out to the competitive quantity ' + num(s.Qc) + '.';
      if (r.total < 100 && p.ask === 'pi') extra = ' Profit is the rectangle (P<sub>M</sub> - MC) &times; Q<sub>M</sub>.';
      return {
        total: r.total, msg: r.msg + extra,
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', s.regions.filter(function (x) { return x.id === p.ask; })[0].short], ['CS / profit / DWL', '', money(s.CS) + ' / ' + money(s.PI) + ' / ' + money(s.DWL)]],
        why: 'Under monopoly buyers keep only the triangle above P<sub>M</sub>: CS = ' + money(s.CS) + '. The gold rectangle, (' + money(s.Pm) + ' - ' + money(p.c) + ') &times; ' + num(s.Qm) + ' = ' + money(s.PI) + ', is profit: surplus transferred from consumers to the firm. ' +
          'The red triangle is the deadweight loss: units ' + num(s.Qm) + ' to ' + num(s.Qc) + ' are worth more than MC to buyers but are never made, so &frac12; &times; ' + num(s.Qc - s.Qm) + ' &times; ' + money(s.Pm - p.c) + ' = <b>' + money(s.DWL) + '</b> is lost to everyone.'
      };
    }
  });

  /* =====================================================================
     8d  A tariff: tap the tariff revenue, a deadweight-loss triangle, or the producers' gain
     ===================================================================== */
  var t8d = DI.task({
    key: 'w8d', topic: 'Tariff areas',
    aspect: 0.82, narrowAspect: 1.15,
    gen: function (rng) {
      var bS = DI.pick(rng, [1, 0.5]), a = DI.ri(rng, 22, 30), b = DI.ri(rng, 2, 6);
      var Pe = (a * 1 + b / bS) / (1 + 1 / bS);   // a - Q = b + bS Q
      var Pw = DI.ri(rng, Math.ceil(b + 2), Math.floor(Pe - 4)), t = DI.pick(rng, [4, 5, 6]);
      if (!(Pw + t < Pe - 1)) return null;
      var Qs0 = (Pw - b) / bS, Qs = (Pw + t - b) / bS, Qd = a - Pw - t, Qd0 = a - Pw;
      if (Qs0 < 2 || Qd - Qs < 3 || Qd0 > 28) return null;
      return { a: a, b: b, bS: bS, Pw: Pw, t: t, ask: DI.pick(rng, ['rev', 'dwl', 'dwl', 'ps']) };
    },
    solve: function (p) {
      var Pt = p.Pw + p.t, Qs0 = (p.Pw - p.b) / p.bS, Qs = (Pt - p.b) / p.bS, Qd = p.a - Pt, Qd0 = p.a - p.Pw;
      var regions = [
        { id: 'ps', name: 'gain to home producers', short: 'PS gain', pts: [[0, p.Pw], [Qs0, p.Pw], [Qs, Pt], [0, Pt]], fill: C.gold, tc: C.tGold, at: [Qs0 * 0.45, (p.Pw + Pt) / 2] },
        { id: 'dwl', name: 'deadweight loss (too much home production)', short: 'DWL', pts: [[Qs0, p.Pw], [Qs, Pt], [Qs, p.Pw]], fill: C.red, tc: C.tRed, label: false },
        { id: 'rev', name: 'tariff revenue', short: 'revenue', pts: box(Qs, p.Pw, Qd, Pt), fill: SLATE, tc: SLATE },
        { id: 'dwl2', name: 'deadweight loss (too little consumption)', short: 'DWL', pts: [[Qd, Pt], [Qd0, p.Pw], [Qd, p.Pw]], fill: C.red, tc: C.tRed, label: false }
      ];
      return { Pt: Pt, Qs0: Qs0, Qs: Qs, Qd: Qd, Qd0: Qd0, regions: regions, rev: p.t * (Qd - Qs), dwl1: 0.5 * (Qs - Qs0) * p.t, dwl2: 0.5 * (Qd0 - Qd) * p.t, psg: p.t * (Qs0 + Qs) / 2 };
    },
    domain: function (p) { return { X: 30, Y: Math.ceil((p.a + 2) / 4) * 4, xs: 5, ys: 4 }; },
    question: function (f) { return { rev: 'Tap the tariff revenue.', dwl: 'Tap one of the deadweight-loss triangles the tariff creates.', ps: 'Tap the area home producers gain from the tariff.' }[f.p.ask]; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Domestic demand is <b>P = ' + p.a + ' - Q</b> and domestic supply is <b>' + eqn(line(p.b, p.bS), 'S') + '</b>. The country trades at the world price P<sub>W</sub> = ' + money(p.Pw) + '. A tariff of <b>' + money(p.t) + '</b> per imported unit raises the home price to ' + money(s.Pt) + ': home firms now make ' + num(s.Qs, 2) + ' and buyers take ' + num(s.Qd, 2) + '.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans');
      DI.showRegions(f, S, D, s.regions, p.ask === 'dwl' ? ['dwl', 'dwl2'] : p.ask, t);
      if (t > 0.3) { DI.inArea(D, S, 'DWL', (2 * s.Qs + s.Qs0) / 3, (2 * p.Pw + s.Pt) / 3 - p.t * 0.9, { c: C.tRed, op: t, size: S.ss }); DI.inArea(D, S, 'DWL', (2 * s.Qd + s.Qd0) / 3, (2 * p.Pw + s.Pt) / 3 - p.t * 0.9, { c: C.tRed, op: t, size: S.ss }); }
      var d = line(p.a, -1), sp = line(p.b, p.bS);
      DI.drawLine(D, S, d, { c: DEM, w: 5, pr: b }); DI.drawLine(D, S, sp, { c: SUP, w: 5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'D', d, [0.12, 0.2], { c: C.tBlue, pref: 'aboveOnly' }); DI.nameLine(D, S, 'S', sp, [0.85, 0.75, 0.65], { c: C.tGreen }); }
      D.line(0, p.Pw, S.X, p.Pw, { c: C.purple, w: 3, dash: '9 6', pr: b, layer: 'over' });
      D.line(0, s.Pt, S.X, s.Pt, { c: C.ink, w: 2.5, dash: '6 6', pr: b, layer: 'over' });
      if (b > 0.5) {
        D.label('P_W = ' + money(p.Pw), [{ x: S.x1 - 6, y: S.y(p.Pw) + 24, anchor: 'end' }], { c: C.tPurple, size: S.ss, prio: 0 });
        D.label('P_W + t = ' + money(s.Pt), [{ x: S.x1 - 6, y: S.y(s.Pt) - 10, anchor: 'end' }], { c: C.ink, size: S.ss, prio: 0 });
        [s.Qs0, s.Qs, s.Qd, s.Qd0].forEach(function (q, i) { D.line(q, 0, q, i % 2 ? s.Pt : p.Pw, { c: C.soft, w: 1.5, dash: '3 5', reg: false, op: b }); });
      }
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, want = p.ask === 'dwl' ? ['dwl', 'dwl2'] : p.ask, r = DI.regionGrade(f, s.regions, want);
      var msg = r.total ? 'Right: you tapped the ' + r.hit.name + '.' : (r.hit ? 'You tapped the ' + r.hit.name + '. ' : 'Your point is not inside any of the areas. ') +
        { rev: 'Tariff revenue is the rectangle t &times; imports, between the two prices and between home production and home consumption.', dwl: 'The two triangles at either end of the revenue rectangle are the deadweight loss.', ps: 'Home producers gain the band between P<sub>W</sub> and P<sub>W</sub> + t to the left of supply.' }[p.ask];
      return {
        total: r.total, msg: msg,
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', { rev: 'revenue', dwl: 'DWL', ps: 'PS gain' }[p.ask]], ['Revenue / DWL', '', money(s.rev) + ' / ' + money(s.dwl1 + s.dwl2)]],
        why: 'The tariff lifts the home price from ' + money(p.Pw) + ' to ' + money(s.Pt) + '. Home producers gain the band to the left of supply (' + money(s.psg) + '). Imports fall to ' + num(s.Qd - s.Qs, 2) + ', so tariff revenue is ' + money(p.t) + ' &times; ' + num(s.Qd - s.Qs, 2) + ' = ' + money(s.rev) + ', a transfer from buyers to the government. ' +
          'The two triangles are lost: units made at home that cost more than the world price (' + money(s.dwl1) + ') and purchases buyers give up (' + money(s.dwl2) + '). The revenue does not cancel the loss.'
      };
    }
  });

  /* =====================================================================
     8e  A cost change under monopoly: move MC, then tap the new monopoly point
     ===================================================================== */
  var t8e = DI.task({
    key: 'w8e', topic: 'A cost change under monopoly',
    gen: function (rng) {
      var p = genMono(rng); if (!p) return null;
      p.dc = DI.pick(rng, [4, 6, -4]);
      var c1 = p.c + p.dc; if (c1 < 1 || p.a - c1 < 8 || (p.a - c1) / (2 * p.b) < 3) return null;
      return p;
    },
    solve: function (p) { var c1 = p.c + p.dc, Qm = (p.a - c1) / (2 * p.b), Pm = p.a - p.b * Qm; return { c1: c1, Qm: Qm, Pm: Pm, Qm0: (p.a - p.c) / (2 * p.b), Pm0: p.a - p.b * (p.a - p.c) / (2 * p.b) }; },
    domain: monoDom,
    question: function (f) { return 'Marginal cost ' + (f.p.dc > 0 ? 'rises' : 'falls') + ' by ' + money(Math.abs(f.p.dc)) + ' per unit. Move MC, then tap the new monopoly price and quantity.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Demand is <b>' + eqn(line(p.a, -p.b), 'D') + '</b> and MR (dashed) is <b>P = ' + num(p.a) + ' - ' + num(2 * p.b) + 'Q</b>. With MC = ' + money(p.c) + ' the firm sells ' + num(s.Qm0) + ' at ' + money(s.Pm0) + '.'; },
    steps: [
      { kind: 'drag', label: 'The new MC', prompt: 'Drag the round plum handle on MC up or down.', check: function (f) { return f.g.mm || 'Drag the MC knob.'; } },
      { kind: 'place', key: 'pt', label: 'The new monopoly point', prompt: 'Tap the new (Q, P) the monopolist picks.' }
    ],
    initGuess: function (f) { return { c: f.p.c, mm: false, pt: null }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      return [{ x: f.dom.X * 0.82, y: f.g.c, c: PLUM, grip: 'v', step: 0, active: !f.g.mm, snap: { x: 0, y: 0.5 }, kstep: { x: 0, y: 0.5 }, id: 'mc', tag: function (f) { return 'MC = ' + money(f.g.c); },
        set: function (f, X, Y) { f.g.c = clamp(Y, 0.5, f.dom.Y - 1); f.g.mm = Math.abs(f.g.c - f.p.c) > 0.2; } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans'), b = f.base();
      drawMono(f, S, D, { mr: b });
      D.dot(s.Qm0, s.Pm0, { c: C.ink, r: 6, pr: b, op: 0.6 });
      if (b > 0.5) D.near(s.Qm0, s.Pm0, 'before', { c: C.soft, size: S.ss, d: 14, ring: 60 });
      if (f.predicting && g.mm) { D.line(0, g.c, S.X, g.c, { c: PLUM, w: 4, layer: 'over' }); D.label('your MC', [{ x: S.x1 - 6, y: S.y(g.c) + (g.c > p.c ? -12 : 26), anchor: 'end' }], { c: PLUM, size: S.ss, prio: 0 }); }
      if (f.ghostOn()) D.line(0, g.c, S.X, g.c, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
      DI.tapGhost(f, D);
      if (t > 0) {
        D.line(0, s.c1, S.X, s.c1, { c: MC, w: 4.5, pr: t });
        DI.nameH(D, S, 'MC_1 = ' + money(s.c1), s.c1, { c: C.tOrange, op: t, size: S.ls });
        var l = f.t('lab');
        if (l > 0) {
          D.line(s.Qm, s.c1, s.Qm, s.Pm, { c: C.ink, w: 2.5, dash: '5 5', reg: false, op: l });
          D.dot(s.Qm, s.c1, { c: MR, r: 7, pr: l }); D.dot(s.Qm, s.Pm, { c: C.ink, r: 8, pr: l });
          D.near(s.Qm, s.Pm, 'Q = ' + num(s.Qm) + ', P = ' + money(s.Pm), { c: C.ink, size: S.ls, op: l, d: 18, ring: 120 });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kC = Kit.Score.lin(g.c - s.c1, 0.3, Math.abs(p.dc)), d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.Qm, s.Pm) : 1e9, kP = DI.pxScore(d, 12, 50) * (kC > 0.5 ? 1 : 0.3);
      var onMR = g.pt && DI.pxDist(S, g.pt.x, g.pt.y, s.Qm, s.c1) < 22;
      var msg = kC > 0.8 && kP > 0.8 ? 'Both right. Notice the price moved by only half the cost change.' :
        (kC > 0.8 ? '' : 'MC moves ' + (p.dc > 0 ? 'up' : 'down') + ' by exactly ' + money(Math.abs(p.dc)) + '. ') +
        (kP > 0.8 ? '' : onMR ? 'You found the new quantity on MR = MC; now read the price up on demand.' : 'The new quantity is where MR crosses the new MC; the price is on demand above it.');
      return {
        total: 40 * kC + 60 * kP, msg: msg,
        rows: [['New MC', money(g.c), money(s.c1)], ['New Q_M', g.pt ? num(g.pt.x, 1) : '-', num(s.Qm, 2)], ['New P_M', g.pt ? money(g.pt.y) : '-', money(s.Pm)]],
        why: 'A ' + money(Math.abs(p.dc)) + ' change in marginal cost moves the flat MC line by ' + money(Math.abs(p.dc)) + '. MR = MC now gives ' + num(p.a) + ' - ' + num(2 * p.b) + 'Q = ' + num(s.c1) + ', so Q<sub>M</sub> = ' + num(s.Qm, 2) + ', and demand gives P<sub>M</sub> = ' + money(s.Pm) +
          '. With straight-line demand the price changes by half the cost change (' + money(s.Pm - s.Pm0) + '), because MR is twice as steep as demand.'
      };
    }
  });

  DI.week(8, { tasks: [t8a, t8b, t8c, t8d, t8e] });
})();
