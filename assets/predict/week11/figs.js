/* Week 11 figures as predict-then-see specs on the shared kit (../kit/kit.js, README there).
 * Ported from the original prototype lab/week11/v5 (same questions and reveals, on the kit's flow).
 * Economics lives in models.js; verify.js checks every randomized draw.
 * Colors follow week11-viz.html and the fig111 film: MB / demand blue, private cost green (11.1) or
 * orange (11.3), social cost red, social benefit green, tax and subsidy gold, deadweight loss red,
 * Plant A blue and Plant B orange (11.2), MB_A blue, MB_B orange and their vertical sum green (11.4), the mill's
 * gain blue and the fishery's damage MEC red (11.5). Plum always means "you".
 * Keyboard: in multi-handle steps the current step's handle is listed first (see NOTES.md, kit focus). */
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, seg = Kit.seg;
  var M = window.W11, PLUM = C.plum;

  // the current step's handle first, so keyboard focus lands on it (kit keeps the focused index)
  function activeFirst(hs) { return hs.filter(function (h) { return h.active; }).concat(hs.filter(function (h) { return !h.active; })); }
  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) D.near(x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, ring: 70 }); }
  function plus(c, v) { return c ? c + ' + ' + v : v; }          // "10 + Q" or "Q"
  function coef(k, v) { return (k === 1 ? '' : k) + v; }          // "2e" or "e"
  function sub(s) { return Kit.rich(s); }
  // a label beside the vertical edge of a deadweight-loss triangle (edge at x from yLo to yHi), apex at (ax, ay)
  function sideLabel(D, S, s, x, yLo, yHi, ax, o) {
    var px = S.x(x), right = x > ax, mid = S.y((yLo + yHi) / 2) + 6;
    return D.label(s, [{ x: px + (right ? 14 : -14), y: mid, anchor: right ? 'start' : 'end' }, { x: px + (right ? 14 : -14), y: S.y(yLo) + 24, anchor: right ? 'start' : 'end' },
      { x: px, y: S.y(Math.min(yLo, yHi)) + 30, anchor: 'middle' }, { x: px + (right ? 14 : -14), y: S.y(yHi) - 8, anchor: right ? 'start' : 'end' }], Object.assign({ size: S.ls, ring: 90 }, o || {}));
  }
  var AXQ = { xtitle: 'Quantity', ytitle: '$ per unit' };
  // is a handle that passes test(h) being dragged or keyed right now? (hide a static label that repeats its tag)
  function busy(f, test) { var d = f.drag; return !!((d && d.kind === 'handle' && test(d.h)) || (f.kbd && f._kh && test(f._kh))); }

  /* =====================================================================
     11.1  Negative externality and the Pigouvian tax (has a film)
     ===================================================================== */
  function taxNow(f) { return f.exploring ? f.ex.t : f.predicting ? 0 : f.p.m * f.t('tax'); }
  var f111 = {
    key: 'f111', num: '11.2', book: 'Textbook Fig 11.2, Example 11.2', topic: 'Negative externality & the Pigouvian tax', short: 'Pigouvian tax', model: M.pigou, axes: AXQ,
    film: { name: 'fig111-pigou', label: 'Animation: negative externality and the Pigouvian tax', title: 'Watch first, 35 seconds',
      caption: 'With MB = 100 - Q, PMC = 10 + Q and $20 of harm per unit, the market makes 45 units, 10 more than the efficient 35, and leaves a $100 deadweight loss. A $20 tax lifts private cost onto SMC, so the market lands on 35 by itself. Then try it below.' },
    question: 'Where will the market end up, and where should it be?',
    setup: function (f) {
      var p = f.p;
      return 'Buyers value each unit along the <b class="c-blue">blue line, MB = ' + p.a + ' - Q</b>. Firms pay the <b class="c-green">green line, PMC = ' + plus(p.c, 'Q') +
        '</b>. Each unit also does <b>' + money(p.m) + ' of harm</b> downstream (the marginal external cost, MEC), a cost the firms never pay.';
    },
    steps: [
      { kind: 'place', key: 'mk', handle: false, snap: 1, label: 'Where the market ends up', prompt: 'Tap the graph where buyers and sellers will settle. Drag to adjust.',
        kstart: function (f) { return { x: Math.round(0.25 * f.p.a), y: Math.round(0.5 * f.dom.Y) }; } },
      { kind: 'place', key: 'op', handle: false, snap: 1, label: 'Where it should be', prompt: function (f) { return 'Now tap where output should be, once the ' + money(f.p.m) + ' of harm per unit counts.'; },
        kstart: function (f) { return { x: Math.round(0.15 * f.p.a), y: Math.round(0.6 * f.dom.Y) }; } },
      { kind: 'drag', label: 'The tax that fixes it', prompt: 'Drag the gold handle up to the tax per unit that moves the market to where it should be.',
        check: function (f) { return f.g.tm ? true : 'Drag the gold handle up first.'; } }
    ],
    kbdHint: 'Keyboard: Enter drops a point, arrow keys move it, Enter confirms. Then arrow keys raise the tax.',
    // rule 2: the two drawn lines at the pointer's quantity (what a student reads off by hand); SMC and the
    // deadweight loss only in Explore (in the question SMC is not drawn: it is what they must find)
    hover: { snap: 1, value: function (f, x) {
      var p = f.p;
      return f.exploring ? 'MB ' + money(p.a - x) + ', SMC ' + money(p.c + p.m + x) : 'MB ' + money(p.a - x) + ', PMC ' + money(p.c + x);
    } },
    initGuess: function () { return { mk: null, op: null, t: 0, tm: false }; },
    handles: function (f, S) {
      var p = f.p, g = f.g, xq = M.pigou.xq(p), top = Math.max(0, S.Y - p.c - xq);
      function taxH(get, setv, col, step, active) {
        return { x: xq, y: p.c + xq + get(), c: col, grip: 'v', step: step, active: active, tax: true,
          tag: function (f) {
            var t = Math.round(get()); if (!f.exploring) return 'tax ' + money(t);
            var w = M.pigou.withTax(f.p, get());
            return 'tax ' + money(t) + '\nQ = ' + num(w.Q) + ', DWL ' + money(w.dwl);
          },
          set: function (f, X, Y) { setv(f, Math.round(clamp(Y - p.c - xq, 0, top))); },
          key: function (f, dx, dy) { setv(f, clamp(get() + (dy || dx), 0, top)); if (f.exploring) { f.ex.touched = true; f.resolve(); } } };
      }
      if (f.predicting) {
        var hs = [];
        if (g.mk) hs.push({ x: g.mk.x, y: g.mk.y, snap: 1, step: 0, active: f.cur === 0, noAutoDone: true, set: function (f, X, Y) { f.g.mk = { x: X, y: Y }; } });
        if (g.op) hs.push({ x: g.op.x, y: g.op.y, snap: 1, step: 1, active: f.cur === 1, noAutoDone: true, set: function (f, X, Y) { f.g.op = { x: X, y: Y }; } });
        if (f.cur >= 2 || f.done[2]) hs.push(taxH(function () { return f.g.t; }, function (f, v) { f.g.t = v; f.g.tm = true; }, C.gold, 2, f.cur === 2));
        return activeFirst(hs);
      }
      if (f.exploring) return [taxH(function () { return f.ex.t; }, function (f, v) { f.ex.t = v; }, C.gold, null, true)];
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, X = S.X;
      var MB = function (q) { return p.a - q; }, PMC = function (q) { return p.c + q; }, SMC = function (q) { return p.c + p.m + q; };
      var t = taxNow(f), w = M.pigou.withTax(p, t), xq = M.pigou.xq(p);
      var smc = f.t('smc'), mk = f.t('mk'), op = f.t('op'), dw = f.t('dwl');
      var showTax = (f.predicting && (f.cur >= 2 || f.done[2])) || (f.truth && t > 0.2);
      var tLine = f.predicting ? g.t : t;
      // deadweight loss, following the market as the tax moves it
      if (f.truth && dw > 0 && Math.abs(w.Q - s.Qs) > 0.05)
        D.area([[s.Qs, s.Ps], [w.Q, MB(w.Q)], [w.Q, SMC(w.Q)]], { fill: C.red, fo: 0.3, stroke: C.red, sw: 2, op: dw });
      D.line(0, p.a, p.a, 0, { c: C.blue, w: 5, pr: b });
      D.line(0, p.c, X, p.c + X, { c: C.green, w: 5, pr: b });
      if (smc > 0) D.line(0, p.c + p.m, X, p.c + p.m + X, { c: C.red, w: 5, pr: smc });
      if (showTax && tLine > 0.2) D.line(0, p.c + tLine, X, p.c + tLine + X, { c: C.gold, w: 3.5, dash: '11 9' });
      if (f.ghostOn() && g.tm && Math.abs(g.t - p.m) > 0.5) D.line(0, p.c + g.t, X, p.c + g.t + X, { c: PLUM, w: 3, dash: '4 7', op: 0.6 * f.gOp() });
      // the tax arrow at xq, from PMC up by the tax
      var tA = f.predicting ? (showTax ? g.t : -1) : t;
      if (tA > 0.2) D.arrow(xq, PMC(xq), xq, PMC(xq) + tA, { c: C.gold, w: 4 });
      if (tA >= 0 && (f.predicting || t > 0.5) && !busy(f, function (h) { return h.tax; })) {
        var ax = S.x(xq), ay0 = S.y(PMC(xq)), ay1 = S.y(PMC(xq) + Math.max(0, tA)), my = (ay0 + ay1) / 2;
        D.label('tax ' + money(Math.round(tA)), [{ x: ax + 16, y: my + 7, anchor: 'start' }, { x: ax - 16, y: my + 7, anchor: 'end' }, { x: ax + 14, y: ay0 + 26, anchor: 'start' },
          { x: ax, y: ay1 - 26, anchor: 'middle' }, { x: ax, y: ay0 + 30, anchor: 'middle' }], { c: C.tGold, size: S.ls, prio: 0, ring: 90 });
      }
      // truth: Q*, the market, the deadweight loss
      if (f.truth) {
        if (mk > 0) D.xval(s.QE, 'Q_E = ' + num(s.QE), { c: C.soft, op: mk, anchor: 'start', dx: 8 });
        if (op > 0) {
          D.line(s.Qs, s.Ps, s.Qs, 0, { c: C.red, w: 2.5, dash: '6 6', pr: op, noclip: true, layer: 'over' });
          D.xval(s.Qs, 'Q* = ' + num(s.Qs), { c: C.tRed, op: op, anchor: 'end', dx: -8 });
          D.dot(s.Qs, s.Ps, { c: C.red, r: 10, pr: op });
        }
        if (mk > 0 && Math.abs(w.Q - s.Qs) > 0.3) {
          if (Math.abs(w.Q - s.QE) > 0.3) D.line(w.Q, w.P, w.Q, 0, { c: C.soft, w: 2.5, dash: '6 6', layer: 'over' });
          D.dot(w.Q, w.P, { c: C.ink, r: 10, pr: mk });
        }
        var dwOp = f.exploring ? 1 : dw * (1 - f.t('tax'));
        if (dwOp > 0.05 && w.dwl > 0.5) sideLabel(D, S, 'DWL ' + money(f.exploring ? w.dwl : s.dwl), w.Q, MB(w.Q), SMC(w.Q), s.Qs, { c: C.tRed, op: dwOp });
      }
      if (b > 0.85) {
        D.curveLabel('MB', MB, [0.88, 0.8, 0.7, 0.15, 0.25], { c: C.tBlue });
        D.curveLabel(S.narrow ? 'PMC' : 'PMC (supply)', PMC, [0.72, 0.82, 0.62, 0.5, 0.4], { c: C.tGreen, pref: 'below' });
      }
      if (smc > 0.85) D.curveLabel(f.truth && Math.abs(t - p.m) < 0.5 && t > 0.5 ? 'PMC + tax = SMC' : 'SMC', SMC, [0.5, 0.42, 0.6, 0.32, 0.7, 0.22], { c: C.tRed });
      // the student's points
      if (f.predicting) {
        if (g.mk) D.near(g.mk.x, g.mk.y, 'market', { c: PLUM, size: S.ls, d: 22, prio: 0 });
        if (g.op) D.near(g.op.x, g.op.y, 'best', { c: PLUM, size: S.ls, d: 22, prio: 0 });
      } else if (f.ghostOn()) {
        if (g.mk) { D.ghost(g.mk.x, g.mk.y, { op: f.gOp() }); youTag(f, D, g.mk.x, g.mk.y, 'you: market'); }
        if (g.op) { D.ghost(g.op.x, g.op.y, { op: f.gOp() }); youTag(f, D, g.op.x, g.op.y, 'you: best'); }
      }
    },
    reveal: function () { return [['ghost', 0, 450], ['smc', 250, 900], ['mk', 1000, 450], ['op', 1400, 450], ['dwl', 1850, 600], ['tax', 3200, 1400]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      return {
        rows: [
          ['Market quantity', g.mk ? num(g.mk.x) : '-', num(s.QE)],
          ['Best quantity, Q*', g.op ? num(g.op.x) : '-', num(s.Qs)],
          ['Tax per unit', money(g.t), money(s.tax)]
        ],
        why: 'Firms stop where their own cost meets MB: ' + plus(p.c, 'Q') + ' = ' + p.a + ' - Q at <b>Q<sub>E</sub> = ' + num(s.QE) + '</b>, price ' + money(s.PE) + '. Count the ' + money(p.m) +
          ' of harm and SMC meets MB sooner, at <b>Q* = ' + num(s.Qs) + '</b>, price ' + money(s.Ps) + '. The units in between cost society more than buyers value them: a deadweight loss of &frac12; &times; ' +
          num(s.QE - s.Qs) + ' &times; ' + money(p.m) + ' = <b>' + money(s.dwl) + '</b>. A tax of <b>' + money(s.tax) + '</b> a unit, exactly the MEC, lifts PMC onto SMC: buyers pay ' + money(s.Ps) + ', firms keep ' + money(s.keep) + ', and the loss is gone.'
      };
    },
    explore: {
      init: function (f) { f.ex.t = f.p.m; },
      hint: 'Drag the gold handle to try any tax, or change the harm each unit does (MEC). If the tax matches the harm, it follows along.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'Harm per unit, MEC', get: function (f) { return f.p.m; }, step: 2, min: 0, max: M.pigou.mMax(f.p), fmt: money, dur: 400,
          set: function (f, v) { if (Math.abs(f.ex.t - f.p.m) < 1e-6) f.ex.t = v; f.p.m = v; } }];
      },
      readout: function (f) {
        var p = f.p, t = Math.round(f.ex.t), w = M.pigou.withTax(p, f.ex.t), s = f.sol;
        if (Math.abs(f.ex.t - p.m) < 0.5) return 'Tax <b>' + money(t) + '</b> = MEC: the market makes <b>' + num(w.Q) + '</b>, which is Q*. <span class="good">No deadweight loss.</span>' +
          (p.m === 0 ? ' With no harm, the market was already efficient.' : '');
        return 'Tax <b>' + money(t) + '</b>: the market makes <b>' + num(w.Q) + '</b>, Q* is ' + num(s.Qs) + '. Deadweight loss <b class="bad">' + money(w.dwl) + '</b>. ' +
          (f.ex.t < p.m ? 'Still too much output.' : 'Now too little.');
      }
    }
  };

  /* =====================================================================
     11.2  Cap-and-trade: equalizing marginal abatement cost
     ===================================================================== */
  function splitText(D, S, x, T, op, ls) {
    D.text(S.x(x) - 10, S.y0 - 12, 'A ' + num(x), { size: ls, c: C.tBlue, anchor: 'end', op: op, reg: true });
    D.text(S.x(x) + 10, S.y0 - 12, 'B ' + num(T - x), { size: ls, c: C.tOrange, anchor: 'start', op: op, reg: true });
  }
  // "a_A = 40, a_B = 60" / "MAC_A $80, MAC_B $480" (+ "total cost $X" when withCost)
  function splitTag(f, x, withCost) {
    var p = f.p, T = p.T; x = clamp(Math.round(x), 0, T);
    return 'a_A = ' + num(x) + ', a_B = ' + num(T - x) + '\nMAC_A ' + money(p.al * x) + ', MAC_B ' + money(p.be * (T - x)) +
      (withCost ? '\ntotal cost ' + money(Math.round(M.cap.cost(p, x))) : '');
  }
  function divider(D, S, x, o) { D.plineP(S.x(x), S.y0, S.x(x), S.y1 + 10, Object.assign({ w: 3.5 }, o)); }
  // a label inside a data triangle, at its centroid, if it fits
  function inTri(D, S, s, pts, o) {
    var cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3, size = (o && o.size) || S.ss;
    var xs = pts.map(function (q) { return S.x(q[0]); }), ys = pts.map(function (q) { return S.y(q[1]); });
    var w = Math.max.apply(null, xs) - Math.min.apply(null, xs), h = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    if (w < 1.7 * Kit.tw(s, size) || h < 2.6 * size || cy > 0.96 * S.Y) return;
    D.label(s, [{ x: S.x(cx), y: S.y(cy) + size * 0.35, anchor: 'middle' }, { x: S.x(cx), y: S.y(cy) + size * 1.3, anchor: 'middle' }], Object.assign({ prio: 0, ring: 1 }, o || {}));
  }
  var f112 = {
    key: 'f112', num: '11.5', book: 'Textbook Fig 11.5, Example 11.5', topic: 'Cap-and-trade: equalizing marginal abatement cost', short: 'Cap and trade', model: M.cap,
    axes: function (f) { var n = f.S && f.S.narrow; return { xtitle: n ? 'A abates a_A, B the rest' : 'Tons plant A abates, a_A (plant B abates the rest)', ytitle: '$ per ton abated' }; },
    question: 'Which split of the cleanup is cheapest?',
    setup: function (f) {
      var p = f.p;
      return 'Two plants must cut <b>' + p.T + ' tons</b> of pollution between them. One more ton costs <b class="c-blue">Plant A MAC<sub>A</sub> = ' + coef(p.al, 'a<sub>A</sub>') +
        '</b> and <b class="c-orange">Plant B MAC<sub>B</sub> = ' + coef(p.be, 'a<sub>B</sub>') + '</b> dollars, where a is how many tons that plant already abates. Every ton A abates is one B does not have to.';
    },
    steps: [{ kind: 'drag', label: 'Your split', prompt: 'Drag the plum divider. Plant A abates everything to its left, Plant B the rest.',
      check: function (f) { return f.g.moved ? true : 'Drag the divider left or right first.'; } }],
    kbdHint: 'Keyboard: arrow keys move the divider one unit (Shift for five), Enter confirms.',
    // rule 2: the split under the pointer and each firm's next-unit cost (read off the two lines); the total
    // cost of the split IS what the question asks to minimize, so it shows only in Explore
    hover: { snap: { x: 1, y: 1 }, text: function (f, x) { return splitTag(f, x, f.exploring); } },
    initGuess: function (f) { return { x: f.p.T / 2, moved: false }; },
    handles: function (f, S) {
      var T = f.p.T;
      function mk(get, setv, col, step, active) {
        var x = S.x(get());
        return { px: [x, S.y0 - 52], c: col, grip: 'h', step: step, active: active, split: true,
          tag: function (f) { return splitTag(f, get(), f.exploring); },
          // full-height strip for the mouse; on touch the kit grabs it only within 44px of the knob, so a swipe scrolls
          hit: function (pt) { return pt.y > S.y1 - 10 && pt.y < S.y0 + 10 ? Math.abs(pt.x - x) : 1e9; },
          set: function (f, X) { setv(f, Math.round(clamp(X, 0, T))); },
          key: function (f, dx, dy) { setv(f, clamp(get() + (dx || dy), 0, T)); if (f.exploring) { f.ex.touched = true; f.resolve(); } } };
      }
      if (f.predicting) return [mk(function () { return f.g.x; }, function (f, v) { f.g.x = v; f.g.moved = true; }, PLUM, 0, f.cur === 0)];
      if (f.exploring) return [mk(function () { return f.ex.x; }, function (f, v) { f.ex.x = v; f.ex.share = v / f.p.T; }, C.ink, null, true)];
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, T = p.T, ls = S.ls, bz = busy(f, function (h) { return h.split; });
      var A = function (x) { return p.al * x; }, B = function (x) { return p.be * (T - x); };
      var xs = f.exploring ? f.ex.x : s.eA, cost = f.t('cost'), opt = f.t('opt'), price = f.t('price'), waste = f.t('waste');
      if (cost > 0) {
        D.area([[0, 0], [xs, 0], [xs, A(xs)]], { fill: C.blue, fo: 0.16, op: cost });
        D.area([[xs, 0], [T, 0], [xs, B(xs)]], { fill: C.orange, fo: 0.16, op: cost });
      }
      var live = f.exploring && f.ex.touched, wx = live ? f.ex.x : g.x;
      var showWaste = f.truth && waste > 0 && Math.abs(wx - s.eA) > 0.4 && (live || f.ghostOn());
      if (showWaste) D.area([[wx, A(wx)], [wx, B(wx)], [s.eA, s.lam]], { fill: C.red, fo: 0.38, stroke: C.red, sw: 2, op: waste });
      D.line(0, 0, T, A(T), { c: C.blue, w: 5, pr: b });
      D.line(T, 0, 0, B(0), { c: C.orange, w: 5, pr: b });
      if (f.predicting) { divider(D, S, g.x, { c: PLUM }); if (!bz) splitText(D, S, g.x, T, 1, ls); }
      else if (f.exploring) {
        if (f.ghostOn()) divider(D, S, g.x, { c: PLUM, w: 3, dash: '5 7', op: 0.6 });
        divider(D, S, f.ex.x, { c: C.ink }); if (!bz) splitText(D, S, f.ex.x, T, 1, ls);
        if (Math.abs(f.ex.x - s.eA) > 0.4) { if (A(f.ex.x) <= S.Y) D.dot(f.ex.x, A(f.ex.x), { c: C.blue, r: 7 }); if (B(f.ex.x) <= S.Y) D.dot(f.ex.x, B(f.ex.x), { c: C.orange, r: 7 }); }
      } else {
        if (f.ghostOn()) divider(D, S, g.x, { c: PLUM, w: 3, dash: '5 7', op: 0.6 * f.gOp() });
        if (opt > 0) { D.plineP(S.x(s.eA), S.y0, S.x(s.eA), lerp(S.y0, S.y(s.lam), opt), { c: C.ink, w: 3.5 }); splitText(D, S, s.eA, T, opt, ls); }
      }
      if (price > 0) {
        D.line(0, s.lam, T, s.lam, { c: C.gold, w: 3, dash: '9 7', pr: price });
        var py = S.y(s.lam), lab = (S.narrow ? 'permit ' : 'permit price ') + 'λ* = ' + money(s.lam);
        D.label(lab, [{ x: S.x0 + 10, y: py - 10, anchor: 'start' }, { x: S.x1 - 8, y: py - 10, anchor: 'end' }, { x: S.x0 + 10, y: py + 26, anchor: 'start' }, { x: S.x1 - 8, y: py + 26, anchor: 'end' }],
          { c: C.tGold, size: ls, op: price, prio: 0 });
      }
      if (opt > 0.6) D.dot(s.eA, s.lam, { c: C.ink, r: 9, pr: f.exploring ? 1 : seg(opt, 0.6, 1) });
      if (cost > 0.5) {
        inTri(D, S, money(0.5 * p.al * xs * xs), [[0, 0], [xs, 0], [xs, A(xs)]], { c: C.tBlue, op: cost });
        inTri(D, S, money(0.5 * p.be * (T - xs) * (T - xs)), [[xs, 0], [T, 0], [xs, B(xs)]], { c: C.tOrange, op: cost });
      }
      if (b > 0.85) {
        // candidates only on the visible part of each line
        var hiA = Math.min(T, 0.95 * S.Y / p.al) / T, loB = Math.max(0, T - 0.95 * S.Y / p.be) / T;
        D.curveLabel('MAC_A = ' + coef(p.al, 'a_A'), A, [0.85, 0.7, 0.55, 0.4, 0.25].map(function (t) { return t * hiA; }), { c: C.tBlue });
        D.curveLabel('MAC_B = ' + coef(p.be, 'a_B'), B, [0.15, 0.3, 0.45, 0.6, 0.75].map(function (t) { return loB + t * (1 - loB); }), { c: C.tOrange });
      }
      if (showWaste && waste > 0.6 && Math.abs(S.x(wx) - S.x(s.eA)) > 24) {
        var top = Math.max(A(wx), B(wx));
        D.label((live ? 'wasted ' : 'extra cost ') + money(Math.round(M.cap.cost(p, wx) - s.ct)), [{ x: S.x((wx + s.eA) / 2), y: S.y(top) - 14, anchor: 'middle' },
          { x: S.x(wx), y: S.y(top) - 14, anchor: wx < s.eA ? 'start' : 'end' }, { x: S.x(wx) + (wx < s.eA ? -12 : 12), y: S.y((A(wx) + B(wx)) / 2) + 6, anchor: wx < s.eA ? 'end' : 'start' }],
          { c: C.tRed, size: ls, op: waste, prio: 0 });
      }
    },
    reveal: function () { return [['ghost', 0, 450], ['opt', 300, 900], ['price', 1200, 700], ['cost', 1700, 700], ['waste', 2300, 700]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, cheap = s.cheap, dear = cheap === 'A' ? 'B' : 'A';
      return {
        rows: [
          ['Plant A abates', num(g.x), num(s.eA)],
          ['Plant B abates', num(p.T - g.x), num(s.eB)],
          ['Total cost', money(M.cap.cost(p, g.x)), money(s.ct)]
        ],
        why: 'The cheapest split is where the two MACs are equal: ' + coef(p.al, '') + (p.al === 1 ? '' : ' &times; ') + num(s.eA) + ' = ' + coef(p.be, '') + (p.be === 1 ? '' : ' &times; ') + num(s.eB) + ' = <b>' + money(s.lam) +
          '</b>, the permit price &lambda;*. If one plant’s next ton were cheaper, moving a ton to it would save money. So Plant ' + cheap + ', the cheaper cleaner, does most of the work and Plant ' + dear +
          ' little. Equal shares would cost ' + money(s.eq) + '; trading permits gets the same cleanup for <b>' + money(s.ct) + '</b>, ' + money(s.save) + ' (' + Math.round(100 * s.pct) + '%) less.'
      };
    },
    explore: {
      init: function (f) { f.ex.x = f.sol.eA; f.ex.share = f.sol.eA / f.p.T; },
      hint: 'Drag the divider: the red sliver is money wasted, and the dots show each plant’s MAC there. Change the total cleanup required.',
      controls: [{ kind: 'stepper', label: 'Total abatement', get: function (f) { return f.p.T; }, step: 5, min: 20, max: 150, fmt: function (v) { return num(v) + ' tons'; }, dur: 450,
        set: function (f, v) { f.p.T = v; f.dom = M.cap.domain(f.p); f.ex.x = Math.round(clamp(f.ex.share, 0, 1) * v); } }],
      readout: function (f) {
        var p = f.p, s = f.sol, x = f.ex.x, cst = M.cap.cost(p, x), extra = cst - s.ct;
        var head = 'A abates <b>' + num(x) + '</b>, B abates <b>' + num(p.T - x) + '</b>. ';
        if (extra < 0.5) return head + 'Both MACs are <b>' + money(s.lam) + '</b>, the permit price. Total cost <b>' + money(Math.round(cst)) + '</b>, <span class="good">the cheapest possible.</span>';
        return head + 'Next ton: A ' + money(p.al * x) + ', B ' + money(p.be * (p.T - x)) + '. Total cost <b>' + money(Math.round(cst)) + '</b>, <b class="bad">' + money(Math.round(extra)) + '</b> more than the cheapest split.';
      }
    }
  };

  /* =====================================================================
     11.3  Positive externality and the Pigouvian subsidy
     ===================================================================== */
  var NB = 40;
  function subNow(f) { return f.exploring ? f.ex.s : f.predicting ? 0 : f.p.m * f.t('sub'); }
  var f113 = {
    key: 'f113', num: '11.3', book: 'Textbook Fig 11.3', topic: 'Positive externality & the Pigouvian subsidy', short: 'Pigouvian subsidy', model: M.pos, axes: AXQ,
    question: 'Draw the social benefit curve. Where should output be?',
    setup: function (f) {
      var p = f.p;
      return 'Buyers value each flu shot along the <b class="c-blue">blue line, MB = ' + p.a + ' - Q</b>, and it costs the <b class="c-orange">orange line, PMC = ' + plus(p.c, 'Q') +
        '</b>. Each shot also protects other people, worth <b>' + money(p.m) + '</b> to them (the marginal external benefit, MEB), which buyers never count.';
    },
    steps: [
      { kind: 'draw', key: 'msb', bins: NB, label: 'The social benefit curve, SMB', prompt: 'Draw it with your finger or mouse, across the graph: what is each shot worth to everyone?',
        kstart: function (f, x) { return f.p.a - x; },
        check: function (f) { return f.coverage('msb') >= 0.45 ? true : 'Keep going: draw across more of the graph.'; } },
      { kind: 'drag', label: 'Where output should be, Q*', prompt: 'Drag the plum marker to the quantity society should choose.' }
    ],
    kbdHint: 'Keyboard: arrow keys raise or lower a straight line, Enter accepts it. Then arrow keys move the marker, Enter confirms.',
    // rule 2: MB at the pointer's quantity (rides on the pen while drawing: the student adds the MEB to it);
    // SMB itself is the curve they are asked to draw, so it shows only in Explore
    hover: { snap: 1, value: function (f, x) {
      var p = f.p;
      return f.exploring ? 'SMB ' + money(p.a + p.m - x) + ', PMC ' + money(p.c + x) : 'MB ' + money(p.a - x) + ', PMC ' + money(p.c + x);
    } },
    initGuess: function (f) { return { q: f.sol.QE }; },
    scoreInput: function (f) { return { draw: f.drawn('msb'), q: f.g.q }; },
    handles: function (f, S) {
      var p = f.p, xq = 0.2 * S.X;
      if (f.predicting && (f.cur >= 1 || f.done[1])) {
        var x = S.x(f.g.q);
        return [{ px: [x, S.y1 + 18], grip: 'h', step: 1, active: f.cur === 1, qs: true, tag: function (f) { return 'Q* = ' + num(f.g.q); },
          hit: function (pt) { return pt.y > S.y1 - 12 && pt.y < S.y0 + 10 ? Math.abs(pt.x - x) : 1e9; },   // touch: near the knob only (kit)
          set: function (f, X) { f.g.q = Math.round(clamp(X, 0, f.dom.X)); },
          key: function (f, dx, dy) { f.g.q = clamp(f.g.q + (dx || dy), 0, f.dom.X); } }];
      }
      if (f.exploring) {
        var top = Math.max(0, S.Y - (p.a - xq));
        return [{ x: xq, y: p.a - xq + f.ex.s, c: C.gold, grip: 'v', active: true, sub: true,
          tag: function (f) { var w = M.pos.withSub(f.p, f.ex.s); return 'subsidy ' + money(Math.round(f.ex.s)) + '\nQ = ' + num(w.Q) + ', DWL ' + money(w.dwl); },
          set: function (f, X, Y) { f.ex.s = Math.round(clamp(Y - (p.a - xq), 0, top)); },
          key: function (f, dx, dy) { f.ex.s = clamp(f.ex.s + (dy || dx), 0, top); f.ex.touched = true; f.resolve(); } }];
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, X = S.X, xq = 0.2 * X;
      var MB = function (q) { return p.a - q; }, MC = function (q) { return p.c + q; }, SMB = function (q) { return p.a + p.m - q; };
      var sb = subNow(f), w = M.pos.withSub(p, sb), msb = f.t('msb'), mk = f.t('mk'), op = f.t('op'), dw = f.t('dwl');
      if (f.truth && dw > 0 && Math.abs(w.Q - s.Qs) > 0.05)
        D.area([[w.Q, MC(w.Q)], [w.Q, SMB(w.Q)], [s.Qs, s.Ps]], { fill: C.red, fo: 0.3, stroke: C.red, sw: 2, op: dw });
      D.line(0, p.a, p.a, 0, { c: C.blue, w: 5, pr: b });
      D.line(0, p.c, X, p.c + X, { c: C.orange, w: 5, pr: b });
      var runs = D.drawing('msb');
      if (msb > 0) D.line(0, p.a + p.m, p.a + p.m, 0, { c: C.green, w: 5, pr: msb });
      if (f.truth && sb > 0.2) {
        D.line(0, p.a + sb, p.a + sb, 0, { c: C.gold, w: 3.5, dash: '11 9' });
        D.arrow(xq, MB(xq), xq, MB(xq) + sb, { c: C.gold, w: 4 });
        if (sb > 0.5 && !busy(f, function (h) { return h.sub; })) {
          var ax = S.x(xq), at = S.y(MB(xq) + sb), af = S.y(MB(xq));
          D.label('subsidy ' + money(Math.round(sb)), [{ x: ax + 16, y: (at + af) / 2 + 7, anchor: 'start' }, { x: ax - 16, y: (at + af) / 2 + 7, anchor: 'end' }, { x: ax + 18, y: at - 10, anchor: 'start' },
            { x: ax, y: at - 24, anchor: 'middle' }], { c: C.tGold, size: S.ls, prio: 0, ring: 90 });
        }
      }
      if (f.truth) {
        if (mk > 0) D.xval(s.QE, 'Q_E = ' + num(s.QE), { c: C.soft, op: mk, anchor: 'end', dx: -8 });
        if (op > 0) {
          D.line(s.Qs, s.Ps, s.Qs, 0, { c: C.green, w: 2.5, dash: '6 6', pr: op, noclip: true, layer: 'over' });
          D.xval(s.Qs, 'Q* = ' + num(s.Qs), { c: C.tGreen, op: op, anchor: 'start', dx: 8 });
          D.dot(s.Qs, s.Ps, { c: C.green, r: 10, pr: op });
        }
        if (mk > 0 && Math.abs(w.Q - s.Qs) > 0.3) {
          if (Math.abs(w.Q - s.QE) > 0.3) D.line(w.Q, w.P, w.Q, 0, { c: C.soft, w: 2.5, dash: '6 6', layer: 'over' });
          D.dot(w.Q, w.P, { c: C.ink, r: 10, pr: mk });
        }
        var dwOp = f.exploring ? 1 : dw * (1 - f.t('sub'));
        if (dwOp > 0.05 && w.dwl > 0.5) sideLabel(D, S, 'DWL ' + money(f.exploring ? w.dwl : s.dwl), w.Q, MC(w.Q), SMB(w.Q), s.Qs, { c: C.tRed, op: dwOp });
      }
      // the student's Q* marker
      if (f.predicting && (f.cur >= 1 || f.done[1])) {
        D.plineP(S.x(g.q), S.y0, S.x(g.q), S.y1 + 18, { c: PLUM, w: 3, dash: '7 6' });
        if (!busy(f, function (h) { return h.qs; })) D.xval(g.q, 'your Q* ' + num(g.q), { c: PLUM, anchor: 'start', dx: 8 });
      } else if (f.ghostOn()) {
        D.plineP(S.x(g.q), S.y0, S.x(g.q), S.y1 + 18, { c: PLUM, w: 2.5, dash: '3 7', op: 0.6 * f.gOp(), reg: false });
        if (f.gOp() > 0.5) D.label('your Q*', [{ x: S.x(g.q) + 8, y: S.y1 + 24, anchor: 'start' }, { x: S.x(g.q) - 8, y: S.y1 + 24, anchor: 'end' }], { c: PLUM, size: S.ss, op: 0.85 });
      }
      if (b > 0.85) {
        D.curveLabel('MB', MB, [0.88, 0.8, 0.72, 0.62], { c: C.tBlue, pref: 'below' });
        D.curveLabel('PMC', MC, [0.72, 0.82, 0.62, 0.5, 0.4, 0.3], { c: C.tOrange, pref: 'below' });
      }
      if (msb > 0.85) D.curveLabel(S.narrow ? 'SMB' : 'SMB = MB + MEB', SMB, [0.8, 0.72, 0.88, 0.62, 0.2, 0.3], { c: C.tGreen });
      if (f.predicting && runs.length && !f.drag) {
        var lr = runs[runs.length - 1], lp = lr[lr.length - 1];
        D.label('your SMB', D.aroundP(lp[0], lp[1], 16), { c: PLUM, size: S.ls });
      }
    },
    reveal: function () { return [['ghost', 0, 450], ['msb', 250, 1000], ['mk', 1100, 450], ['op', 1500, 450], ['dwl', 1950, 600], ['sub', 3200, 1400]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, sc = f.result;
      var gap = sc && sc.meanErr != null ? (sc.meanErr < 1 ? 'on it' : money(Math.round(sc.meanErr)) + ' off') : '-';
      return {
        rows: [
          ['Your SMB curve', gap, money(p.m) + ' above MB'],
          ['Best quantity, Q*', num(g.q), num(s.Qs)],
          ['Subsidy that fixes it', '', money(s.sub)]
        ],
        why: 'Social benefit is private benefit plus the ' + money(p.m) + ' others get, so SMB = MB + MEB sits ' + money(p.m) + ' above MB everywhere. The market stops at <b>Q<sub>E</sub> = ' + num(s.QE) +
          '</b>, where MB meets PMC, but society wants <b>Q* = ' + num(s.Qs) + '</b>, where SMB meets PMC. The shots in between are worth more than they cost: a deadweight loss of <b>' + money(s.dwl) +
          '</b>. A subsidy of <b>' + money(s.sub) + '</b> a shot, exactly the MEB, lifts MB onto SMB and closes the gap.'
      };
    },
    explore: {
      init: function (f) { f.ex.s = f.p.m; },
      hint: 'Drag the gold handle to try any subsidy, or change how much each shot helps others (MEB). If the subsidy matches, it follows along.',
      controls: [{ kind: 'stepper', label: 'Benefit to others, MEB', get: function (f) { return f.p.m; }, step: 2, min: 0, max: M.pos.mMax, fmt: money, dur: 400,
        set: function (f, v) { if (Math.abs(f.ex.s - f.p.m) < 1e-6) f.ex.s = v; f.p.m = v; } }],
      readout: function (f) {
        var p = f.p, s = f.sol, sb = Math.round(f.ex.s), w = M.pos.withSub(p, f.ex.s);
        if (Math.abs(f.ex.s - p.m) < 0.5) return 'Subsidy <b>' + money(sb) + '</b> = MEB: output is <b>' + num(w.Q) + '</b>, which is Q*. <span class="good">No deadweight loss.</span>' +
          (p.m === 0 ? ' With no spillover, the market was already efficient.' : '');
        return 'Subsidy <b>' + money(sb) + '</b>: output is <b>' + num(w.Q) + '</b>, Q* is ' + num(s.Qs) + '. Deadweight loss <b class="bad">' + money(w.dwl) + '</b>. ' +
          (f.ex.s < p.m ? 'Still too little.' : 'Now too much.');
      }
    }
  };

  /* =====================================================================
     11.4  Public goods: vertical summation (chapter Example 11.1, Fig 11.1)
     ===================================================================== */
  var MV = M.vsum, CMC = C.soft, CSUM = C.green;
  function h100(v) { return num(v, 2) + ' ($' + num(100 * v, 0) + ')'; }
  // the MC line handles: a marker that slides along MC = c (x only)
  function mcHandle(S, f, get, setv, o) {
    var c = f.p.c, x = get();
    return { x: x, y: c, c: o.c || PLUM, grip: 'h', step: o.step, active: o.active, id: o.id, snap: { x: 0.5, y: 0 }, kstep: { x: 0.5, y: 0 },
      hit: function (pt) { return Math.abs(pt.y - S.y(c)) < 30 ? Math.abs(pt.x - S.x(x)) : 1e9; },
      set: function (f, X) { setv(f, clamp(Math.round(X * 2) / 2, 0, f.dom.X)); },
      key: function (f, dx, dy) { setv(f, clamp(get() + 0.5 * (dx || dy), 0, f.dom.X)); },
      tag: o.tag };
  }
  var f114 = {
    key: 'f114', num: '11.1', book: 'Textbook Fig 11.1, Example 11.1', topic: 'Public goods: vertical summation', short: 'Vertical summation', model: MV,
    axes: { xtitle: 'Minutes of fireworks, Q', ytitle: '$100s per minute', xname: 'Q' },
    coords: function (f, x, y, o) { return o.only === 'x' ? 'Q = ' + num(x, 1) : o.only === 'y' ? num(y, 1) : 'Q = ' + num(x, 1) + ', ' + num(y, 1); },
    question: 'How many minutes should the two businesses buy, and how many will they buy on their own?',
    setup: function (f) {
      var p = f.p;
      return 'Two businesses on Main Street, A (a restaurant) and B (a bookstore), both enjoy <b>every</b> minute of a fireworks show. Money is in hundreds of dollars per minute: ' +
        '<b class="c-blue">MB<sub>A</sub> = ' + p.a + ' - Q</b>, <b class="c-orange">MB<sub>B</sub> = ' + p.b + ' - Q</b>, and each minute costs <b>MC = ' + p.c + '</b> ($' + num(100 * p.c, 0) + ').';
    },
    steps: [
      { kind: 'drag', label: function (f) { return 'One more minute, at Q = ' + f.p.q0 + ', is worth'; },
        prompt: function (f) { return 'Every minute is enjoyed by both. Drag the plum marker on the dashed line at Q = ' + f.p.q0 + ' to what that minute is worth to the two businesses together.'; },
        check: function (f) { return f.g.m0 ? true : 'Drag the plum marker up or down first.'; } },
      { kind: 'drag', label: 'The efficient quantity, Q*', prompt: 'Slide the plum marker along the MC line to the number of minutes worth buying.',
        check: function (f) { return f.g.ms ? true : 'Slide the marker along the MC line first.'; } },
      { kind: 'drag', label: 'What A buys on its own', prompt: 'Now the second marker: how many minutes does A buy if it pays alone? (B, seeing that, adds nothing if its own MB is below MC.)',
        check: function (f) { return f.g.ma ? true : 'Slide the second marker along the MC line first.'; } }
    ],
    kbdHint: 'Keyboard: arrow keys move the highlighted marker (up and down on the dashed line, left and right on the MC line), Enter confirms.',
    // rule 2: each business's MB at the pointer (read off the two lines); their sum is what step 1 asks, so only in Explore
    hover: { snap: { x: 0.5, y: 0.5 }, text: function (f, x) {
      var p = f.p, a = MV.mbA(p, x), b = MV.mbB(p, x);
      return 'Q = ' + num(x, 1) + ': MB_A ' + num(a, 1) + ', MB_B ' + num(b, 1) + (f.exploring ? '\nsum ' + num(a + b, 1) + ', MC ' + p.c : '');
    } },
    initGuess: function (f) { var D = f.dom; return { y0: Math.round(0.3 * D.Y), m0: false, qs: Math.round(0.85 * D.X), ms: false, qa: Math.round(0.85 * D.X), ma: false }; },
    handles: function (f, S) {
      var p = f.p, g = f.g, hs = [];
      if (f.predicting) {
        hs.push({ x: p.q0, y: g.y0, c: PLUM, grip: 'v', step: 0, active: f.cur === 0, id: 'y0', snap: { x: 0, y: 0.5 }, kstep: { x: 0, y: 0.5 },
          hit: function (pt) { return Math.abs(pt.x - S.x(p.q0)) < 30 ? Math.abs(pt.y - S.y(g.y0)) : 1e9; },
          set: function (f, X, Y) { f.g.y0 = Math.round(Y * 2) / 2; f.g.m0 = true; },
          key: function (f, dx, dy) { f.g.y0 = clamp(f.g.y0 + 0.5 * (dy || dx), 0, f.dom.Y); f.g.m0 = true; },
          tag: function (f) { return 'at Q = ' + f.p.q0 + ': worth ' + num(f.g.y0, 1); } });
        if (f.cur >= 1 || f.done[1]) hs.push(mcHandle(S, f, function () { return g.qs; }, function (f, v) { f.g.qs = v; f.g.ms = true; }, { step: 1, active: f.cur === 1, id: 'qs', tag: function (f) { return 'Q* = ' + num(f.g.qs, 1); } }));
        if (f.cur >= 2 || f.done[2]) hs.push(mcHandle(S, f, function () { return g.qa; }, function (f, v) { f.g.qa = v; f.g.ma = true; }, { step: 2, active: f.cur === 2, id: 'qa', tag: function (f) { return 'A alone: Q = ' + num(f.g.qa, 1); } }));
        return hs;
      }
      if (f.exploring) {
        var q = f.ex.q;
        return [{ x: q, y: MV.sum(p, q), c: C.ink, active: !f.ex.touched, id: 'ex', snap: { x: 0.5, y: 0 }, kstep: { x: 0.5, y: 0 },
          set: function (f, X) { f.ex.q = clamp(Math.round(X * 2) / 2, 0, f.dom.X); },
          key: function (f, dx, dy) { f.ex.q = clamp(f.ex.q + 0.5 * (dx || dy), 0, f.dom.X); f.ex.touched = true; },
          tag: function (f) { var q = f.ex.q; return 'Q = ' + num(q, 1) + ': ' + num(MV.mbA(f.p, q), 1) + ' + ' + num(MV.mbB(f.p, q), 1) + ' = ' + num(MV.sum(f.p, q), 1); } }];
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), X = S.X;
      var A = function (q) { return MV.mbA(p, q); }, B = function (q) { return MV.mbB(p, q); }, SUM = function (q) { return MV.sum(p, q); };
      var tSum = f.t('sum'), tOpt = f.t('opt'), tA = f.t('alone'), tD = f.t('dwl');
      // deadweight loss: between the sum and MC, from A's own stop to Q*
      if (f.truth && tD > 0) D.area([[s.QA, p.c], [s.QA, s.sumAtA], [s.Qs, p.c]], { fill: C.red, fo: 0.3, stroke: C.red, sw: 2, op: tD });
      D.line(0, p.a, p.a, 0, { c: C.blue, w: 5, pr: b });
      D.line(0, p.b, p.b, 0, { c: C.orange, w: 5, pr: b });
      D.line(0, p.c, X, p.c, { c: CMC, w: 4, pr: b });
      if (b > 0.85) {
        D.curveLabel(S.narrow ? 'MB_A' : 'MB_A = ' + p.a + ' - Q', A, [0.78, 0.86, 0.7, 0.92], { c: C.tBlue });
        D.curveLabel(S.narrow ? 'MB_B' : 'MB_B = ' + p.b + ' - Q', B, [0.12, 0.2, 0.06, 0.3].map(function (t) { return t * p.b / X; }), { c: C.tOrange, pref: 'below' });
        D.label('MC = ' + p.c, [{ x: S.x1 - 6, y: S.y(p.c) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.c) + 26, anchor: 'end' }], { c: C.soft, size: S.ls, prio: 0 });
      }
      // the vertical sum: kinked where MB_B reaches zero (Q = b), then it is MB_A alone
      if (f.truth && tSum > 0) {
        D.path([[0, p.a + p.b], [p.b, p.a - p.b], [p.a, 0]], { c: CSUM, w: 5, pr: tSum });
        // the stack at q0: B's MB set on top of A's
        var q0 = p.q0;
        D.line(q0, 0, q0, s.a0, { c: C.blue, w: 7, op: 0.55 * tSum, layer: 'over', reg: false });
        D.line(q0, s.a0, q0, s.s0, { c: C.orange, w: 7, op: 0.8 * tSum, layer: 'over', reg: false });
        if (tSum > 0.9) {
          D.dot(q0, s.s0, { c: CSUM, r: 8 });
          D.label(S.narrow ? num(s.a0) + ' + ' + num(s.b0) + ' = ' + num(s.s0) : 'at Q = ' + q0 + ': ' + num(s.a0) + ' + ' + num(s.b0) + ' = ' + num(s.s0), D.around(q0, s.s0, 16), { c: C.tGreen, size: S.ls, prio: 0 });
          D.curveLabel(S.narrow ? 'ΣMB' : 'ΣMB = ' + (p.a + p.b) + ' - 2Q', function (q) { return q <= p.b ? SUM(q) : NaN; }, [0.55, 0.45, 0.65, 0.35].map(function (t) { return t * p.b / X; }), { c: C.tGreen });
        }
      }
      if (f.truth && tOpt > 0) {
        D.drop(s.Qs, p.c, { op: tOpt, y: false });
        D.dot(s.Qs, p.c, { c: CSUM, r: 10, pr: tOpt });
        // above the MC line, right of the dot: the falling MB lines crowd the axis there
        D.label('Q* = ' + num(s.Qs, 1), [{ x: S.x(s.Qs) + 12, y: S.y(p.c) - 12, anchor: 'start' }, { x: S.x(s.Qs) + 12, y: S.y(p.c) + 26, anchor: 'start' }], { c: C.tGreen, op: tOpt, size: S.ls, prio: 0 });
      }
      if (f.truth && tA > 0) {
        D.drop(s.QA, p.c, { op: tA, y: false });
        D.dot(s.QA, p.c, { c: C.blue, r: 10, pr: tA });
        D.xval(s.QA, (S.narrow ? 'A: ' : 'A alone: ') + num(s.QA, 1), { c: C.tBlue, op: tA, anchor: 'start', dx: 8 });
        D.dot(s.QA, s.bAtA, { c: C.orange, r: 8, pr: tA });
        // below-left of B's dot sits under MB_B, clear of both lines
        D.label('MB_B = ' + num(s.bAtA, 1) + ' < ' + p.c, [{ x: S.x(s.QA) - 8, y: S.y(s.bAtA) + 24, anchor: 'end' }, { x: S.x(s.QA) + 12, y: S.y(s.bAtA) - 12, anchor: 'start' }].concat(D.around(s.QA, s.bAtA, 16)), { c: C.tOrange, size: S.ss, op: tA });
      }
      if (f.truth && tD > 0.6 && !f.exploring) inTriLabel(D, S, 'DWL ' + num(s.dwl, 2), [[s.QA, p.c], [s.QA, s.sumAtA], [s.Qs, p.c]], tD);
      // the student's marks
      if (f.predicting) {
        D.line(p.q0, 0, p.q0, f.dom.Y, { c: PLUM, w: 2, dash: '5 6', op: 0.55, layer: 'under', reg: false });
        if (!busy(f, function (h) { return h.id === 'y0'; }) && g.m0 && f.cur !== 0) D.near(p.q0, g.y0, 'worth ' + num(g.y0, 1), { c: PLUM, size: S.ss, d: 20, ring: 60 });
        if (f.cur >= 1 || f.done[1]) { D.line(g.qs, 0, g.qs, p.c, { c: PLUM, w: 2.5, dash: '6 6', layer: 'under' }); if (!busy(f, function (h) { return h.id === 'qs'; })) D.xval(g.qs, 'your Q*', { c: PLUM, anchor: 'start', dx: 8 }); }
        if (f.cur >= 2 || f.done[2]) { D.line(g.qa, 0, g.qa, p.c, { c: PLUM, w: 2.5, dash: '6 6', layer: 'under' }); if (!busy(f, function (h) { return h.id === 'qa'; })) D.xval(g.qa, 'A alone?', { c: PLUM, anchor: 'end', dx: -8 }); }
      } else if (f.ghostOn()) {
        D.ghost(p.q0, g.y0, { op: f.gOp() });
        D.ghost(g.qs, p.c, { op: f.gOp() }); D.ghost(g.qa, p.c, { op: f.gOp() });
      }
      if (f.exploring) {
        var q = f.ex.q;
        D.line(q, 0, q, A(q), { c: C.blue, w: 7, op: 0.5, layer: 'over', reg: false });
        D.line(q, A(q), q, SUM(q), { c: C.orange, w: 7, op: 0.75, layer: 'over', reg: false });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['sum', 300, 1300], ['opt', 1700, 600], ['alone', 2300, 700], ['dwl', 3000, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      return {
        rows: [
          ['Worth of a minute at Q = ' + p.q0, num(g.y0, 1), num(s.s0, 1)],
          ['Efficient quantity Q*', num(g.qs, 1), num(s.Qs, 1)],
          ['A buys on its own', num(g.qa, 1), num(s.QA, 1)]
        ],
        why: 'Every minute is enjoyed by both, so its value is the <b>sum</b> of the two MBs: add the curves vertically. At Q = ' + p.q0 + ', ' + num(s.a0) + ' + ' + num(s.b0) + ' = ' + num(s.s0) +
          '. The Samuelson condition &Sigma;MB = MC, ' + (p.a + p.b) + ' - 2Q = ' + p.c + ', gives <b>Q* = ' + num(s.Qs, 1) + '</b> minutes. On its own A buys until its own MB = MC: ' + p.a + ' - Q = ' + p.c +
          ', so <b>' + num(s.QA, 1) + '</b> minutes; then B&rsquo;s benefit from one more minute is only ' + num(s.bAtA, 1) + ' &lt; ' + p.c + ', so B adds nothing and free-rides. The minutes from ' + num(s.QA, 1) + ' to ' + num(s.Qs, 1) +
          ' are worth more than they cost: a deadweight loss of <b>' + h100(s.dwl) + '</b>.'
      };
    },
    explore: {
      init: function (f) { f.ex.q = f.p.q0; },
      hint: 'Drag the black point along the summed curve: the blue and orange bars are the two MBs stacked. Change the cost of a minute.',
      controls: [{ kind: 'stepper', label: 'Cost of a minute, MC', get: function (f) { return f.p.c; }, step: 1, dur: 350, fmt: function (v) { return num(v, 1) + ' ($' + num(100 * v, 0) + ')'; },
        min: function (f) { return Math.max(1, f.p.a - f.p.b + 1); }, max: function (f) { return f.p.a - 1; },
        set: function (f, v) { f.p.c = v; } }],
      readout: function (f) {
        var p = f.p, s = f.sol, q = f.ex.q, a = MV.mbA(p, q), b = MV.mbB(p, q);
        var at = 'At Q = <b>' + num(q, 1) + '</b>: MB<sub>A</sub> ' + num(a, 1) + ' + MB<sub>B</sub> ' + num(b, 1) + ' = <b>' + num(a + b, 1) + '</b> against MC ' + p.c + '. ';
        var tail = a + b > p.c + 1e-9 ? 'One more minute is worth more than it costs.' : a + b < p.c - 1e-9 ? 'One more minute costs more than it is worth.' : 'The Samuelson condition holds: this is Q*.';
        return at + tail + '<br>Q* = <b>' + num(s.Qs, 1) + '</b>; A alone buys <b>' + num(s.QA, 1) + '</b> and B adds nothing; deadweight loss <b>' + h100(s.dwl) + '</b>.';
      }
    }
  };
  function inTriLabel(D, S, s, pts, op) {
    var cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    D.label(s, [{ x: S.x(pts[0][0]) - 12, y: S.y((pts[0][1] + pts[1][1]) / 2) + 6, anchor: 'end' }, { x: S.x(cx) + 30, y: S.y(cy) - 30, anchor: 'start' }], { c: C.tRed, size: S.ss, op: op, prio: 0, ring: 80 });
  }

  /* =====================================================================
     11.5  The Coase theorem
     ===================================================================== */
  // 'Q = 30' / 'gain $30, MEC $20' at output x (0.5 grid): the mill's gain MB - PMC and the fishery's damage
  function sTag(f, x, one) { x = Math.round(x * 2) / 2; return 'Q = ' + num(x) + (one ? ': ' : '\n') + 'gain ' + money(M.coase.mb(f.p, x)) + ', MEC ' + money(M.coase.md(f.p, x)); }
  function mecTxt(p) { return p.d ? (p.m ? p.m + ' + ' : '') + coef(p.d, 'Q') : money(p.m) + ' a ton'; }
  function rails(S) { return { l1: S.y0 + 84, r1: S.y0 + 106, l2: S.y0 + 142, r2: S.y0 + 164 }; }
  var f115 = {
    key: 'f115', num: '11.4', book: 'Textbook Example 11.3', topic: 'The Coase theorem: bargaining to efficiency', short: 'Coase theorem', model: M.coase,
    axes: { xtitle: 'Steel, Q (tons a day)', ytitle: '$ per ton', xname: 'Q' }, extraBottom: 128,
    question: 'How much steel is made once the mill and the fishery bargain?',
    setup: function (f) {
      var p = f.p;
      return 'A steel mill gains from each extra ton along the <b class="c-blue">blue line, MB - PMC = ' + p.a + ' - ' + coef(p.b, 'Q') + '</b> (the gap between demand and its private cost). Its waste harms a fishery downstream: <b class="c-red">MEC = ' +
        mecTxt(p) + '</b>. The right is clearly defined, bargaining costs nothing, and both sides know the costs and benefits.';
    },
    steps: [
      { kind: 'drag', label: 'If the mill holds the right to dump', prompt: function (f) { return 'On its own it makes ' + num(f.sol.Smax) + ' tons. Drag the top marker to where bargaining ends.'; },
        check: function (f) { return f.g.mf ? true : 'Slide the top marker along its line first.'; } },
      { kind: 'drag', label: 'If the fishery holds the right to clean water', prompt: 'The mill must buy permission for each ton, so it starts at Q = 0. Drag the bottom marker to where bargaining ends.',
        check: function (f) { return f.g.mn ? true : 'Slide the bottom marker along its line first.'; } }
    ],
    kbdHint: 'Keyboard: arrow keys slide the highlighted marker by 0.5 (Shift for 2.5), Space switches markers, Enter confirms.',
    // rule 2: the mill's gain and the fishery's damage at the pointer's output (read off the two lines)
    hover: { snap: { x: 0.5, y: 1 }, text: function (f, x) { return sTag(f, x); } },
    initGuess: function (f) { return { f: f.sol.Smax, n: 0, mf: false, mn: false }; },
    handles: function (f, S) {
      var R = rails(S), Smax = f.sol.Smax;
      function rail(get, setv, y, step, active, col) {
        var x = S.x(get());
        return { px: [x, y], grip: 'h', step: step, active: active, c: col, rail: y, tag: function (f) { return sTag(f, get(), true); },
          hit: function (pt) { return Math.abs(pt.y - y) < 24 ? Math.abs(pt.x - x) : 1e9; },
          set: function (f, X) { setv(f, Math.round(clamp(X, 0, Smax) * 2) / 2); },
          key: function (f, dx, dy) { setv(f, clamp(get() + 0.5 * (dx || dy), 0, Smax)); if (f.exploring) { f.ex.touched = true; f.resolve(); } } };
      }
      if (f.predicting) return activeFirst([
        rail(function () { return f.g.f; }, function (f, v) { f.g.f = v; f.g.mf = true; }, R.r1, 0, f.cur === 0),
        rail(function () { return f.g.n; }, function (f, v) { f.g.n = v; f.g.mn = true; }, R.r2, 1, f.cur === 1)
      ]);
      if (f.exploring) return [rail(function () { return f.ex.S; }, function (f, v) { f.ex.S = v; }, f.ex.who === 'f' ? R.r1 : R.r2, null, true, C.ink)];
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, R = rails(S), Smax = s.Smax, ss = S.ss;
      var MB = function (x) { return M.coase.mb(p, x); }, MD = function (x) { return M.coase.md(p, x); };
      function wedge(from, to, op) {
        if (Math.abs(from - to) < 0.05) return;
        var lo = Math.min(from, to), hi = Math.max(from, to);
        D.area([[lo, MB(lo)], [hi, MB(hi)], [hi, MD(hi)], [lo, MD(lo)]], { fill: C.green, fo: 0.24, op: op });
      }
      var sl = f.t('slide'), cr = f.t('cross');
      var posF = lerp(Smax, s.Ss, sl), posN = lerp(0, s.Ss, sl);
      if (f.revealing && sl > 0) { wedge(posF, Smax); wedge(0, posN); }
      if (f.exploring) wedge(f.ex.S, s.Ss);
      D.line(0, p.a, Smax, 0, { c: C.blue, w: 5, pr: b });
      D.line(0, MD(0), Smax, MD(Smax), { c: C.red, w: 5, pr: b });
      // the two rails under the axis
      var dimF = f.exploring && f.ex.who !== 'f', dimN = f.exploring && f.ex.who !== 'n';
      D.text(S.x0, R.l1, 'If the mill holds the right', { size: ss, c: dimF ? C.mute : C.soft, weight: 700, halo: false, reg: true });
      D.text(S.x0, R.l2, 'If the fishery holds the right', { size: ss, c: dimN ? C.mute : C.soft, weight: 700, halo: false, reg: true });
      [R.r1, R.r2].forEach(function (y) { D.plineP(S.x0, y, S.x1, y, { c: C.line, w: 7, reg: false }); });
      D.add('over', Kit.K.ring(S.x(Smax), R.r1, { r: 6 }) + Kit.K.ring(S.x(0), R.r2, { r: 6 }));
      if (f.predicting) {
        D.plineP(S.x(g.f), S.y1, S.x(g.f), S.y0, { c: PLUM, w: 2.5, dash: '6 7', op: 0.7, layer: 'under' });
        D.plineP(S.x(g.n), S.y1, S.x(g.n), S.y0, { c: PLUM, w: 2.5, dash: '6 7', op: 0.7, layer: 'under' });
        if (!busy(f, function (h) { return h.rail === R.r1; })) railVal(g.f, R.r1, PLUM);
        if (!busy(f, function (h) { return h.rail === R.r2; })) railVal(g.n, R.r2, PLUM);
      }
      function railVal(v, y, c, op) {
        var x = S.x(v), w = Kit.tw('Q = ' + num(v), ss), right = x + 24 + w < S.x1 + 20;
        D.text(right ? x + 24 : x - 24, y + 6, 'Q = ' + num(v), { size: ss, c: c, anchor: right ? 'start' : 'end', op: op });
      }
      if (f.truth) {
        if (f.ghostOn()) { D.add('over', Kit.K.ghostDot(S.x(g.f), R.r1, { op: f.gOp() }) + Kit.K.ghostDot(S.x(g.n), R.r2, { op: f.gOp() })); }
        if (f.revealing) {
          D.plineP(S.x(Smax), R.r1, S.x(posF), R.r1, { c: C.ink, w: 4, op: 0.5, reg: false });
          D.plineP(S.x(0), R.r2, S.x(posN), R.r2, { c: C.ink, w: 4, op: 0.5, reg: false });
          D.add('over', Kit.K.dot(S.x(posF), R.r1, { c: C.ink, r: 10 }) + Kit.K.dot(S.x(posN), R.r2, { c: C.ink, r: 10 }));
          if (sl > 0.98) { railVal(s.Ss, R.r1, C.ink); railVal(s.Ss, R.r2, C.ink); }
        }
        if (cr > 0) {
          D.plineP(S.x(s.Ss), S.y(s.price), S.x(s.Ss), lerp(S.y(s.price), R.r2, cr), { c: C.purple, w: 2.5, dash: '6 6', layer: 'under' });
          D.xval(s.Ss, 'Q* = ' + num(s.Ss), { anchor: s.Ss > S.X * 0.5 ? 'end' : 'start', dx: s.Ss > S.X * 0.5 ? -8 : 8, c: C.tPurple, op: cr });
          D.near(s.Ss, s.price, 'gain = MEC = ' + money(s.price), { c: C.tPurple, op: cr, size: S.ls, d: 18, ring: 90 });
          D.dot(s.Ss, s.price, { c: C.purple, r: 10, pr: cr });
        }
        if (f.exploring) {
          var xS = S.x(f.ex.S);
          D.plineP(xS, S.y1, xS, S.y0, { c: C.ink, w: 2.5, dash: '6 7', op: 0.6, layer: 'under' });
          D.dot(f.ex.S, MB(f.ex.S), { c: C.blue, r: 8 }); D.dot(f.ex.S, MD(f.ex.S), { c: C.red, r: 8 });
          if (!busy(f, function () { return true; })) railVal(f.ex.S, f.ex.who === 'f' ? R.r1 : R.r2, C.ink);
        }
      }
      if (b > 0.85) {
        D.curveLabel(S.narrow ? 'mill’s gain' : 'mill’s gain, MB - PMC', MB, [0.08, 0.15, 0.25, 0.85, 0.75], { c: C.tBlue });
        D.curveLabel(S.narrow ? 'MEC' : 'fishery’s damage, MEC', MD, [0.92, 0.85, 0.75, 0.65], { c: C.tRed, pref: 'below' });
      }
    },
    reveal: function () { return [['ghost', 0, 450], ['slide', 350, 1900], ['cross', 2200, 550]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var split = !f.skipped && Math.abs(g.f - g.n) > 0.15 * s.Smax ? 'Your two markers ended in different places, the most common hunch. ' : '';
      return {
        rows: [
          ['Mill holds the right', num(g.f), num(s.Ss)],
          ['Fishery holds the right', num(g.n), num(s.Ss)]
        ],
        why: split + 'Either way they bargain to <b>Q* = ' + num(s.Ss) + '</b> tons, where the mill’s gain from one more ton equals the fishery’s damage, ' + money(s.price) +
          ', the same Q* a Pigouvian tax gives. Whenever the two differ, one side can pay the other and both come out ahead. The right only decides who pays whom: if the mill holds it, the fishery pays the mill between ' + money(s.fLoss) + ' (the mill’s lost gain) and ' + money(s.nSave) +
          ' (the damage it avoids) a day to cut back; if the fishery holds it, the mill pays at least ' + money(s.nHarm) + ' a day (the damage from ' + num(s.Ss) + ' tons), and at most its whole gain from them, ' + money(s.fGain) + '.'
      };
    },
    explore: {
      init: function (f) { f.ex.who = 'f'; f.ex.S = f.sol.Ss; },
      hint: 'Pick who holds the right, then drag the black marker along its line, one deal at a time. The green wedge is what a deal can still gain.',
      controls: [{ kind: 'seg', label: 'Who holds the right', options: [['f', 'The mill'], ['n', 'The fishery']], get: function (f) { return f.ex.who; },
        set: function (f, v) { f.ex.who = v; f.tween(f.ex.S, v === 'f' ? f.sol.Smax : 0, 500, function (x) { f.ex.S = x; }); } }],
      readout: function (f) {
        var p = f.p, s = f.sol, S0 = Math.round(f.ex.S * 2) / 2, mb = M.coase.mb(p, S0), md = M.coase.md(p, S0);
        if (Math.abs(S0 - s.Ss) < 0.26) return 'At Q* = <b>' + num(s.Ss) + '</b> tons, the mill’s gain = MEC = <b>' + money(s.price) + '</b>. <span class="good">No deal is left that helps both.</span>';
        if (S0 > s.Ss) return 'At Q = <b>' + num(S0) + '</b>, one more ton costs the fishery <b class="bad">' + money(md) + '</b> but is worth only <b>' + money(mb) + '</b> to the mill. ' +
          (f.ex.who === 'f' ? 'The fishery can pay the mill to cut back, and both gain.' : 'The mill would not pay that much for this ton, so output falls.');
        return 'At Q = <b>' + num(S0) + '</b>, one more ton is worth <b>' + money(mb) + '</b> to the mill and costs the fishery only <b>' + money(md) + '</b>. ' +
          (f.ex.who === 'n' ? 'The mill can pay the fishery for permission to make more, and both gain.' : 'The fishery would not pay that much to stop it, so output rises.');
      }
    }
  };

  window.W11FIGS = [f114, f111, f113, f115, f112];
})();
