/* Draw It, week 11: externalities and public goods. SMC = PMC + MEC, SMB = MB + MEB; the deadweight loss of a
 * negative externality (the triangle between SMC and MB, NOT the area under MEC); the Samuelson condition
 * (add marginal benefits vertically). Textbook chapter 11 (11.2, 11.4, 11.4.1). Notation as in the chapter:
 * MB (demand), PMC (supply), MEC, SMC, MEB, SMB. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum, DEM = C.blue, SUP = C.green;
  var line = DI.line, at = DI.at, meet = DI.meet, up = DI.up;
  function eq(l) { var b = Math.abs(l.b); return num(l.a) + (l.b < 0 ? ' - ' : ' + ') + (b === 1 ? '' : num(b)) + 'Q'; }
  function genExt(rng) {
    var bS = DI.pick(rng, [1, 1, 0.5]), Qm = DI.ri(rng, 8, 14), Pm = DI.ri(rng, 10, 16), a = Pm + Qm, c = Pm - bS * Qm, e = DI.pick(rng, [3, 4, 5, 6]);
    if (c < 1 || a > 30) return null;
    var Qs = (a - c - e) / (1 + bS); if (Qs < 3 || Qm - Qs < 2.5) return null;
    return { a: a, c: c, bS: bS, e: e };
  }
  function exDom(p, extra) { var Y = Math.ceil((p.a + (extra || 0) + 2) / 4) * 4; return { X: 24, Y: Math.max(Y, 20), xs: 4, ys: 4 }; }

  /* =====================================================================
     11a  A negative externality: draw SMC, then tap the efficient outcome
     ===================================================================== */
  var t11a = DI.task({
    key: 'w11a', topic: 'Drawing social marginal cost',
    gen: genExt,
    solve: function (p) { var mb = line(p.a, -1), pmc = line(p.c, p.bS), smc = up(pmc, p.e); return { m: meet(mb, pmc), s: meet(mb, smc), smc: smc }; },
    domain: function (p) { return exDom(p); },
    question: function (f) { return 'Each unit does ' + money(f.p.e) + ' of damage to people outside the market. Draw social marginal cost, then tap the efficient outcome.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Demand is <b>MB = ' + eq(line(p.a, -1)) + '</b> and supply is <b>PMC = ' + eq(line(p.c, p.bS)) + '</b>; the market settles at Q = ' + num(s.m.q, 2) + ', P = ' + money(s.m.P) + '. The marginal external cost is a constant <b>MEC = ' + money(p.e) + '</b>. Drag the round plum handle on PMC to where SMC is.'; },
    steps: [
      { kind: 'drag', label: 'The SMC curve', prompt: 'Drag the round plum handle: the curve moves parallel to PMC.', check: function (f) { return f.g.k.moved || 'Drag the knob.'; } },
      { kind: 'place', key: 'pt', snap: 0.05, label: 'The efficient outcome', prompt: 'Tap the efficient (Q, P).' }
    ],
    initGuess: function (f) { return { k: { off: 0, x: DI.r6(Math.round((DI.meet(line(f.p.a, -1), line(f.p.c, f.p.bS)).q + 4) * 2) / 2), moved: false }, pt: null }; },
    handles: function (f) { if (!f.predicting) return []; return [DI.shiftKnob(f, 'k', line(f.p.c, f.p.bS), { step: 0, tag: function (f) { var o = f.g.k.off; return (o >= 0 ? 'up ' : 'down ') + money(Math.abs(o)); } })]; },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans'), b = f.base(), mb = line(p.a, -1), pmc = line(p.c, p.bS);
      DI.drawLine(D, S, mb, { c: DEM, w: 5, pr: b }); DI.drawLine(D, S, pmc, { c: SUP, w: 5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'MB', mb, [0.85, 0.75], { c: C.tBlue }); DI.nameLine(D, S, 'PMC', pmc, [0.9, 0.8], { c: C.tGreen, pref: 'below' }); }
      D.dot(s.m.q, s.m.P, { c: C.ink, r: 7, pr: b, op: 0.7 });
      if (b > 0.5) D.near(s.m.q, s.m.P, 'market', { c: C.soft, size: S.ss, d: 14, ring: 70 });
      if (g.k.moved) {
        var l1 = up(pmc, g.k.off);
        if (f.predicting) { DI.drawLine(D, S, l1, { c: PLUM, w: 4.5 }); DI.nameLine(D, S, 'your SMC', l1, [0.75, 0.65, 0.85], { c: PLUM, size: S.ss }); }
        else if (f.ghostOn()) DI.drawLine(D, S, l1, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), reg: false });
      }
      DI.tapGhost(f, D);
      if (t > 0) {
        DI.drawLine(D, S, s.smc, { c: C.red, w: 5, pr: t });
        D.dot(s.s.q, s.s.P, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { DI.nameLine(D, S, 'SMC = PMC + ' + money(p.e), s.smc, [0.7, 0.6, 0.8], { c: C.tRed, op: f.t('lab'), size: S.ss }); D.drop(s.s.q, s.s.P, { op: f.t('lab'), reg: false }); D.near(s.s.q, s.s.P, 'Q* = ' + num(s.s.q, 2) + ', P* = ' + money(s.s.P), { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 140 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kS = Kit.Score.lin(g.k.off - p.e, 0.3, p.e * 0.6), d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.s.q, s.s.P) : 1e9, kE = DI.pxScore(d, 14, 55) * (kS > 0.5 ? 1 : 0.3);
      var atM = g.pt && DI.pxDist(S, g.pt.x, g.pt.y, s.m.q, s.m.P) < 16;
      var msg = kS > 0.8 && kE > 0.8 ? 'Right: SMC sits ' + money(p.e) + ' above PMC, and efficiency needs SMC = MB.' :
        (kS > 0.8 ? '' : g.k.off < 0 ? 'The damage adds to the cost of each unit: SMC is above PMC, not below. ' : 'SMC = PMC + MEC: every point moves up by exactly ' + money(p.e) + '. ') +
        (kE > 0.8 ? '' : atM ? 'That is the market outcome, where PMC = MB. The market ignores the damage and produces too much.' : 'The efficient point is where SMC crosses MB.');
      return {
        total: 40 * kS + 60 * kE, msg: msg,
        rows: [['SMC above PMC by', money(g.k.off), money(p.e)], ['Efficient Q*', g.pt ? num(g.pt.x, 1) : '-', num(s.s.q, 2)], ['Price P*', g.pt ? money(g.pt.y) : '-', money(s.s.P)]],
        why: 'Society bears the private cost and the damage: SMC = PMC + MEC = ' + eq(s.smc) + '. Efficiency needs SMC = MB: ' + eq(s.smc) + ' = ' + eq(line(p.a, -1)) + ' gives Q* = ' + num(s.s.q, 2) + ' and P* = ' + money(s.s.P) + '. The market stops at ' + num(s.m.q, 2) + ', where PMC = MB, so it overproduces by ' + num(s.m.q - s.s.q, 2) + ' units. A Pigouvian tax of ' + money(p.e) + ' per unit would move it to Q*.'
      };
    }
  });

  /* =====================================================================
     11b  Tap the deadweight loss of the negative externality
     ===================================================================== */
  var t11b = DI.task({
    key: 'w11b', topic: 'The externality\'s deadweight loss',
    gen: genExt,
    solve: function (p) {
      var mb = line(p.a, -1), pmc = line(p.c, p.bS), smc = up(pmc, p.e), m = meet(mb, pmc), s = meet(mb, smc);
      var regions = [
        { id: 'dwl', name: 'deadweight loss', short: 'DWL', pts: [[s.q, s.P], [m.q, at(smc, m.q)], [m.q, m.P]], fill: C.red, tc: C.tRed },
        { id: 'mec', name: 'external damage from the efficient units (the area under MEC up to Q*)', short: 'damage on Q*', pts: [[0, p.c], [s.q, at(pmc, s.q)], [s.q, at(smc, s.q)], [0, p.c + p.e]], fill: C.grey, tc: C.soft },
        { id: 'gain', name: 'private gain on the extra units (MB above PMC)', short: 'private gain', pts: [[s.q, s.P], [m.q, m.P], [s.q, at(pmc, s.q)]], fill: C.green, tc: C.tGreen }
      ];
      return { m: m, s: s, smc: smc, regions: regions, dwl: 0.5 * (m.q - s.q) * p.e };
    },
    domain: function (p) { return exDom(p); },
    question: 'Tap the deadweight loss of the unregulated market.',
    setup: function (f) { var p = f.p, s = f.sol; return 'MB = ' + eq(line(p.a, -1)) + ', PMC = ' + eq(line(p.c, p.bS)) + ', and each unit does ' + money(p.e) + ' of damage, so SMC (red) = PMC + ' + money(p.e) + '. The market produces ' + num(s.m.q, 2) + '; the efficient quantity is ' + num(s.s.q, 2) + '. Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), mb = line(p.a, -1), pmc = line(p.c, p.bS);
      DI.showRegions(f, S, D, s.regions, 'dwl', f.t('ans'));
      DI.drawLine(D, S, mb, { c: DEM, w: 5, pr: b }); DI.drawLine(D, S, pmc, { c: SUP, w: 5, pr: b }); DI.drawLine(D, S, s.smc, { c: C.red, w: 5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'MB', mb, [0.85, 0.75], { c: C.tBlue }); DI.nameLine(D, S, 'PMC', pmc, [0.92, 0.82], { c: C.tGreen, pref: 'below' }); DI.nameLine(D, S, 'SMC', s.smc, [0.8, 0.7], { c: C.tRed }); }
      [[s.m.q, s.m.P], [s.s.q, s.s.P]].forEach(function (e) { D.line(e[0], 0, e[0], e[1], { c: C.soft, w: 1.5, dash: '3 5', pr: b, reg: false }); D.dot(e[0], e[1], { c: C.ink, r: 6, pr: b }); });
      if (b > 0.5) { D.xval(s.s.q, 'Q*', { c: C.ink, anchor: 'end' }); D.xval(s.m.q, 'Q_m', { c: C.ink, anchor: 'start' }); }
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, 'dwl');
      var extra = r.total ? '' : r.hit && r.hit.id === 'mec' ? ' The deadweight loss is not the area under MEC: that damage happens on units worth producing.' : ' It is the triangle between SMC and MB, from Q* to Q<sub>m</sub>.';
      return {
        total: r.total, msg: r.msg + extra,
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', 'DWL'], ['DWL', '', money(s.dwl)]],
        why: 'Each unit from Q* = ' + num(s.s.q, 2) + ' to Q<sub>m</sub> = ' + num(s.m.q, 2) + ' costs society (SMC) more than it is worth to buyers (MB). The losses on those units add up to the triangle between SMC and MB: &frac12; &times; ' + num(s.m.q - s.s.q, 2) + ' &times; ' + money(p.e) + ' = <b>' + money(s.dwl) + '</b>. It is a pure loss, not a transfer.'
      };
    }
  });

  /* =====================================================================
     11c  A positive externality: draw SMB, then tap the efficient outcome
     ===================================================================== */
  var t11c = DI.task({
    key: 'w11c', topic: 'Drawing social marginal benefit',
    gen: function (rng) { var p = genExt(rng); if (!p) return null; var Q = (p.a + p.e - p.c) / (1 + p.bS); if (Q > 21) return null; return p; },
    solve: function (p) { var mb = line(p.a, -1), pmc = line(p.c, p.bS), smb = up(mb, p.e); return { m: meet(mb, pmc), s: meet(smb, pmc), smb: smb }; },
    domain: function (p) { return exDom(p, p.e); },
    question: function (f) { return 'Each unit gives ' + money(f.p.e) + ' of benefit to people outside the market (think flu shots). Draw social marginal benefit, then tap the efficient outcome.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Buyers\' own benefit is <b>MB = ' + eq(line(p.a, -1)) + '</b> and supply is <b>PMC = ' + eq(line(p.c, p.bS)) + '</b>; the market settles at Q = ' + num(s.m.q, 2) + '. The marginal external benefit is a constant <b>MEB = ' + money(p.e) + '</b>. Drag the round plum handle on MB.'; },
    steps: [
      { kind: 'drag', label: 'The SMB curve', prompt: 'Drag the round plum handle: the curve moves parallel to MB.', check: function (f) { return f.g.k.moved || 'Drag the knob.'; } },
      { kind: 'place', key: 'pt', snap: 0.05, label: 'The efficient outcome', prompt: 'Tap the efficient (Q, P).' }
    ],
    initGuess: function (f) { return { k: { off: 0, x: DI.r6(Math.round(DI.meet(line(f.p.a, -1), line(f.p.c, f.p.bS)).q * 0.5 * 2) / 2), moved: false }, pt: null }; },
    handles: function (f) { if (!f.predicting) return []; return [DI.shiftKnob(f, 'k', line(f.p.a, -1), { step: 0, tag: function (f) { var o = f.g.k.off; return (o >= 0 ? 'up ' : 'down ') + money(Math.abs(o)); } })]; },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans'), b = f.base(), mb = line(p.a, -1), pmc = line(p.c, p.bS);
      DI.drawLine(D, S, mb, { c: DEM, w: 5, pr: b }); DI.drawLine(D, S, pmc, { c: SUP, w: 5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'MB', mb, [0.85, 0.75], { c: C.tBlue }); DI.nameLine(D, S, 'PMC', pmc, [0.9, 0.8], { c: C.tGreen, pref: 'below' }); }
      D.dot(s.m.q, s.m.P, { c: C.ink, r: 7, pr: b, op: 0.7 });
      if (b > 0.5) D.near(s.m.q, s.m.P, 'market', { c: C.soft, size: S.ss, d: 14, ring: 70 });
      if (g.k.moved) {
        var l1 = up(mb, g.k.off);
        if (f.predicting) { DI.drawLine(D, S, l1, { c: PLUM, w: 4.5 }); DI.nameLine(D, S, 'your SMB', l1, [0.3, 0.2, 0.4], { c: PLUM, size: S.ss }); }
        else if (f.ghostOn()) DI.drawLine(D, S, l1, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), reg: false });
      }
      DI.tapGhost(f, D);
      if (t > 0) {
        DI.drawLine(D, S, s.smb, { c: C.purple, w: 5, pr: t });
        D.dot(s.s.q, s.s.P, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { DI.nameLine(D, S, 'SMB = MB + ' + money(p.e), s.smb, [0.25, 0.15, 0.35], { c: C.tPurple, op: f.t('lab'), size: S.ss }); D.drop(s.s.q, s.s.P, { op: f.t('lab'), reg: false }); D.near(s.s.q, s.s.P, 'Q* = ' + num(s.s.q, 2), { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 120 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kS = Kit.Score.lin(g.k.off - p.e, 0.3, p.e * 0.6), d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.s.q, s.s.P) : 1e9, kE = DI.pxScore(d, 14, 55) * (kS > 0.5 ? 1 : 0.3);
      var atM = g.pt && DI.pxDist(S, g.pt.x, g.pt.y, s.m.q, s.m.P) < 16;
      var msg = kS > 0.8 && kE > 0.8 ? 'Right: SMB sits ' + money(p.e) + ' above MB, and efficiency needs SMB = PMC.' :
        (kS > 0.8 ? '' : g.k.off < 0 ? 'The outside benefit adds to the value of each unit: SMB is above MB. ' : 'SMB = MB + MEB: every point moves up by exactly ' + money(p.e) + '. ') +
        (kE > 0.8 ? '' : atM ? 'That is the market outcome. Buyers ignore the benefit to others, so the market produces too little.' : 'The efficient point is where SMB crosses PMC.');
      return {
        total: 40 * kS + 60 * kE, msg: msg,
        rows: [['SMB above MB by', money(g.k.off), money(p.e)], ['Efficient Q*', g.pt ? num(g.pt.x, 1) : '-', num(s.s.q, 2)]],
        why: 'Society gets the buyers\' benefit plus the outside benefit: SMB = MB + MEB = ' + eq(s.smb) + '. Efficiency needs SMB = PMC, which gives Q* = ' + num(s.s.q, 2) + ', more than the market\'s ' + num(s.m.q, 2) + '. A Pigouvian subsidy of ' + money(p.e) + ' per unit (= MEB) would close the gap.'
      };
    }
  });

  /* =====================================================================
     11d  A public good: tap the efficient quantity (add MBs vertically)
     ===================================================================== */
  var t11d = DI.task({
    key: 'w11d', topic: 'Efficient public good',
    gen: function (rng) {
      var a1 = DI.ri(rng, 8, 14), a2 = DI.ri(rng, 6, 12), b2 = DI.pick(rng, [1, 0.5]), c = DI.ri(rng, 6, 16);
      var Q = (a1 + a2 - c) / (1 + b2), ch = Math.min(a1, a2 / b2);
      if (Q < 2 || Q > ch - 1 || Q !== Math.round(Q * 2) / 2) return null;
      return { a1: a1, a2: a2, b2: b2, c: c };
    },
    solve: function (p) { var Q = (p.a1 + p.a2 - p.c) / (1 + p.b2); return { Q: Q, h1: p.a1 - p.c, h2: (p.a2 - p.c) / p.b2 }; },
    domain: function (p) { var X = Math.ceil(Math.max(p.a1, p.a2 / p.b2) * 1.1 / 2) * 2, Y = Math.ceil((p.a1 + p.a2 + 1) / 4) * 4; return { X: X, Y: Y, xs: 2, ys: 4 }; },
    question: 'Two neighbors share a park. Tap the efficient amount of the public good on the marginal cost line.',
    setup: function (f) { var p = f.p; return 'Their marginal benefits are <b>MB<sub>1</sub> = ' + eq(line(p.a1, -1)) + '</b> and <b>MB<sub>2</sub> = ' + eq(line(p.a2, -p.b2)) + '</b>. Each unit of the park costs <b>MC = ' + money(p.c) + '</b>. Both enjoy every unit that is provided.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.25, label: 'The efficient quantity', prompt: 'Tap the point on the MC line.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), t = f.t('ans'), m1 = line(p.a1, -1), m2 = line(p.a2, -p.b2);
      D.line(0, p.a1, p.a1, 0, { c: C.blue, w: 4, pr: b }); D.line(0, p.a2, p.a2 / p.b2, 0, { c: C.green, w: 4, pr: b });
      D.line(0, p.c, S.X, p.c, { c: C.orange, w: 4.5, pr: b });
      if (b > 0.9) { DI.nameLine(D, S, 'MB_1', m1, [0.1, 0.05], { c: C.tBlue }); DI.nameLine(D, S, 'MB_2', m2, [0.5, 0.6, 0.4], { c: C.tGreen, pref: 'below' }); DI.nameH(D, S, 'MC = ' + money(p.c), p.c, { c: C.tOrange, size: S.ls }); }
      DI.tapGhost(f, D);
      if (t > 0) {
        var end = Math.min(p.a1, p.a2 / p.b2), sum = function (q) { return at(m1, q) + at(m2, q); };
        var pts = [[0, p.a1 + p.a2], [end, sum(end)]];
        if (p.a1 < p.a2 / p.b2) pts.push([p.a2 / p.b2, 0]); else pts.push([p.a1, 0]);
        D.path(pts, { c: C.purple, w: 5, pr: t });
        D.dot(s.Q, p.c, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { D.label('MB_1 + MB_2', D.pathCands(pts, [0.15, 0.25], 14), { c: C.tPurple, size: S.ss, op: f.t('lab') }); D.near(s.Q, p.c, 'Q* = ' + num(s.Q, 2), { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 100 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt;
      var k = g ? Kit.Score.lin(g.x - s.Q, 0.3, 1) * Kit.Score.lin(g.y - p.c, 0.6, 2.5) : 0;
      var near = function (v) { return g && Math.abs(g.x - v) < 0.6; };
      var msg = k > 0.8 ? 'Right: the sum of their marginal benefits equals marginal cost.' : near(s.h1) || near(s.h2) ? 'That is where one neighbor\'s MB alone equals MC. Both enjoy each unit, so add their marginal benefits.' : 'Add the marginal benefits vertically (at each quantity) and find where the sum equals MC.';
      return {
        total: 100 * k, msg: msg,
        rows: [['Quantity', g ? num(g.x, 2) : '-', num(s.Q, 2)]],
        why: 'A public good is non-rival: every unit serves both, so its value to society is MB<sub>1</sub> + MB<sub>2</sub> = ' + num(p.a1 + p.a2) + ' - ' + num(1 + p.b2) + 'Q (the vertical sum). The Samuelson condition sets that equal to MC: ' + num(p.a1 + p.a2) + ' - ' + num(1 + p.b2) + 'Q = ' + num(p.c) + ', so Q* = ' + num(s.Q, 2) + '. Buying alone, each neighbor would stop where her own MB meets MC (or buy none if MC is above her MB), so private provision falls short.'
      };
    }
  });

  DI.week(11, { tasks: [t11a, t11b, t11c, t11d] });
})();
