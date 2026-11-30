/* Draw It, week 1: supply and demand shifts, a price held away from equilibrium, the MRS on an
 * indifference curve. Textbook chapter 1 (1.2.3, 1.6). Curve names follow Figure 1.9: D_0 / S_0 move
 * to D_1 / S_1 and the equilibrium moves from E_0 to E_1. The MRS is negative (1.6 sign convention). */
(function () {
  'use strict';
  var DI = window.DrawIt, C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, seg = Kit.seg;
  var PLUM = C.plum, DEM = C.blue, SUP = C.green;
  var line = DI.line, at = DI.at, qAt = DI.qAt, meet = DI.meet, up = DI.up, hShift = DI.hShift;

  // a linear market with a whole-number equilibrium: D: P = a - bD Q, S: P = c + bS Q
  function genMarket(rng) {
    var bD = DI.pick(rng, [1, 1, 2, 0.5]), bS = DI.pick(rng, [1, 1, 0.5, 2]);
    var Qe = DI.ri(rng, 6, 11), Pe = DI.ri(rng, 8, 14);
    var a = Pe + bD * Qe, c = Pe - bS * Qe;
    if (a > 30 || c < 1 || a / bD > 30) return null;
    return { bD: bD, bS: bS, Qe: Qe, Pe: Pe, a: a, c: c };
  }
  function Dl(p) { return line(p.a, -p.bD); }
  function Sl(p) { return line(p.c, p.bS); }
  function mDom(p) { var Y = Math.ceil((p.a + 2) / 4) * 4; return { X: 20, Y: Math.max(Y, 20), xs: 4, ys: 4 }; }
  function eqn(l, nm) { var b = Math.abs(l.b), s = b === 1 ? 'Q' : b === 0.5 ? 'Q/2' : num(b) + 'Q'; return nm + ': P = ' + num(l.a) + (l.b < 0 ? ' - ' : ' + ') + s; }

  // draw D_0 and S_0 with names and E_0
  function baseMarket(f, S, D, o) {
    o = o || {};
    var p = f.p, b = f.base(), d = Dl(p), s = Sl(p);
    DI.drawLine(D, S, d, { c: DEM, w: 5, pr: b });
    DI.drawLine(D, S, s, { c: SUP, w: 5, pr: b });
    if (b > 0.9) {
      DI.nameLine(D, S, o.dName || 'D_0', d, [0.12, 0.2, 0.06], { c: C.tBlue, pref: 'aboveOnly' });
      DI.nameLine(D, S, o.sName || 'S_0', s, [0.85, 0.75, 0.92, 0.65], { c: C.tGreen });
    }
    if (o.eq !== false) {
      D.dot(p.Qe, p.Pe, { c: C.ink, r: 7, pr: b });
      if (b > 0.5) D.near(p.Qe, p.Pe, 'E_0', { c: C.ink, size: S.ls, d: 16, ring: 70 });
    }
  }
  // the student's shifted copy of a curve
  function youCurve(f, S, D, l, g, name) {
    if (!g || !g.moved) return;
    var l1 = up(l, g.off);
    if (f.predicting) {
      DI.drawLine(D, S, l1, { c: PLUM, w: 4.5, layer: 'over', reg: true });
      DI.nameLine(D, S, name, l1, [0.9, 0.8, 0.7, 0.6, 0.3, 0.2], { c: PLUM });
    } else if (f.ghostOn()) {
      DI.drawLine(D, S, l1, { c: PLUM, w: 3, dash: '6 7', op: f.gOp(), layer: 'over', reg: false });
    }
  }
  // knobs sit away from the equilibrium (demand's on its lower right, supply's on its lower left), so a tap on the
  // new equilibrium never grabs a knob
  function knobX(p, S, which) {
    if (which === 'S') return DI.r6(Math.round(p.Qe * 0.35 * 2) / 2);
    var xe = Math.min(S ? S.X : 20, p.a / p.bD * 0.95);
    return DI.r6(Math.round((p.Qe + 0.6 * (xe - p.Qe)) * 2) / 2);
  }
  function dirWord(c, d) { return c === 'D' ? (d > 0 ? 'right (an increase in demand)' : 'left (a decrease in demand)') : (d > 0 ? 'right (an increase in supply)' : 'left (a decrease in supply)'); }
  function curveWord(c) { return c === 'D' ? 'demand' : 'supply'; }
  function updown(v, ref) { return Math.abs(v - ref) < 0.05 ? 'no change' : v > ref ? 'rises' : 'falls'; }

  /* =====================================================================
     1a  Which curve shifts, and where is the new equilibrium?
     ===================================================================== */
  var EVENTS = [
    { m: 'coffee', c: 'D', d: 1, t: 'Incomes rise, and coffee is a normal good.' },
    { m: 'coffee', c: 'D', d: 1, t: 'The price of tea, a substitute for coffee, rises.' },
    { m: 'coffee', c: 'D', d: -1, t: 'The price of cream, a complement of coffee, rises.' },
    { m: 'coffee', c: 'S', d: -1, t: 'A frost destroys part of the coffee bean harvest, so beans cost roasters more.' },
    { m: 'coffee', c: 'S', d: 1, t: 'A new roasting machine cuts the cost of making each pound of coffee.' },
    { m: 'used cars', c: 'D', d: 1, t: 'A chip shortage cuts new-car production, pushing buyers toward used cars.' },
    { m: 'used cars', c: 'D', d: -1, t: 'A recession lowers incomes, and used cars are a normal good.' },
    { m: 'home furniture', c: 'S', d: -1, t: 'Factory closures and shipping delays raise the cost of getting furniture to stores.' },
    { m: 'home furniture', c: 'S', d: 1, t: 'Several new furniture makers enter the market.' },
    { m: 'concert tickets', c: 'D', d: 1, t: 'The band becomes much more popular after a hit song.' },
    { m: 'wheat', c: 'S', d: 1, t: 'A new seed variety raises the yield of every acre.' },
    { m: 'wheat', c: 'S', d: -1, t: 'A drought ruins much of the wheat harvest.' },
    { m: 'gasoline', c: 'D', d: -1, t: 'Electric cars become cheaper, and many drivers switch to them.' }
  ];
  var t1a = DI.task({
    key: 'w1a', topic: 'Which curve shifts?',
    gen: function (rng) { var p = genMarket(rng); if (!p) return null; p.ev = DI.ri(rng, 0, EVENTS.length - 1); return p; },
    solve: function (p) {
      var ev = EVENTS[p.ev], d = Dl(p), s = Sl(p);
      // the reveal draws a shift of 4 units at every price (the question asks only for the direction)
      var h = 4 * ev.d, l1 = ev.c === 'D' ? up(d, -d.b * h) : up(s, -s.b * h);
      var e1 = ev.c === 'D' ? meet(l1, s) : meet(d, l1);
      return { ev: ev, l1: l1, E1: e1 };
    },
    domain: mDom,
    question: function (f) { return 'In the market for ' + f.sol.ev.m + ': ' + f.sol.ev.t + ' Show the effect on the graph.'; },
    setup: function (f) { return 'The market starts at E<sub>0</sub>, where demand D<sub>0</sub> crosses supply S<sub>0</sub>. Drag the curve that shifts (grab its round plum handle) in the direction it moves; the size of the shift is up to you. Then tap the new equilibrium E<sub>1</sub>.'; },
    steps: [
      { kind: 'drag', label: 'Shift the curve that moves', prompt: 'Drag the round plum handle on the curve that shifts. Only one curve moves.', check: function (f) { return f.g.kD.moved || f.g.kS.moved || 'Drag one of the round plum handles to move its curve.'; } },
      { kind: 'place', key: 'pt', label: 'The new equilibrium E_1', prompt: 'Tap where your new curve crosses the curve that did not move.' }
    ],
    initGuess: function (f) { return { kD: { off: 0, x: knobX(f.p, null, 'D'), moved: false }, kS: { off: 0, x: knobX(f.p, null, 'S'), moved: false }, pt: null }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      var p = f.p;
      return [
        DI.shiftKnob(f, 'kD', Dl(p), { step: 0, others: ['kS'], active: f.cur === 0 && !f.g.kD.moved && !f.g.kS.moved, tag: function (f) { return f.g.kD.moved ? 'demand ' + (f.g.kD.off > 0 ? 'right' : 'left') : 'drag demand'; } }),
        DI.shiftKnob(f, 'kS', Sl(p), { step: 0, others: ['kD'], active: f.cur === 0 && !f.g.kD.moved && !f.g.kS.moved, tag: function (f) { return f.g.kS.moved ? 'supply ' + (f.g.kS.off > 0 ? 'left' : 'right') : 'drag supply'; } })
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, ev = s.ev, t = f.t('ans');
      baseMarket(f, S, D);
      youCurve(f, S, D, Dl(p), g.kD, 'D_1');
      youCurve(f, S, D, Sl(p), g.kS, 'S_1');
      if (f.ghostOn() && g.pt) { D.ghost(g.pt.x, g.pt.y, { op: f.gOp() }); DI.youTag(f, D, g.pt.x, g.pt.y); }
      if (t > 0) {
        var col = ev.c === 'D' ? DEM : SUP;
        DI.drawLine(D, S, s.l1, { c: col, w: 5, pr: t });
        DI.nameLine(D, S, ev.c === 'D' ? 'D_1' : 'S_1', s.l1, ev.c === 'D' ? [0.12, 0.2, 0.3] : [0.85, 0.75, 0.65], { c: ev.c === 'D' ? C.tBlue : C.tGreen, op: t });
        // shift arrow at a price between the two curves
        var base = ev.c === 'D' ? Dl(p) : Sl(p), P = ev.c === 'D' ? p.Pe + 0.35 * (p.a - p.Pe) : p.Pe + 0.35 * (S.Y - p.Pe);
        var q0 = qAt(base, P), q1 = qAt(s.l1, P);
        if (q0 > 0.5 && q1 > 0.5 && q0 < S.X && q1 < S.X) D.arrow(q0, P, lerp(q0, q1, t), P, { c: C.ink, w: 3, op: 0.8 });
        var l = f.t('lab');
        if (l > 0) {
          D.drop(s.E1.q, s.E1.P, { op: l, c: C.soft, reg: false });
          D.dot(s.E1.q, s.E1.P, { c: C.ink, r: 8, pr: l });
          D.near(s.E1.q, s.E1.P, 'E_1', { c: C.ink, size: S.ls, d: 16, ring: 70, op: l });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, ev = s.ev, g = f.g, S = f.S;
      var which = g.kD.moved ? 'D' : g.kS.moved ? 'S' : null;
      var dir = which === 'D' ? (g.kD.off > 0 ? 1 : -1) : which === 'S' ? (g.kS.off > 0 ? -1 : 1) : 0;
      var total = 0, msg;
      var okCurve = which === ev.c, okDir = okCurve && dir === ev.d;
      var you1 = which ? curveWord(which) + ' ' + (dir > 0 ? 'right' : 'left') : '-';
      var yourE = null;
      if (which) {
        var l1 = which === 'D' ? up(Dl(p), g.kD.off) : up(Sl(p), g.kS.off);
        yourE = which === 'D' ? meet(l1, Sl(p)) : meet(Dl(p), l1);
      }
      var tapOk = false;
      if (okDir) {
        total = 60;
        if (g.pt && yourE) { var d = DI.pxDist(S, g.pt.x, g.pt.y, yourE.q, yourE.P), k = DI.pxScore(d, 16, 70); total += 40 * k; tapOk = k > 0.8; }
        msg = tapOk ? 'Right curve, right direction, and E<sub>1</sub> sits where your new curve crosses the one that stayed put.'
          : 'Right curve and right direction. Your E<sub>1</sub> should be exactly where your new ' + curveWord(ev.c) + ' curve crosses the ' + curveWord(ev.c === 'D' ? 'S' : 'D') + ' curve that did not move.';
      } else if (okCurve) {
        total = 20;
        msg = 'Right curve, wrong direction. ' + curveWord(ev.c).replace(/^./, function (c) { return c.toUpperCase(); }) + ' shifts ' + (ev.d > 0 ? 'right' : 'left') + ' here.';
      } else {
        msg = 'You moved ' + curveWord(which) + '. This event changes ' + (ev.c === 'D' ? 'what buyers want at each price' : 'what it costs sellers to supply each unit') + ', so it is the ' + curveWord(ev.c) + ' curve that shifts.';
      }
      var Pdir = ev.c === 'D' ? ev.d : -ev.d, Qdir = ev.d;
      var w = function (v) { return v > 0 ? 'rises' : 'falls'; };
      return {
        total: total, msg: msg,
        rows: [['Curve that shifts', you1, curveWord(ev.c) + ' ' + (ev.d > 0 ? 'right' : 'left')],
          ['Price', g.pt ? updown(g.pt.y, p.Pe) : '-', w(Pdir)],
          ['Quantity', g.pt ? updown(g.pt.x, p.Qe) : '-', w(Qdir)]],
        why: ev.t + ' That ' + (ev.c === 'D' ? 'is a change in something other than the price that affects buyers' : 'changes sellers\' costs or numbers') + ', so ' + curveWord(ev.c) + ' shifts ' + dirWord(ev.c, ev.d) + '. ' +
          (ev.c === 'D' ? 'When demand shifts, price and quantity move in the same direction: both ' + w(ev.d) + '.' : 'When supply shifts, price and quantity move in opposite directions: price ' + w(-ev.d) + ' and quantity ' + w(ev.d) + '.') +
          ' The other curve does not move: the market slides along it to E<sub>1</sub> (a change in quantity ' + (ev.c === 'D' ? 'supplied' : 'demanded') + ').'
      };
    }
  });

  /* =====================================================================
     1b  A shift of a given size: drag it, then place E_1
     ===================================================================== */
  var t1b = DI.task({
    key: 'w1b', topic: 'Shift by the right amount',
    gen: function (rng) {
      var p = genMarket(rng); if (!p) return null;
      p.c2 = DI.pick(rng, ['D', 'S']); p.kind = DI.pick(rng, ['h', 'v']); p.sg = DI.pick(rng, [1, -1]);
      p.amt = p.kind === 'h' ? DI.pick(rng, [2, 3, 4, 5]) : DI.pick(rng, [2, 3, 4, 5, 6]);
      var l = p.c2 === 'D' ? Dl(p) : Sl(p), off = p.kind === 'v' ? p.sg * p.amt : -l.b * p.sg * p.amt;
      var l1 = up(l, off), e = p.c2 === 'D' ? meet(l1, Sl(p)) : meet(Dl(p), l1);
      if (!(e.q > 1.5 && e.q < 18.5 && e.P > 1.5 && l1.a > 1 && e.P < mDom(p).Y - 2)) return null;
      if (p.c2 === 'D' && l1.a / p.bD > 21) return null;
      return p;
    },
    solve: function (p) {
      var l = p.c2 === 'D' ? Dl(p) : Sl(p), off = p.kind === 'v' ? p.sg * p.amt : -l.b * p.sg * p.amt;
      var l1 = up(l, off), e = p.c2 === 'D' ? meet(l1, Sl(p)) : meet(Dl(p), l1);
      return { off: off, h: hShift(l, off), l1: l1, E1: e };
    },
    domain: mDom,
    question: function (f) {
      var p = f.p;
      if (p.c2 === 'D') return p.kind === 'h' ? 'Buyers now want ' + p.amt + (p.sg > 0 ? ' more' : ' fewer') + ' units at every price. Shift demand, then place the new equilibrium.'
        : 'Buyers are now willing to pay ' + money(p.amt) + (p.sg > 0 ? ' more' : ' less') + ' for every unit. Shift demand, then place the new equilibrium.';
      return p.kind === 'h' ? 'Sellers now offer ' + p.amt + (p.sg > 0 ? ' more' : ' fewer') + ' units at every price. Shift supply, then place the new equilibrium.'
        : 'Each unit now costs sellers ' + money(p.amt) + (p.sg > 0 ? ' more' : ' less') + ' to produce. Shift supply, then place the new equilibrium.';
    },
    setup: function (f) {
      var p = f.p;
      return 'Demand is <b>' + eqn(Dl(p), 'D_0').replace('D_0', 'D<sub>0</sub>') + '</b> and supply is <b>' + eqn(Sl(p), 'S_0').replace('S_0', 'S<sub>0</sub>') + '</b>. They cross at E<sub>0</sub>: P = ' + money(p.Pe) + ', Q = ' + p.Qe + '.';
    },
    steps: [
      { kind: 'drag', label: function (f) { return 'Shift ' + curveWord(f.p.c2) + ' by the right amount'; }, prompt: 'Drag the round plum handle. The curve moves parallel to itself.', check: function (f) { return f.g.k.moved || 'Drag the round plum handle first.'; } },
      { kind: 'place', key: 'pt', label: 'The new equilibrium E_1', prompt: 'Tap where the new curve crosses the other one.' }
    ],
    initGuess: function (f) { return { k: { off: 0, x: knobX(f.p, null, f.p.c2), moved: false }, pt: null }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      var p = f.p, l = p.c2 === 'D' ? Dl(p) : Sl(p);
      return [DI.shiftKnob(f, 'k', l, { step: 0, active: f.cur === 0 && !f.g.k.moved,
        tag: function (f) { var g = f.g.k; return p.kind === 'v' ? (g.off >= 0 ? 'up ' : 'down ') + money(Math.abs(g.off)) : (hShift(l, g.off) >= 0 ? 'right ' : 'left ') + num(Math.abs(hShift(l, g.off)), 2) + ' units'; } })];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, t = f.t('ans');
      baseMarket(f, S, D);
      youCurve(f, S, D, p.c2 === 'D' ? Dl(p) : Sl(p), g.k, p.c2 === 'D' ? 'D_1' : 'S_1');
      if (f.ghostOn() && g.pt) { D.ghost(g.pt.x, g.pt.y, { op: f.gOp() }); DI.youTag(f, D, g.pt.x, g.pt.y); }
      if (t > 0) {
        DI.drawLine(D, S, s.l1, { c: p.c2 === 'D' ? DEM : SUP, w: 5, pr: t });
        DI.nameLine(D, S, p.c2 === 'D' ? 'D_1' : 'S_1', s.l1, p.c2 === 'D' ? [0.12, 0.2, 0.3] : [0.85, 0.75, 0.65], { c: p.c2 === 'D' ? C.tBlue : C.tGreen, op: t });
        var l = f.t('lab');
        if (l > 0) {
          D.drop(s.E1.q, s.E1.P, { op: l, c: C.soft, reg: false });
          D.dot(s.E1.q, s.E1.P, { c: C.ink, r: 8, pr: l });
          D.near(s.E1.q, s.E1.P, 'E_1', { c: C.ink, size: S.ls, d: 16, ring: 70, op: l });
          D.xval(s.E1.q, num(s.E1.q, 2), { c: C.ink, op: l });
          D.yval(s.E1.P, money(s.E1.P), { c: C.ink, op: l });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S, l = p.c2 === 'D' ? Dl(p) : Sl(p);
      var total = 0, msg, rows = [];
      var right = g.k.moved && Math.sign(g.k.off) === Math.sign(s.off);
      var sizeK = right ? Kit.Score.lin(g.k.off - s.off, 0.26, Math.abs(s.off)) : 0;
      total += 50 * sizeK;
      var dE = g.pt ? DI.pxDist(S, g.pt.x, g.pt.y, s.E1.q, s.E1.P) : 1e9, eK = DI.pxScore(dE, 16, 80) * (right ? 1 : 0.3);
      total += 50 * eK;
      var showShift = function (off) { return p.kind === 'v' ? (off >= 0 ? 'up ' : 'down ') + money(Math.abs(off)) : (hShift(l, off) >= 0 ? 'right ' : 'left ') + num(Math.abs(hShift(l, off)), 2); };
      rows.push([curveWord(p.c2).replace(/^./, function (c) { return c.toUpperCase(); }) + ' shifts', g.k.moved ? showShift(g.k.off) : '-', showShift(s.off)]);
      rows.push(['New price', g.pt ? money(g.pt.y) : '-', money(s.E1.P)]);
      rows.push(['New quantity', g.pt ? num(g.pt.x, 1) : '-', num(s.E1.q, 2)]);
      if (!right) msg = 'Your curve moved the wrong way. ' + (p.kind === 'v' ? (s.off > 0 ? 'Up' : 'Down') + ' by ' + money(p.amt) + ' at every quantity' : (s.h > 0 ? 'Right' : 'Left') + ' by ' + p.amt + ' units at every price') + ' is the shift.';
      else if (sizeK < 0.8) msg = 'Right direction, but the size is off. ' + (p.kind === 'v' ? 'Every point moves ' + (s.off > 0 ? 'up' : 'down') + ' by ' + money(p.amt) + '.' : 'Every point moves ' + (s.h > 0 ? 'right' : 'left') + ' by ' + p.amt + ' units, which is ' + money(Math.abs(s.off)) + ' ' + (s.off > 0 ? 'up' : 'down') + ' on this curve.');
      else msg = eK > 0.8 ? 'The shift and the new equilibrium are both right.' : 'The shift is right; your E<sub>1</sub> is off. It is where the new curve crosses the other curve.';
      var other = p.c2 === 'D' ? Sl(p) : Dl(p);
      return {
        total: total, msg: msg, rows: rows,
        why: (p.kind === 'h' ? 'A change of ' + p.amt + ' units at every price moves the curve sideways by ' + p.amt + '; on a line with slope ' + num(l.b, 2) + ' that is the same as moving it ' + (s.off > 0 ? 'up' : 'down') + ' by ' + money(Math.abs(s.off)) + '. '
          : 'A change of ' + money(p.amt) + ' per unit moves every point of the curve ' + (s.off > 0 ? 'up' : 'down') + ' by ' + money(p.amt) + '. ') +
          'The new curve is <b>' + eqn(s.l1, p.c2 === 'D' ? 'D_1' : 'S_1').replace(/_1/, '<sub>1</sub>') + '</b>. Setting it equal to ' + eqn(other, p.c2 === 'D' ? 'S' : 'D') + ' gives Q = ' + num(s.E1.q, 2) + ' and P = ' + money(s.E1.P) + '.'
      };
    }
  });

  /* =====================================================================
     1c  A price held above or below equilibrium: mark Q_d and Q_s
     ===================================================================== */
  var t1c = DI.task({
    key: 'w1c', topic: 'Surplus or shortage',
    gen: function (rng) {
      var p = genMarket(rng); if (!p) return null;
      p.above = rng() < 0.5; p.gap = DI.pick(rng, [2, 3, 4, 5]);
      p.P = p.above ? p.Pe + p.gap : p.Pe - p.gap;
      var qd = qAt(Dl(p), p.P), qs = qAt(Sl(p), p.P);
      if (qd < 1 || qs < 1 || qd > 19 || qs > 19 || p.P < 1) return null;
      return p;
    },
    solve: function (p) { var qd = qAt(Dl(p), p.P), qs = qAt(Sl(p), p.P); return { qd: qd, qs: qs, ex: Math.abs(qs - qd) }; },
    domain: mDom,
    question: function (f) { return 'The price is held at ' + money(f.p.P) + ', ' + (f.p.above ? 'above' : 'below') + ' equilibrium. Mark how much buyers want and how much sellers offer.'; },
    setup: function (f) { var p = f.p; return 'Demand is <b>' + eqn(Dl(p), 'D') + '</b> and supply is <b>' + eqn(Sl(p), 'S') + '</b>; they cross at P = ' + money(p.Pe) + '. Drag the two round plum handles along the ' + money(p.P) + ' price line: one to the quantity demanded Q<sub>d</sub>, one to the quantity supplied Q<sub>s</sub>.'; },
    steps: [{ kind: 'drag', label: 'Q_d and Q_s at the held price', prompt: function (f) { return f.g.md || f.g.ms ? 'Good. Now the other knob.' : 'Drag both round plum handles along the price line.'; }, check: function (f) { return (f.g.md && f.g.ms) || 'Move both knobs.'; } }],
    initGuess: function (f) { return { qd: 1, qs: 19, md: false, ms: false }; },
    handles: function (f, S) {
      if (!f.predicting) return [];
      var P = f.p.P;
      return [
        { x: f.g.qd, y: P, c: PLUM, grip: 'h', step: 0, active: !f.g.md, snap: { x: 0.5, y: 0 }, kstep: { x: 0.5, y: 0 }, id: 'qd', tag: function (f) { return 'Q_d = ' + num(f.g.qd, 1); }, set: function (f, X) { f.g.qd = X; f.g.md = true; } },
        { x: f.g.qs, y: P, c: PLUM, grip: 'h', step: 0, active: !f.g.ms, snap: { x: 0.5, y: 0 }, kstep: { x: 0.5, y: 0 }, id: 'qs', tag: function (f) { return 'Q_s = ' + num(f.g.qs, 1); }, set: function (f, X) { f.g.qs = X; f.g.ms = true; } }
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      baseMarket(f, S, D, { dName: 'D', sName: 'S', eq: true });
      D.line(0, p.P, S.X, p.P, { c: C.ink, w: 2.5, dash: '8 7', pr: b, layer: 'over' });
      if (b > 0.5) DI.nameH(D, S, 'P = ' + money(p.P), p.P, { c: C.ink, size: S.ls });
      if (f.predicting) {
        if (!DI.busy(f, 'qd')) D.label('Q_d', D.around(g.qd, p.P, 26), { c: PLUM, size: S.ls, prio: 0, ring: 60 });
        if (!DI.busy(f, 'qs')) D.label('Q_s', D.around(g.qs, p.P, 26), { c: PLUM, size: S.ls, prio: 0, ring: 60 });
        return;
      }
      if (f.ghostOn()) { D.ghost(g.qd, p.P, { op: f.gOp() }); D.ghost(g.qs, p.P, { op: f.gOp() }); }
      if (t > 0) {
        D.line(s.qd, 0, s.qd, p.P, { c: DEM, w: 2.5, dash: '5 5', pr: t, reg: false });
        D.line(s.qs, 0, s.qs, p.P, { c: SUP, w: 2.5, dash: '5 5', pr: t, reg: false });
        D.dot(s.qd, p.P, { c: DEM, r: 9, pr: t }); D.dot(s.qs, p.P, { c: SUP, r: 9, pr: t });
        var lo = Math.min(s.qd, s.qs), hi = Math.max(s.qd, s.qs), l = f.t('lab');
        if (l > 0) {
          D.arrow(lo, p.P + (p.above ? 1.2 : -1.2) * f.dom.Y / 24, hi, p.P + (p.above ? 1.2 : -1.2) * f.dom.Y / 24, { c: C.red, w: 3, op: l });
          D.label((p.above ? 'excess supply ' : 'excess demand ') + num(s.ex, 2), D.around((lo + hi) / 2, p.P + (p.above ? 2.6 : -2.6) * f.dom.Y / 24, 6), { c: C.tRed, size: S.ls, op: l, prio: 0, ring: 80 });
          D.xval(s.qd, 'Q_d = ' + num(s.qd, 2), { c: C.tBlue, op: l, anchor: s.qd < s.qs ? 'end' : 'start' });
          D.xval(s.qs, 'Q_s = ' + num(s.qs, 2), { c: C.tGreen, op: l, anchor: s.qs < s.qd ? 'end' : 'start' });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var kd = Kit.Score.lin(g.qd - s.qd, 0.3, 4), ks = Kit.Score.lin(g.qs - s.qs, 0.3, 4);
      var swapped = Math.abs(g.qd - s.qs) < 0.6 && Math.abs(g.qs - s.qd) < 0.6 && Math.abs(s.qd - s.qs) > 1;
      var total = 50 * kd + 50 * ks, msg;
      if (swapped) msg = 'You swapped them. Q<sub>d</sub> is read off the demand curve and Q<sub>s</sub> off the supply curve.';
      else if (kd > 0.8 && ks > 0.8) msg = 'Both quantities are right.';
      else msg = (kd > 0.8 ? '' : 'Q<sub>d</sub> is where the price line meets demand. ') + (ks > 0.8 ? '' : 'Q<sub>s</sub> is where the price line meets supply.');
      return {
        total: total, msg: msg,
        rows: [['Quantity demanded Q_d', num(g.qd, 1), num(s.qd, 2)], ['Quantity supplied Q_s', num(g.qs, 1), num(s.qs, 2)], [p.above ? 'Excess supply' : 'Excess demand', num(Math.abs(g.qs - g.qd), 1), num(s.ex, 2)]],
        why: 'At ' + money(p.P) + ' buyers move along demand to Q<sub>d</sub> = ' + num(s.qd, 2) + ' and sellers move along supply to Q<sub>s</sub> = ' + num(s.qs, 2) + '. ' +
          (p.above ? 'Above equilibrium sellers offer more than buyers want: an excess supply (a surplus) of ' + num(s.ex, 2) + ' units. Sellers who cannot sell would cut their prices.'
            : 'Below equilibrium buyers want more than sellers offer: an excess demand (a shortage) of ' + num(s.ex, 2) + ' units. Buyers competing for the scarce goods would bid the price up.')
      };
    }
  });

  /* =====================================================================
     1d  Where on the indifference curve is the MRS equal to -k?   U = X^1/2 Y^1/2, MRS = -Y/X (1.6.4)
     ===================================================================== */
  var KS = [[1, 4], [1, 1], [4, 1], [4, 9], [9, 4], [1, 9], [9, 1]];   // k = num / den, a square so U is a whole number
  var t1d = DI.task({
    key: 'w1d', topic: 'MRS on an indifference curve',
    axes: { xtitle: 'Food, X', ytitle: 'Clothing, Y', xname: 'X', yname: 'Y' },
    aspect: 0.9, narrowAspect: 1.0,
    gen: function (rng) {
      var kk = DI.pick(rng, KS), k = kk[0] / kk[1], X0 = DI.ri(rng, 2, 9), Y0 = X0 * k;
      if (Y0 !== Math.round(Y0) || Y0 < 2 || Y0 > 14 || X0 > 14) return null;
      var U = Math.sqrt(X0 * Y0);
      if (U < 3 || U > 8 || U !== Math.round(U)) return null;
      return { k: k, kn: kk[0], kd: kk[1], X0: X0, Y0: Y0, U2: X0 * Y0 };
    },
    solve: function (p) { return { x: p.X0, y: p.Y0, U: Math.sqrt(p.U2) }; },
    domain: function () { return { X: 16, Y: 16, xs: 2, ys: 2 }; },
    question: function (f) { return 'Tap the bundle on this indifference curve where the MRS is ' + (f.p.k === 1 ? '-1' : '-' + (f.p.kd === 1 ? f.p.kn : f.p.kn + '/' + f.p.kd)) + '.'; },
    setup: function (f) { return 'Her utility is <b>U = X<sup>1/2</sup>Y<sup>1/2</sup></b>, so <span style="white-space:nowrap">MU<sub>X</sub> = &frac12;X<sup>-1/2</sup>Y<sup>1/2</sup></span> and <span style="white-space:nowrap">MU<sub>Y</sub> = &frac12;X<sup>1/2</sup>Y<sup>-1/2</sup></span>. The curve shown is every bundle with U = ' + num(Math.sqrt(f.p.U2), 3) + ' (XY = ' + f.p.U2 + '). The MRS is the slope of the curve.'; },
    steps: [{ kind: 'place', key: 'pt', snap: 0.1, label: 'The bundle with that MRS', prompt: 'Tap the point on the curve. You can drag it after.' }],
    hover: { snap: 0.5 },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), t = f.t('ans');
      var ic = function (x) { return x > 0 ? p.U2 / x : Infinity; };
      D.fn(ic, p.U2 / S.Y, S.X, { c: C.purple, w: 5, pr: b });
      if (b > 0.9) D.curveLabel('U = ' + num(s.U, 3), ic, [0.9, 0.8, 0.95], { c: C.tPurple, pref: 'aboveOnly' });
      if (f.ghostOn() && g.pt) { D.ghost(g.pt.x, g.pt.y, { op: f.gOp() }); DI.youTag(f, D, g.pt.x, g.pt.y); }
      if (t > 0) {
        // the tangent with slope -k through the answer
        var m = -p.k, x0 = s.x, y0 = s.y, xa = Math.max(0, x0 - 3.5), xb = Math.min(S.X, x0 + 3.5);
        D.line(xa, y0 + m * (xa - x0), xb, y0 + m * (xb - x0), { c: C.ink, w: 3, dash: '7 6', pr: t });
        D.dot(x0, y0, { c: C.ink, r: 8, pr: t });
        var l = f.t('lab');
        if (l > 0) {
          D.drop(x0, y0, { op: l, reg: false });
          D.near(x0, y0, 'MRS = ' + num(m, 2) + ' at (' + num(x0) + ', ' + num(y0) + ')', { c: C.ink, size: S.ls, op: l, d: 20, ring: 120 });
        }
      }
    },
    grade: function (f) {
      var p = f.p, s = f.sol, g = f.g, S = f.S;
      if (!g.pt) return { total: 0, msg: '', rows: [['Bundle', '-', '(' + num(s.x) + ', ' + num(s.y) + ')']], why: why() };
      var d = DI.pxDist(S, g.pt.x, g.pt.y, s.x, s.y), k = DI.pxScore(d, 16, 90);
      var onIC = Math.abs(g.pt.x * g.pt.y - p.U2) / p.U2 < 0.12;
      var mrs = g.pt.x > 0 ? -g.pt.y / g.pt.x : null;
      var msg = k > 0.8 ? 'Right: at that bundle Y/X = ' + num(p.k, 2) + ', so the MRS is ' + num(-p.k, 2) + '.'
        : (onIC ? 'That bundle is on the curve, but the MRS there is -Y/X = ' + num(mrs, 2) + ', not ' + num(-p.k, 2) + '.' : 'That bundle is not on the indifference curve. Tap a point on the curve.') +
          (mrs != null && Math.abs(mrs) > p.k ? ' Move down the curve, where it is flatter.' : mrs != null ? ' Move up the curve, where it is steeper.' : '');
      function why() { return 'With U = X<sup>1/2</sup>Y<sup>1/2</sup>, MRS = -MU<sub>X</sub>/MU<sub>Y</sub> = -Y/X. Setting -Y/X = ' + num(-p.k, 2) + ' gives Y = ' + num(p.k, 2) + 'X. On the curve XY = ' + p.U2 + ', so ' + num(p.k, 2) + 'X<sup>2</sup> = ' + p.U2 + ': X = ' + num(s.x) + ' and Y = ' + num(s.y) + '. The MRS shrinks in size as you move down the curve (diminishing MRS).'; }
      return { total: 100 * k, msg: msg, rows: [['Bundle (X, Y)', '(' + num(g.pt.x, 1) + ', ' + num(g.pt.y, 1) + ')', '(' + num(s.x) + ', ' + num(s.y) + ')'], ['MRS there', mrs == null ? '-' : num(mrs, 2), num(-p.k, 2)]], why: why() };
    }
  });

  DI.week(1, { tasks: [t1a, t1b, t1c, t1d] });
})();
