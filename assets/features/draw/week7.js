/* Draw It, week 7: the competitive firm. Profit-maximizing output, the profit / cost areas, a per-unit tax.
 * Textbook chapter 7 (7.2, 7.3, 7.4; Q23 for the per-unit tax). The firm has the benchmark shape
 * STC = F + aq - bq^2 + q^3 (the textbook firm is 64 + 10q - 4q^2 + q^3), so SMC = a - 2bq + 3q^2. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp;
  var PLUM = C.plum;
  var AX = { xtitle: 'Output, q', ytitle: 'Price, $ per unit', xname: 'q', yname: 'P' };

  function firm(p) {
    var avc = function (q) { return p.a - p.b * q + q * q; }, atc = function (q) { return q > 0 ? p.F / q + avc(q) : Infinity; }, smc = function (q) { return p.a - 2 * p.b * q + 3 * q * q; };
    // the rising-SMC output where SMC = P (+ t): the larger root of 3q^2 - 2bq + (a - P) = 0
    var qStar = function (P) { var D = 4 * p.b * p.b - 12 * (p.a - P); return D < 0 ? 0 : (2 * p.b + Math.sqrt(D)) / 6; };
    var qLow = function (P) { var D = 4 * p.b * p.b - 12 * (p.a - P); return D < 0 ? 0 : (2 * p.b - Math.sqrt(D)) / 6; };
    var lo = 0.1, hi = 30; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (2 * m * m * m - p.b * m * m - p.F > 0) hi = m; else lo = m; }
    return { avc: avc, atc: atc, smc: smc, qStar: qStar, qLow: qLow, qv: p.b / 2, vmin: avc(p.b / 2), qa: lo, amin: atc(lo) };
  }
  function genFirm(rng) {
    var b = DI.pick(rng, [2, 4, 6]), a = b * b / 4 + DI.pick(rng, [4, 6, 8]), F = DI.pick(rng, [16, 32, 54, 64]);
    var c = firm({ a: a, b: b, F: F });
    if (c.qa > 6.5 || c.amin > 50) return null;
    return { a: a, b: b, F: F };
  }
  function fDom(p, P) { var c = firm(p), X = Math.max(Math.ceil(c.qa * 1.9), Math.ceil(c.qStar(P || 0) * 1.3)), Y = Math.max(c.amin * 1.8, (P || 0) * 1.35); Y = Math.ceil(Y / 10) * 10; return { X: X, Y: Y, xs: 1, ys: Y > 60 ? 10 : 5 }; }
  function drawFirm(f, S, D, o) {
    o = o || {}; var c = f.sol.c, b = f.base();
    D.fn(c.atc, 0.3, S.X, { c: C.orange, w: 4.5, pr: b }); D.fn(c.avc, 0, S.X, { c: C.green, w: 4.5, pr: b });
    if (o.smc !== false) D.fn(c.smc, 0, S.X, { c: C.blue, w: 5, pr: b });
    if (b > 0.9) {
      D.curveLabel('ATC', c.atc, [0.97, 0.12], { c: C.tOrange });
      D.curveLabel('AVC', c.avc, [0.97, 0.9], { c: C.tGreen, pref: 'below' });
      if (o.smc !== false) D.curveLabel('SMC', c.smc, [0.7, 0.78, 0.62], { c: C.tBlue });
    }
  }
  function priceLine(f, S, D, P, lab) {
    D.line(0, P, S.X, P, { c: C.ink, w: 2.5, dash: '8 7', pr: f.base(), layer: 'over', reg: false });
    if (f.base() > 0.5) D.label(lab || 'P = ' + money(P), [{ x: S.x1 - 6, y: S.y(P) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(P) + 24, anchor: 'end' }], { c: C.ink, size: S.ls, prio: 0 });
  }
  function stc(p) { return '<b>STC = ' + p.F + ' + ' + num(p.a) + 'q - ' + p.b + 'q<sup>2</sup> + q<sup>3</sup></b>'; }

  /* =====================================================================
     7a  The market price is P: tap the profit-maximizing output on SMC
     ===================================================================== */
  var t7a = DI.task({
    key: 'w7a', topic: 'Profit-maximizing output', axes: AX,
    gen: function (rng) {
      var p = genFirm(rng); if (!p) return null;
      var c = firm(p); p.P = Math.round(c.vmin + 3 + rng() * (c.amin * 1.3 - c.vmin));
      if (p.P <= c.vmin + 2 || c.qStar(p.P) > 9 || Math.abs(c.qStar(p.P) - c.qa) < 1) return null;   // q* clearly apart from the bottom of ATC
      return p;
    },
    solve: function (p) { var c = firm(p), q = c.qStar(p.P); return { c: c, q: q, pi: (p.P - c.atc(q)) * q }; },
    domain: function (p) { return fDom(p, p.P); },
    question: function (f) { return 'The market price is ' + money(f.p.P) + '. Tap the output that gives this firm the most profit.'; },
    setup: function (f) { return 'The firm is a price taker with ' + stc(f.p) + '. SMC is blue, ATC orange, AVC green.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.05, label: 'The best output', prompt: 'Tap the point (q, P) the firm picks.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, t = f.t('ans');
      drawFirm(f, S, D); priceLine(f, S, D, p.P, 'P = MR = ' + money(p.P));
      DI.tapGhost(f, D);
      if (t > 0) {
        D.dot(s.q, p.P, { c: C.ink, r: 8, pr: t });
        D.line(s.q, 0, s.q, p.P, { c: C.ink, w: 2.5, dash: '5 5', pr: t, reg: false });
        if (f.t('lab') > 0) D.xval(s.q, 'q* = ' + num(s.q, 2), { c: C.ink, op: f.t('lab') });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S, c = s.c;
      var d = g ? DI.pxDist(S, g.x, g.y, s.q, p.P) : 1e9, k = DI.pxScore(d, 14, 60), low = c.qLow(p.P);
      var msg = k > 0.8 ? 'Right: P = SMC on the rising part of SMC.' : !g ? '' :
        (low > 0.3 && Math.abs(g.x - low) < 0.4) ? 'That is where P = SMC on the falling part of SMC: there one more unit adds more to revenue than to cost, so keep going.' :
          Math.abs(g.x - c.qa) < 0.4 ? 'That is the bottom of ATC, the lowest cost per unit, not the most profit. Produce until P = SMC.' : 'Produce where the price line crosses SMC (on its rising part).';
      return {
        total: 100 * k, msg: msg,
        rows: [['Output', g ? num(g.x, 2) : '-', num(s.q, 2)], ['Profit there', g ? money((p.P - c.atc(Math.max(0.05, g.x))) * g.x) : '-', money(s.pi)]],
        why: 'A price taker sells every unit at ' + money(p.P) + ', so MR = P. Profit is highest where P = SMC on the rising part of SMC: ' + num(p.a) + ' - ' + 2 * p.b + 'q + 3q<sup>2</sup> = ' + num(p.P) + ' gives q* = ' + num(s.q, 2) + '. The price is above min AVC (' + money(c.vmin) + '), so producing beats shutting down. Profit = (P - ATC) &times; q = (' + money(p.P) + ' - ' + money(c.atc(s.q)) + ') &times; ' + num(s.q, 2) + ' = ' + money(s.pi) + '.'
      };
    }
  });

  /* =====================================================================
     7b  The areas: profit, total fixed cost, total variable cost
     ===================================================================== */
  var t7b = DI.task({
    key: 'w7b', topic: 'Profit and cost areas', axes: AX,
    gen: function (rng) {
      var p = genFirm(rng); if (!p) return null;
      var c = firm(p); p.P = Math.round(c.amin * (1.25 + 0.3 * rng()));
      var q = c.qStar(p.P); if (q > 9 || p.P - c.atc(q) < 3 || c.atc(q) - c.avc(q) < 3) return null;
      p.ask = DI.pick(rng, ['pi', 'pi', 'tfc', 'tvc']);
      return p;
    },
    solve: function (p) {
      var c = firm(p), q = c.qStar(p.P), A = c.atc(q), V = c.avc(q);
      var regions = [
        { id: 'pi', name: 'profit', short: 'profit', pts: DI.box(0, A, q, p.P), fill: C.gold, tc: C.tGold },
        { id: 'tfc', name: 'total fixed cost', short: 'TFC', pts: DI.box(0, V, q, A), fill: C.orange, tc: C.tOrange },
        { id: 'tvc', name: 'total variable cost', short: 'TVC', pts: DI.box(0, 0, q, V), fill: C.green, tc: C.tGreen }
      ];
      return { c: c, q: q, A: A, V: V, regions: regions };
    },
    domain: function (p) { return fDom(p, p.P); },
    question: function (f) { return 'Tap the area that is the firm\'s ' + { pi: 'profit', tfc: 'total fixed cost', tvc: 'total variable cost' }[f.p.ask] + '.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'The firm has ' + stc(p) + ' and sells at P = ' + money(p.P) + '. It produces q* = ' + num(s.q, 2) + ', where P = SMC (the black point). Tap inside the area.'; },
    steps: [{ kind: 'place', key: 'pt', label: 'Tap the area', prompt: 'Tap anywhere inside it.' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base();
      DI.showRegions(f, S, D, s.regions, p.ask, f.t('ans'));
      drawFirm(f, S, D); priceLine(f, S, D, p.P);
      D.line(s.q, 0, s.q, p.P, { c: C.ink, w: 2.5, dash: '5 5', pr: b, reg: false });
      D.line(0, s.A, s.q, s.A, { c: C.tOrange, w: 2, dash: '4 5', pr: b, reg: false }); D.line(0, s.V, s.q, s.V, { c: C.tGreen, w: 2, dash: '4 5', pr: b, reg: false });
      D.dot(s.q, p.P, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) D.xval(s.q, 'q*', { c: C.ink });
      DI.tapGhost(f, D);
    },
    grade: function (f) {
      var p = f.p, s = f.sol, r = DI.regionGrade(f, s.regions, p.ask);
      var hint = { pi: ' Profit is (P - ATC) &times; q: between the price and ATC at q*.', tfc: ' TFC is (ATC - AVC) &times; q: the gap between the two average curves at q*.', tvc: ' TVC is AVC &times; q: from the axis up to AVC at q*.' }[p.ask];
      return {
        total: r.total, msg: r.msg + (r.total ? '' : hint),
        rows: [['Area you tapped', r.hit ? r.hit.short : '-', { pi: 'profit', tfc: 'TFC', tvc: 'TVC' }[p.ask]], ['Profit / TFC / TVC', '', money((p.P - s.A) * s.q) + ' / ' + money(p.F) + ' / ' + money(s.V * s.q)]],
        why: 'At q* = ' + num(s.q, 2) + ': revenue is P &times; q, the whole box up to ' + money(p.P) + '. Cost per unit is ATC = ' + money(s.A) + ', of which AVC = ' + money(s.V) + ' is variable and the gap, AFC = ' + money(s.A - s.V) + ', is fixed. So TVC = ' + money(s.V) + ' &times; ' + num(s.q, 2) + ' = ' + money(s.V * s.q) + ', TFC = ' + money(p.F) + ', and profit = (' + money(p.P) + ' - ' + money(s.A) + ') &times; ' + num(s.q, 2) + ' = ' + money((p.P - s.A) * s.q) + '.'
      };
    }
  });

  /* =====================================================================
     7c  A per-unit tax: move SMC, then tap the new output at the same price
     ===================================================================== */
  var t7c = DI.task({
    key: 'w7c', topic: 'A per-unit tax on the firm', axes: AX,
    gen: function (rng) {
      var p = genFirm(rng); if (!p) return null;
      var c = firm(p); p.t = DI.pick(rng, [4, 5, 6, 8]); p.P = Math.round(c.amin * 1.3 + p.t);
      var q0 = c.qStar(p.P), q1 = c.qStar(p.P - p.t);
      if (q0 > 9 || q0 - q1 < 0.4 || p.P - p.t < c.vmin + 2) return null;
      return p;
    },
    solve: function (p) { var c = firm(p); return { c: c, q0: c.qStar(p.P), q1: c.qStar(p.P - p.t) }; },
    domain: function (p) { return fDom(p, p.P + 4); },
    question: function (f) { return 'The government taxes the firm ' + money(f.p.t) + ' on every unit it sells. Move the SMC curve, then tap the new best output at the same price.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'The firm has ' + stc(p) + ' and the market price stays at ' + money(p.P) + '. Before the tax it produces ' + num(s.q0, 2) + ' units. Drag the round plum handle on SMC.'; },
    steps: [
      { kind: 'drag', label: 'SMC with the tax', prompt: 'Drag the round plum handle: the whole curve moves.', check: function (f) { return f.g.k.moved || 'Drag the knob on SMC.'; } },
      { kind: 'place', key: 'pt', snap: 0.05, label: 'The new best output', prompt: 'Tap the new (q, P).' }
    ],
    initGuess: function (f) { var c = firm(f.p); return { k: { off: 0, x: DI.r6(Math.round(c.qv * 20) / 20), moved: false }, pt: null }; },   // knob low on SMC, away from the answer
    handles: function (f) { if (!f.predicting) return []; return [DI.shiftKnob(f, 'k', f.sol.c.smc, { step: 0, snap: 0.5, tag: function (f) { var o = f.g.k.off; return (o >= 0 ? 'up ' : 'down ') + money(Math.abs(o)); } })]; },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans'), c = s.c;
      drawFirm(f, S, D); priceLine(f, S, D, p.P);
      D.dot(s.q0, p.P, { c: C.ink, r: 6, pr: f.base(), op: 0.6 });
      var mine = function (q) { return c.smc(q) + g.k.off; };
      if (g.k.moved) {
        if (f.predicting) { D.fn(mine, 0, S.X, { c: PLUM, w: 4.5 }); D.curveLabel('your SMC', mine, [0.5, 0.42, 0.58], { c: PLUM, size: S.ss }); }
        else if (f.ghostOn()) D.fn(mine, 0, S.X, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), reg: false });
      }
      DI.tapGhost(f, D);
      if (t > 0) {
        var tx = function (q) { return c.smc(q) + p.t; };
        D.fn(tx, 0, S.X, { c: C.blue, w: 5, pr: t, dash: '12 6' });
        D.dot(s.q1, p.P, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) { D.curveLabel('SMC + ' + money(p.t), tx, [0.45, 0.38, 0.52], { c: C.tBlue, op: l, size: S.ss }); D.line(s.q1, 0, s.q1, p.P, { c: C.ink, w: 2.5, dash: '5 5', reg: false, op: l }); D.xval(s.q1, 'q = ' + num(s.q1, 2), { c: C.ink, op: l }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kS = Kit.Score.lin(g.k.off - p.t, 0.3, p.t * 0.6), d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.q1, p.P) : 1e9, kQ = DI.pxScore(d, 12, 45) * (kS > 0.5 ? 1 : 0.3);
      var msg = kS > 0.8 && kQ > 0.8 ? 'Right: SMC rises by the tax, so at the same price the firm makes less.' :
        (kS > 0.8 ? '' : g.k.off < 0 ? 'A tax raises the cost of every unit: SMC moves up, not down. ' : 'SMC moves up by exactly the tax, ' + money(p.t) + '. ') + (kQ > 0.8 ? '' : 'The new output is where the price line meets the taxed SMC.');
      return {
        total: 40 * kS + 60 * kQ, msg: msg,
        rows: [['SMC moves up by', money(g.k.off), money(p.t)], ['New output', g.pt ? num(g.pt.x, 2) : '-', num(s.q1, 2)]],
        why: 'A ' + money(p.t) + ' tax on every unit adds ' + money(p.t) + ' to the cost of each extra unit, so SMC (and AVC, ATC) shift up by ' + money(p.t) + '. The price is set by the market, so the firm now sets P = SMC + t: ' + num(p.a) + ' - ' + 2 * p.b + 'q + 3q<sup>2</sup> = ' + num(p.P - p.t) + ', giving q = ' + num(s.q1, 2) + ', down from ' + num(s.q0, 2) + '.'
      };
    }
  });

  DI.week(7, { tasks: [t7a, t7b, t7c] });
})();
