/* Draw It, week 10: the Cournot best-response diagram. A cost change moves one best response; Stackelberg
 * and cartel outcomes on the same diagram. Textbook chapter 10 (10.2, 10.4). Firms A and B, market P = a - Q
 * with Q = q_A + q_B; q_A on the horizontal axis, q_B on the vertical. BR_A: q_A = (a - c_A - q_B)/2, which on
 * this diagram is the line q_B = (a - c_A) - 2 q_A. Stackelberg with A leading: q_A = (a - c)/2, q_B = (a - c)/4. */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money;
  var PLUM = C.plum, CA = C.blue, CB = C.orange;
  var AX = { xtitle: 'Firm A output, q_A', ytitle: 'Firm B output, q_B', xname: 'q_A', yname: 'q_B' };
  function nash(a, cA, cB) { return { qA: (a - 2 * cA + cB) / 3, qB: (a - 2 * cB + cA) / 3 }; }
  function brA(a, cA) { return DI.line(a - cA, -2); }                       // q_B as a function of q_A
  function brBfn(a, cB) { return function (qA) { return (a - cB - qA) / 2; }; }
  function dom(a) { var X = Math.ceil(a * 0.62 / 10) * 10; return { X: X, Y: X, xs: X > 60 ? 10 : 5, ys: X > 60 ? 10 : 5 }; }
  function drawBR(f, S, D, a, cA, cB, o) {
    o = o || {}; var b = f.base();
    var la = brA(a, cA), fb = brBfn(a, cB);
    if (o.a !== false) { DI.drawLine(D, S, la, { c: CA, w: 5, pr: b }); if (b > 0.9) DI.nameLine(D, S, 'BR_A', la, [0.08, 0.14, 0.2], { c: C.tBlue, pref: 'aboveOnly' }); }
    D.fn(fb, 0, S.X, { c: CB, w: 5, pr: b });
    if (b > 0.9) D.curveLabel('BR_B', fb, [0.82, 0.9, 0.7], { c: C.tOrange });
  }

  /* =====================================================================
     10a  Firm A's cost changes: move BR_A, then tap the new Cournot equilibrium
     ===================================================================== */
  var t10a = DI.task({
    key: 'w10a', topic: 'A cost change in Cournot', axes: AX, aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var a = DI.pick(rng, [60, 90, 120]), u = a / 30, cA = DI.ri(rng, 0, 4) * u * 2, cB = DI.ri(rng, 0, 4) * u * 2, d = DI.pick(rng, [-2, 2, 3, -3]) * u * 2;
      var cA1 = cA + d; if (cA1 < 0 || cA1 > a / 3) return null;
      var e0 = nash(a, cA, cB), e1 = nash(a, cA1, cB);
      if ([e0.qA, e0.qB, e1.qA, e1.qB].some(function (v) { return v < 4 || v !== Math.round(v); })) return null;
      return { a: a, cA: cA, cB: cB, cA1: cA1 };
    },
    solve: function (p) { return { e0: nash(p.a, p.cA, p.cB), e1: nash(p.a, p.cA1, p.cB), off: p.cA - p.cA1 }; },
    domain: function (p) { return dom(p.a); },
    question: function (f) { return 'Firm A\'s marginal cost ' + (f.p.cA1 < f.p.cA ? 'falls' : 'rises') + ' from ' + money(f.p.cA) + ' to ' + money(f.p.cA1) + '. Move A\'s best response, then tap the new Cournot equilibrium.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Market demand is <b>P = ' + p.a + ' - Q</b>, Q = q<sub>A</sub> + q<sub>B</sub>. Firm B\'s marginal cost is ' + money(p.cB) + '. The best responses cross at N = (' + s.e0.qA + ', ' + s.e0.qB + '). Drag the round plum handle on BR<sub>A</sub>.'; },
    steps: [
      { kind: 'drag', label: 'The new BR_A', prompt: 'Drag the round plum handle on BR_A. It moves parallel to itself.', check: function (f) { return f.g.k.moved || 'Drag the knob.'; } },
      { kind: 'place', key: 'pt', snap: 0.5, label: 'The new equilibrium', prompt: 'Tap where the best responses now cross.' }
    ],
    initGuess: function (f) { return { k: { off: 0, x: DI.r6(Math.round(((f.p.a - f.p.cA) - 0.85 * f.dom.Y) / 2)), moved: false }, pt: null }; },
    handles: function (f) {
      if (!f.predicting) return [];
      return [DI.shiftKnob(f, 'k', brA(f.p.a, f.p.cA), { step: 0, snap: 1, tag: function (f) { var o = f.g.k.off; return 'q_A at q_B = 0: ' + num((f.p.a - f.p.cA + o) / 2, 1); } })];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans'), b = f.base();
      drawBR(f, S, D, p.a, p.cA, p.cB);
      D.dot(s.e0.qA, s.e0.qB, { c: C.ink, r: 7, pr: b, op: 0.7 });
      if (b > 0.5) D.near(s.e0.qA, s.e0.qB, 'N', { c: C.ink, size: S.fs, d: 16, ring: 60 });
      if (g.k.moved) {
        var l1 = DI.up(brA(p.a, p.cA), g.k.off);
        if (f.predicting) { DI.drawLine(D, S, l1, { c: PLUM, w: 4.5 }); DI.nameLine(D, S, 'your BR_A', l1, [0.3, 0.38, 0.22], { c: PLUM, size: S.ss }); }
        else if (f.ghostOn()) DI.drawLine(D, S, l1, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), reg: false });
      }
      DI.tapGhost(f, D);
      if (t > 0) {
        var n1 = brA(p.a, p.cA1);
        DI.drawLine(D, S, n1, { c: CA, w: 5, pr: t, dash: '12 6' });
        D.dot(s.e1.qA, s.e1.qB, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) { DI.nameLine(D, S, 'new BR_A', n1, [0.32, 0.4], { c: C.tBlue, op: f.t('lab'), size: S.ss }); D.near(s.e1.qA, s.e1.qB, 'N_1 (' + s.e1.qA + ', ' + s.e1.qB + ')', { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 120 }); }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      var kB = g.k.moved && Math.sign(g.k.off) === Math.sign(s.off) ? Kit.Score.lin(g.k.off - s.off, 0.6, Math.abs(s.off)) : 0;
      var d = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.e1.qA, s.e1.qB) : 1e9, kN = DI.pxScore(d, 14, 60) * (kB > 0.5 ? 1 : 0.3);
      var cheaper = p.cA1 < p.cA;
      var msg = kB > 0.8 && kN > 0.8 ? 'Right: A\'s best response shifts ' + (cheaper ? 'out' : 'in') + ' and the equilibrium slides along BR<sub>B</sub>.' :
        (kB > 0.8 ? '' : g.k.off && Math.sign(g.k.off) !== Math.sign(s.off) ? 'Wrong way: a ' + (cheaper ? 'lower' : 'higher') + ' cost makes A want to produce ' + (cheaper ? 'more' : 'less') + ' at every q<sub>B</sub>, so BR<sub>A</sub> shifts ' + (cheaper ? 'out' : 'in') + '. ' : 'BR<sub>A</sub> moves by half the cost change at every q<sub>B</sub> (its q<sub>A</sub> intercept goes from ' + num((p.a - p.cA) / 2) + ' to ' + num((p.a - p.cA1) / 2) + '). ') +
        (kN > 0.8 ? '' : 'The new equilibrium is where the new BR<sub>A</sub> crosses BR<sub>B</sub>, which did not move.');
      return {
        total: 40 * kB + 60 * kN, msg: msg,
        rows: [['BR_A hits the q_A axis at', num((p.a - p.cA + g.k.off) / 2, 1), num((p.a - p.cA1) / 2)], ['New equilibrium', g.pt ? '(' + num(g.pt.x, 1) + ', ' + num(g.pt.y, 1) + ')' : '-', '(' + s.e1.qA + ', ' + s.e1.qB + ')']],
        why: 'A\'s best response is q<sub>A</sub> = (' + p.a + ' - c<sub>A</sub> - q<sub>B</sub>)/2. With c<sub>A</sub> = ' + p.cA1 + ' it becomes q<sub>A</sub> = ' + num((p.a - p.cA1) / 2) + ' - q<sub>B</sub>/2: every point moves ' + (cheaper ? 'right' : 'left') + ' by ' + num(Math.abs(p.cA - p.cA1) / 2) + '. B\'s best response is unchanged. Solving both gives q<sub>A</sub> = (a - 2c<sub>A</sub> + c<sub>B</sub>)/3 = ' + s.e1.qA + ' and q<sub>B</sub> = (a - 2c<sub>B</sub> + c<sub>A</sub>)/3 = ' + s.e1.qB + ': A ' + (cheaper ? 'expands and B cuts back' : 'cuts back and B expands') + ', because quantities are strategic substitutes.'
      };
    }
  });

  /* =====================================================================
     10b  Same diagram: tap the Stackelberg outcome (A leads) or the cartel split
     ===================================================================== */
  var t10b = DI.task({
    key: 'w10b', topic: 'Stackelberg and cartel', axes: AX, aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var a = DI.pick(rng, [60, 90, 120]), c = DI.pick(rng, [0, 6, 12, 18, 24, 30]);
      if ((a - c) % 12 || a - c < 36) return null;
      return { a: a, c: c, ask: DI.pick(rng, ['stack', 'cartel']) };
    },
    solve: function (p) { var m = p.a - p.c; return { N: m / 3, sA: m / 2, sB: m / 4, k: m / 4 }; },
    domain: function (p) { return dom(p.a); },
    question: function (f) { return f.p.ask === 'stack' ? 'Firm A moves first and B sees A\'s output before choosing. Tap the Stackelberg outcome.' : 'The two firms form a cartel and split the monopoly output equally. Tap the cartel outcome.'; },
    setup: function (f) { var p = f.p, s = f.sol; return 'Market demand is <b>P = ' + p.a + ' - Q</b> and both firms have marginal cost ' + money(p.c) + '. The best responses cross at the Cournot equilibrium N = (' + s.N + ', ' + s.N + ').'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.5, label: function (f) { return f.p.ask === 'stack' ? 'The Stackelberg outcome' : 'The cartel outcome'; }, prompt: 'Tap the point (q_A, q_B).' }],
    render: function (f, S, D) {
      var p = f.p, s = f.sol, t = f.t('ans'), b = f.base();
      drawBR(f, S, D, p.a, p.c, p.c);
      D.dot(s.N, s.N, { c: C.ink, r: 7, pr: b, op: 0.7 });
      if (b > 0.5) D.near(s.N, s.N, 'N', { c: C.ink, size: S.fs, d: 16, ring: 60 });
      DI.tapGhost(f, D);
      if (t > 0) {
        var x = p.ask === 'stack' ? s.sA : s.k, y = p.ask === 'stack' ? s.sB : s.k;
        if (p.ask === 'cartel') D.line(0, (p.a - p.c) / 2, (p.a - p.c) / 2, 0, { c: C.green, w: 3.5, dash: '8 6', pr: t });
        D.dot(x, y, { c: C.ink, r: 8, pr: t });
        if (f.t('lab') > 0) D.near(x, y, (p.ask === 'stack' ? 'Stackelberg ' : 'cartel ') + '(' + x + ', ' + y + ')', { c: C.ink, size: S.ls, op: f.t('lab'), d: 18, ring: 130 });
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g.pt, S = f.S, st = p.ask === 'stack';
      var x = st ? s.sA : s.k, y = st ? s.sB : s.k, d = g ? DI.pxDist(S, g.x, g.y, x, y) : 1e9, k = DI.pxScore(d, 14, 55);
      var atN = g && DI.pxDist(S, g.x, g.y, s.N, s.N) < 16, swapped = st && g && DI.pxDist(S, g.x, g.y, s.sB, s.sA) < 16;
      var msg = k > 0.8 ? 'Right.' : atN ? 'That is the Cournot equilibrium, where the firms choose at the same time.' : swapped ? 'A is the leader, so A produces more: q<sub>A</sub> is on the horizontal axis.' : st ? 'The follower always ends up on its best response BR<sub>B</sub>; the leader picks the point on BR<sub>B</sub> that is best for A.' : 'A cartel acts as one monopolist: total output is the monopoly output, split in half.';
      return {
        total: 100 * k, msg: msg,
        rows: [['q_A', g ? num(g.x, 1) : '-', num(x)], ['q_B', g ? num(g.y, 1) : '-', num(y)], ['Total Q', g ? num(g.x + g.y, 1) : '-', num(x + y) + ' (Cournot ' + num(2 * s.N) + ')']],
        why: st ? 'Backward induction. B, the follower, plays its best response q<sub>B</sub> = (' + (p.a - p.c) + ' - q<sub>A</sub>)/2. A knows this and substitutes it into its profit, which gives q<sub>A</sub> = (a - c)/2 = ' + s.sA + '. Then q<sub>B</sub> = (a - c)/4 = ' + s.sB + '. The leader produces more than at Cournot (' + s.N + ') and earns more; the follower produces less. Total output rises to ' + (s.sA + s.sB) + '.'
          : 'As one monopolist the firms set MR = MC: ' + p.a + ' - 2Q = ' + p.c + ', so Q = ' + (p.a - p.c) / 2 + ', split ' + s.k + ' each (the straight line sloping down, in green, is every split of that total). It is off both best responses: each firm would gain by producing more, which is why the cartel is a prisoner\'s dilemma and Cournot firms produce ' + s.N + ' each instead.'
      };
    }
  });

  DI.week(10, { tasks: [t10a, t10b] });
})();
