/* Week 10 figures as predict-then-see specs on the shared kit (../kit/kit.js, README there).
 * Economics lives in models.js; verify.js checks every randomized draw.
 * Colors follow the fig101 film: Firm A blue, Firm B orange-red, Stackelberg green, Cournot ink.
 * Hotelling: Vendor A blue, Vendor B orange. Profit green, consumer surplus blue, deadweight loss red.
 * Plum always means "you".
 * Switchover rules (lab/predict/SWITCHOVER.md): every handle shows a live tag while it moves, the plots
 * have hover readouts (profits on 10.1, industry profit on the demand curve in 10.4; the answer-giving
 * ones only in Explore), and 10.1 has a pullable iso-profit curve for the Stackelberg leader.
 * The old keyboard workarounds (current step's handle first, noAutoDone on every predict handle) are
 * gone: the kit's focus now follows the step (kit README, Changelog, week 5 round). */
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, G = Kit.G, seg = Kit.seg;
  var M = window.W10, PLUM = C.plum;
  var CA = C.blue, CAT = C.tBlue, CB = C.orange, CBT = C.tOrange, CST = C.green, CSTT = C.tGreen;

  function pct(v, dp) { return num(v, dp == null ? 1 : dp) + '%'; }
  function bq(b) { return b === 1 ? '' : num(b, 2); }
  function demP(p) { return 'P = ' + num(p.a) + ' - ' + bq(p.b) + 'Q'; }
  function pair(x, y, dp) { return '(' + num(x, dp == null ? 1 : dp) + ', ' + num(y, dp == null ? 1 : dp) + ')'; }
  function box(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function byStep(f, hs) { return hs.filter(Boolean); }
  // is a handle matching test being dragged or moved by the keyboard? (hide a static label that repeats its tag)
  function busy(f, test) { var d = f.drag; return !!((d && d.kind === 'handle' && test(d.h)) || (f.kbd && f._kh && test(f._kh))); }
  function fx(v, dp) { return Kit.fixed(v, dp); }
  // a handle that slides up and down the vertical line x (hit test near that line)
  function vHandle(S, x, y, setY, o) {
    o = o || {};
    return { x: x, y: y, c: o.c || PLUM, grip: 'v', snap: { x: 0, y: o.snap || 0.5 }, step: o.step, active: o.active, kstep: { x: 0, y: o.kstep || o.snap || 0.5 },
      hit: function (pt) { return Math.abs(pt.x - S.x(x)) < 30 ? Math.abs(pt.y - S.y(y)) : 1e9; },
      set: function (f, X, Y) { setY(f, Y); },
      key: o.key, tag: o.tag, id: o.id };
  }
  // a handle that slides along the horizontal line y (hit test near that line)
  function hHandle(S, x, y, setX, o) {
    o = o || {};
    return { x: x, y: y, c: o.c || PLUM, grip: 'h', snap: { x: o.snap || 0.5, y: 0 }, step: o.step, active: o.active, kstep: { x: o.kstep || o.snap || 0.5, y: 0 },
      hit: function (pt) { return Math.abs(pt.y - S.y(y)) < 30 ? Math.abs(pt.x - S.x(x)) : 1e9; },
      set: function (f, X) { setX(f, X); },
      key: o.key, tag: o.tag, id: o.id };
  }
  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) D.near(x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, ring: 70 }); }
  // label centred in a data rectangle if it fits there
  function inRect(D, S, s, x0, y0, x1, y1, o) {
    var w = Math.abs(S.x(x1) - S.x(x0)), h = Math.abs(S.y(y1) - S.y(y0)), size = (o && o.size) || S.ls;
    if (w < Kit.tw(s, size) + 12 || h < size + 8) return false;
    var cx = S.x((x0 + x1) / 2), cands = [0.5, 0.3, 0.7, 0.2, 0.8].map(function (t) { return { x: cx, y: S.y(lerp(y0, y1, t)) + size * 0.35, anchor: 'middle' }; });
    D.label(s, cands, Object.assign({ prio: 0, ring: 1 }, o || {}));
    return true;
  }

  /* =====================================================================
     10.1  Cournot and Stackelberg on the best-response diagram (film)
     ===================================================================== */
  var MC1 = M.cournot;
  function brTxt(s, who) { return who === 'A' ? 'q_A = ' + num(s.half, 2) + ' - q_B/2' : 'q_B = ' + num(s.half, 2) + ' - q_A/2'; }
  function presetKey(p) { var P = MC1.PRESETS; for (var k in P) if (P[k].a === p.a && P[k].b === p.b) return k; return ''; }
  function setQA(f, X) { var s = f.sol; X = clamp(Math.round(X * 2) / 2, 0, s.c); if (Math.abs(X - s.qc) < 0.6) X = s.qc; f.ex.qA = X; f.ex.stair = null; }
  function profTxt(f, qA, qB) { var r = MC1.profits(f.p, qA, qB); return 'π_A = ' + money(r.A) + ', π_B = ' + money(r.B); }
  // rule 3: A's iso-profit curve (every (q_A, q_B) that gives A the same profit). Lower curves mean more
  // profit for A. The leader picks the lowest one that still touches B's line: that touch is Stackelberg.
  // The knob rides on the ray from (c/2, 0), which lies inside every curve in the range (A's monopoly
  // profit there is twice the leader's), so each ray meets the curve once and the knob stays under the finger.
  var pull101 = Kit.pull({ key: 'iso', name: 'π_A', active: true, c: CA, tc: CAT, w: 3.5,
    when: function (f) { return f.predicting && (f.cur >= 1 || f.done[0]); },
    curve: function (f, L) { return function (x) { return MC1.isoA(f.p, L, x); }; },
    levelAt: function (f, x, y) { return MC1.profits(f.p, x, y).A; },
    range: function (f) { return [MC1.PULL.lo * f.sol.piL, MC1.PULL.hi * f.sol.piL]; },
    start: function (f) { return MC1.PULL.start * f.sol.piL; },
    step: function (f) { return MC1.pullStep(f.p); },
    origin: function (f) { return [f.sol.c / 2, 0]; },
    ray: function (f) { return [f.sol.c * 0.22, f.sol.c * 0.7]; },
    label: function (f, L) { return 'π_A = ' + money(L); } });
  var f101 = {
    key: 'f101', num: '10.1', book: 'Textbook Figs 10.1 and 10.4, Example 10.1', topic: 'Cournot and Stackelberg best responses', short: 'Cournot &amp; Stackelberg', model: MC1,
    axes: { xtitle: 'Firm A\'s output, q_A', ytitle: 'Firm B\'s output, q_B', xname: 'q_A', yname: 'q_B' }, aspect: 0.86, narrowAspect: 1.08,
    // rule 2: both firms' profits at the point (what a student computes by hand: P = a - bQ, profit = P q)
    hover: { snap: 0.5, value: function (f, x, y) { return profTxt(f, x, y); } },
    film: { name: 'fig101-cournot', label: 'Animation: Cournot best responses', title: 'Watch first, 43 seconds',
      caption: 'With P = 120 - Q and zero costs, two firms take turns best-responding, and the zig-zag settles at the Cournot-Nash point: 40 each at $40. If A can commit first it moves along B\'s line to 60, B replies with 30, and P = $30. Then draw it yourself.' },
    question: 'Draw Firm B\'s best response, then find where a Stackelberg leader takes the market.',
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'Market demand is <b>' + demP(p) + '</b> with Q = q<sub>A</sub> + q<sub>B</sub> and MC = 0. Firm A\'s best response, <b class="c-blue">' + Kit.rich(brTxt(s, 'A')) + '</b>, is drawn in blue: ' +
        'for every output of B it gives A\'s profit-maximizing output. Point anywhere to see both firms\' profits there.';
    },
    steps: [
      { kind: 'drag', label: 'Firm B\'s best response',
        prompt: function (f) { return f.g.m1 || f.g.m2 ? 'Good. Now drag the other end.' : 'Drag the two plum ends: where B\'s line meets the q<sub>B</sub> axis, and where it meets the q<sub>A</sub> axis.'; },
        check: function (f) { return f.g.m1 && f.g.m2; } },
      { kind: 'place', key: 's', snap: 0.5, label: 'The Stackelberg outcome',
        prompt: 'Now A commits to its output first and B replies along your B line. The dashed blue curve is one of A\'s iso-profit curves (same profit for A all along it; lower means more). Pull it down until it just touches your B line, then tap the point (q<sub>A</sub>, q<sub>B</sub>) where the market ends up.',
        kstart: function (f) { return { x: Math.round(f.dom.X * 0.3), y: Math.round(f.dom.Y * 0.6) }; } }
    ],
    kbdHint: 'Keyboard: up and down arrows move the end on the q_B axis, Space switches to the other end (left and right arrows), Enter confirms the line. Then Space switches to the iso-profit knob (up and down arrows pull it) and Enter puts it down; Enter then drops the Stackelberg point, arrows move it, Enter confirms.',
    initGuess: function (f) { var st = MC1.start(f.dom); return { top: st.top, bot: st.bot, m1: false, m2: false, s: null }; },
    handles: function (f, S) {
      var g = f.g;
      // keyboard in step 2: Space switches to the pull knob, arrows pull, Enter puts it down and hands the keys
      // back to the tap step (kit behavior since the kit-fix round)
      if (f.predicting) return byStep(f, [
        vHandle(S, 0, g.top, function (f, Y) { f.g.top = Y; f.g.m1 = true; }, { step: 0, active: f.cur === 0 && !g.m1, snap: 1 }),
        hHandle(S, g.bot, 0, function (f, X) { f.g.bot = Math.max(1, X); f.g.m2 = true; }, { step: 0, active: f.cur === 0 && !g.m2, snap: 1 }),
        pull101.handle(f, S)
      ]);
      if (!f.exploring || (f.ex.stair && f.ex.sp < 1)) return [];
      var qA = f.ex.qA;
      return [{ x: qA, y: MC1.brB(f.p, qA), c: C.ink, active: !f.ex.touched, snap: { x: 0.5, y: 0 }, ex: true,
        tag: function (f) { var a = f.ex.qA, b = MC1.brB(f.p, a); return 'q_A = ' + fx(a, 1) + (f.S.narrow ? ', q_B = ' : ', B replies q_B = ') + fx(b, 2) + '\n' + profTxt(f, a, b); },
        set: function (f, X) { setQA(f, X); },
        key: function (f, dx, dy) { setQA(f, f.ex.qA + (dx || dy)); f.ex.touched = true; f.resolve(); } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g;
      D.line(0, s.c, s.half, 0, { c: CA, w: 5, pr: b });
      if (b > 0.9) D.label(S.narrow ? 'A\'s best response' : 'A\'s best response, ' + brTxt(s, 'A'), D.along(function (q) { return s.c - 2 * q; }, [0.12, 0.18, 0.08, 0.24].map(function (t) { return t * s.c; }), 12), { c: CAT, size: S.ls, prio: 0 });
      if (f.predicting) {
        D.line(0, g.top, g.bot, 0, { c: PLUM, w: 4.5, layer: 'over', op: g.m1 || g.m2 ? 1 : 0.55, dash: g.m1 || g.m2 ? null : '8 7' });
        if (g.m1 && g.m2) {
          var x = MC1.crossing(p, g.top, g.bot);
          if (x) { D.add('over', Kit.K.ring(S.x(x.qA), S.y(x.qB), { r: 9, c: PLUM, w: 3, fill: C.paper })); D.near(x.qA, x.qB, 'your crossing', { c: PLUM, size: S.ss, d: 20, ring: 90 }); }
        }
        D.label('your B line', D.along(function (q) { return g.top * (1 - q / g.bot); }, [0.5, 0.65, 0.35, 0.8].map(function (t) { return t * g.bot; }), 12), { c: PLUM, size: S.ss, op: 0.9 });
        if (g.s) D.near(g.s.x, g.s.y, 'Stackelberg?', { c: PLUM, size: S.ss, d: 22 });
        pull101.render(f, S, D);
        return;
      }
      var bl = f.t('bline'), cn = f.t('cn'), sk = f.t('st');
      if (f.ghostOn()) {
        D.line(0, g.top, g.bot, 0, { c: PLUM, w: 3.5, dash: '5 6', op: 0.7 * f.gOp(), layer: 'over', reg: false });
        if (g.s) { D.ghost(g.s.x, g.s.y, { op: f.gOp() }); if (!S.narrow) youTag(f, D, g.s.x, g.s.y, 'your S'); }
      }
      if (bl > 0) {
        D.line(0, s.half, s.c, 0, { c: CB, w: 5, pr: bl });
        if (bl > 0.9) D.label(S.narrow ? 'B\'s best response' : 'B\'s best response, ' + brTxt(s, 'B'), D.along(function (q) { return (s.c - q) / 2; }, [0.8, 0.72, 0.88, 0.64].map(function (t) { return t * s.c; }), 12), { c: CBT, size: S.ls, op: seg(bl, 0.9, 1), prio: 0 });
      }
      // best-response staircase in explore
      if (f.exploring && f.ex.stair) {
        var st = f.ex.stair, u = (f.ex.sp == null ? 1 : f.ex.sp) * (st.length - 1), k = Math.floor(u), pts = st.slice(0, k + 1);
        if (k < st.length - 1) pts.push([lerp(st[k][0], st[k + 1][0], u - k), lerp(st[k][1], st[k + 1][1], u - k)]);
        D.path(pts, { c: C.soft, w: 3, layer: 'over', reg: false });
      }
      if (cn > 0) {
        D.drop(s.qc, s.qc, { pr: cn, c: C.soft });
        D.dot(s.qc, s.qc, { c: C.ink, r: 11, pr: cn });
        var px = S.x(s.qc), py = S.y(s.qc);
        D.label(S.narrow ? 'Cournot-Nash' : 'Cournot-Nash: ' + num(s.qc, 2) + ' each, P = ' + money(s.Pc), [{ x: px + 20, y: py - 16, anchor: 'start' }, { x: px - 20, y: py - 16, anchor: 'end' }, { x: px + 22, y: py + 6, anchor: 'start' }].concat(D.around(s.qc, s.qc, 22)), { c: C.ink, op: cn, prio: 0, fixed: true });
      }
      if (sk > 0) {
        D.drop(s.qL, s.qF, { pr: sk, c: CST });
        D.dot(s.qL, s.qF, { c: CST, r: 11, pr: sk });
        var sx = S.x(s.qL), sy = S.y(s.qF);
        D.label(S.narrow ? 'Stackelberg' : 'Stackelberg: ' + num(s.qL, 2) + ' and ' + num(s.qF, 2) + ', P = ' + money(s.Ps), [{ x: sx + 16, y: sy + 30, anchor: 'start' }, { x: sx + 20, y: sy - 14, anchor: 'start' }, { x: sx - 16, y: sy + 30, anchor: 'end' }].concat(D.around(s.qL, s.qF, 22)), { c: CSTT, op: sk, prio: 0, fixed: true });
      }
      if (f.exploring) {
        var qA = f.ex.stair && f.ex.sp < 1 ? null : f.ex.qA;
        if (qA != null) {
          var qB = MC1.brB(p, qA), LA = MC1.profits(p, qA, qB).A;
          // A's iso-profit through the point: it cuts B's line everywhere except at the Stackelberg point, where it just touches
          if (LA > 0) D.fn(function (x) { return MC1.isoA(p, LA, x); }, S.X / 400, S.X, { c: CA, w: 2.5, dash: '9 7', op: 0.7, reg: false });
          D.drop(qA, qB, { c: C.ink, op: 0.6 });
          if (Math.abs(qA - s.qc) > 1e-9 && Math.abs(qA - s.qL) > 1e-9 && !busy(f, function (h) { return h.ex; })) D.label(pair(qA, qB, 1), [{ x: S.x(qA) - 20, y: S.y(qB) - 20, anchor: 'end' }, { x: S.x(qA) + 20, y: S.y(qB) + 30, anchor: 'start' }].concat(D.around(qA, qB, 24)), { c: C.ink, prio: 0, size: S.ss, ring: 50 });
        }
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['bline', 300, 1100], ['cn', 1400, 600], ['st', 2100, 700]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, x = MC1.crossing(p, g.top, g.bot);
      return {
        rows: [['B\'s line meets the q<sub>B</sub> axis at', num(g.top, 1), num(s.half, 2)], ['B\'s line meets the q<sub>A</sub> axis at', num(g.bot, 1), num(s.c, 2)],
          ['Cournot-Nash (the crossing)', x ? pair(x.qA, x.qB) : 'none', pair(s.qc, s.qc, 2)], ['Stackelberg (q<sub>A</sub>, q<sub>B</sub>)', g.s ? pair(g.s.x, g.s.y) : '', pair(s.qL, s.qF, 2)]],
        why: 'B\'s best response is the mirror image of A\'s: <b>' + Kit.rich(brTxt(s, 'B')) + '</b>. It starts at ' + num(s.half, 2) + ' (B alone would act as a monopolist) and reaches zero at ' + num(s.c, 2) +
          ' (A alone would push the price to zero). The lines cross at ' + num(s.qc, 2) + ' each: Q = ' + num(s.Qc, 2) + ', P = ' + money(s.Pc) + ', ' + money(s.pic) + ' each. ' +
          'A leader that commits first picks the point on B\'s line it likes best: q<sub>A</sub> = ' + num(s.qL, 2) + ', B replies ' + num(s.qF, 2) + ', P = ' + money(s.Ps) + '. A earns <b>' + money(s.piL) + '</b>, B only ' + money(s.piF) + ': moving first pays.'
      };
    },
    explore: {
      init: function (f) { f.ex.qA = Math.round(f.sol.c * 0.2); },
      hint: 'Drag A\'s output: B always replies along its own line, but only the crossing is an equilibrium. The dashed blue curve is A\'s iso-profit through the point: it cuts B\'s line everywhere except at the Stackelberg point, where it just touches. From any starting point the firms take turns replying:<button type="button" class="btn ghost ex-act" data-act="adjust">Watch them adjust</button>',
      controls: [{ kind: 'seg', label: 'Market demand', options: [['base', 'P = 120 - Q'], ['small', 'P = 90 - Q'], ['steep', 'P = 120 - 2Q'], ['large', 'P = 160 - Q']],
        get: function (f) { return presetKey(f.p); },
        set: function (f, v) { var q = MC1.PRESETS[v]; f.p = { a: q.a, b: q.b }; f.dom = MC1.domain(f.p); f.sol = MC1.solve(f.p); f.ex.qA = f.sol.qc; f.ex.stair = null; } }],
      act: function (f, a) {
        if (a !== 'adjust') return;
        var s = f.sol, from = Math.abs(f.ex.qA - s.qc) < 2 ? Math.round(s.c * 0.1) : f.ex.qA;
        f.ex.stair = MC1.stairs(f.p, from, 6); f.ex.sp = 0; f.ex.qA = from;
        f.tween(0, 1, 3600, function (v) { f.ex.sp = v; }, function () { f.ex.qA = s.qc; f.render(); });
      },
      readout: function (f) {
        var p = f.p, s = f.sol, qA = f.ex.qA, qB = MC1.brB(p, qA), P = MC1.price(p, qA, qB);
        if (f.ex.stair && f.ex.sp < 1) return 'The firms take turns best-responding, starting from q<sub>A</sub> = ' + num(f.ex.stair[0][0], 1) + '. Each step is shorter than the last.';
        var atC = Math.abs(qA - s.qc) < 1e-9, atS = Math.abs(qA - s.qL) < 1e-9;
        var head = 'q<sub>A</sub> = ' + num(qA, 2) + ', B replies q<sub>B</sub> = ' + num(qB, 2) + ', P = ' + money(P) + '. Profit: A <b>' + money(P * qA) + '</b>, B <b>' + money(P * qB) + '</b>. ';
        if (atC) return head + (f.ex.stair ? 'The staircase spiralled into the crossing: ' : '') + '<span class="good">Both are best-responding: the Cournot-Nash equilibrium.</span>';
        if (atS) return head + 'A commits to the leader output and out-earns B: the first-mover advantage. But A is off its own best response, so without commitment it would cut back.';
        return head + 'B is best-responding, but A is off its own line, so this is not an equilibrium.';
      }
    }
  };

  /* =====================================================================
     10.2  The Hotelling beach
     ===================================================================== */
  var MB = M.beach, share = MB.share;
  function people(D, S, a, b, op, mode) {
    // 50 evenly spread sunbathers; colored by the vendor they walk to (grey before the reveal)
    var r = S.narrow ? 3 : 4.5, y = S.y0 - (S.narrow ? 12 : 15), out = '';
    for (var i = 0; i < 50; i++) {
      var x = (i + 0.5) / 50, col = C.grey;
      if (mode) { var dA = Math.abs(x - a), dB = Math.abs(x - b); col = Math.abs(dA - dB) < 1e-9 ? C.grey : dA < dB ? CA : CB; }
      out += '<circle cx="' + S.x(x).toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + col + '"' + (op != null ? ' opacity="' + op.toFixed(3) + '"' : '') + '/>';
    }
    D.add('under', out);
    D.L.rect(S.x0, y - r - 2, S.x1 - S.x0, 2 * r + 4);
  }
  // A's share for every spot A might take, with B at b: a jump at b (two runs)
  function shareCurve(D, b, o) {
    D.path([[0, 100 * share(0, b)], [b - 1e-6, 100 * share(b - 1e-6, b)], null, [b + 1e-6, 100 * share(b + 1e-6, b)], [1, 100 * share(1, b)]], o);
  }
  function vendor(D, S, x, name, col, colT, op, below) {
    D.dot(x, 0, { c: col, r: 12, op: op });
    D.label(name, [{ x: S.x(x), y: S.y0 - (S.narrow ? 30 : 36), anchor: 'middle' }, { x: S.x(x) + 16, y: S.y0 - 30, anchor: 'start' }, { x: S.x(x) - 16, y: S.y0 - 30, anchor: 'end' }], { c: colT, size: S.fs, op: op, prio: 0 });
  }
  function leapPos(p, s, t) {
    // both vendors creep inward to 0.5, A staying on its side of B
    var side = s.right ? 1 : -1;
    return { a: lerp(s.best, 0.5, t), b: lerp(p.b, 0.5, t), side: side };
  }
  var f102 = {
    key: 'f102', num: '10.6', book: 'Textbook Fig 10.5', topic: 'The Hotelling beach', short: 'Hotelling beach', model: MB,
    axes: { xtitle: 'Location on the beach (miles)', ytitle: 'A\'s share of the beach', yfmt: function (v) { return num(v, 0) + '%'; }, xfmt: function (v) { return num(v, 2); } },
    aspect: 0.62, narrowAspect: 0.95,
    // rule 2: A's share if A stood at the spot under the pointer. Explore only: in the question it is the answer.
    // The ring sits on the beach at that spot (hover.at; y means nothing here).
    hover: { snap: { x: 0.01, y: 1 }, at: function (f, x) { return [x, 0]; }, when: function (f) { return f.exploring; },
      text: function (f, x) { return 'A at ' + fx(x, 2) + ': A\'s share ' + pct(100 * share(x, f.p.b)); } },
    question: function (f) { return 'Vendor B stands at ' + num(f.p.b, 2) + '. Where should A stand, and where do both end up?'; },
    setup: function (f) {
      return 'A one-mile beach, sunbathers spread evenly, same ice cream at the same price. Everyone walks to the <b>nearer</b> vendor. Each vendor wants as many customers as it can get.';
    },
    steps: [
      { kind: 'drag', label: 'Where A should stand', prompt: 'Drag the plum vendor A along the beach to the spot that wins A the most sunbathers, with B where it is.',
        check: function (f) { return f.g.ma ? true : 'Drag A first.'; } },
      { kind: 'place', key: 'end', handle: false, label: 'Where both end up', prompt: 'Then B answers, A answers back, and so on. Tap the spot on the beach where they both end up.',
        place: function (f, X) { f.g.end = { x: clamp(Math.round(X * 100) / 100, 0, 1), y: 0 }; },
        kstart: function (f) { return { x: f.p.b > 0.5 ? 0.15 : 0.85, y: 0 }; } }
    ],
    kbdHint: 'Keyboard: left and right arrows move vendor A, Enter confirms. For the second step Enter drops the marker, arrows move it, Enter confirms.',
    initGuess: function (f) { return { a: f.p.a, ma: false, end: null }; },
    handles: function (f, S) {
      var g = f.g;
      if (f.predicting) return byStep(f, [
        hHandle(S, g.a, 0, function (f, X) { f.g.a = clamp(Math.round(X * 100) / 100, 0, 1); f.g.ma = true; }, { step: 0, active: f.cur === 0, snap: 0.01,
          tag: function (f) { return 'A at ' + fx(f.g.a, 2); } }),
        g.end ? hHandle(S, g.end.x, 0, function (f, X) { f.g.end = { x: clamp(Math.round(X * 100) / 100, 0, 1), y: 0 }; }, { step: 1, active: f.cur === 1, snap: 0.01,
          tag: function (f) { return 'both end at ' + fx(f.g.end.x, 2); } }) : null
      ]);
      if (!f.exploring) return [];
      return [
        hHandle(S, f.p.a, 0, function (f, X) { f.p.a = clamp(Math.round(X * 100) / 100, 0, 1); }, { c: CA, snap: 0.01, active: !f.ex.touched, id: 'A',
          tag: function (f) { return 'A at ' + fx(f.p.a, 2) + '\nA\'s share ' + pct(100 * share(f.p.a, f.p.b)); } }),
        hHandle(S, f.p.b, 0, function (f, X) { f.p.b = clamp(Math.round(X * 100) / 100, 0, 1); }, { c: CB, snap: 0.01, id: 'B',
          tag: function (f) { return 'B at ' + fx(f.p.b, 2) + '\nB\'s share ' + pct(100 * share(f.p.b, f.p.a)); } })
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g;
      if (f.predicting) {
        people(D, S, 0, 0, b, false);
        vendor(D, S, p.b, 'B', CB, CBT, b);
        D.label('A', [{ x: S.x(g.a), y: S.y0 - (S.narrow ? 30 : 36), anchor: 'middle' }], { c: PLUM, size: S.fs, prio: 0, fixed: true });
        if (g.end) D.label('both end here?', [{ x: S.x(g.end.x), y: S.y0 - 58, anchor: 'middle' }, { x: S.x(g.end.x), y: S.y0 - 84, anchor: 'middle' }], { c: PLUM, size: S.ss });
        if (b > 0.9) D.label('sunbathers, spread evenly', [{ x: S.x(0.5), y: S.y0 - 80, anchor: 'middle' }, { x: S.x(0.5), y: S.y0 - 110, anchor: 'middle' }], { c: C.soft, size: S.ss });
        return;
      }
      var cv = f.t('curve'), bs = f.t('best'), lp = f.t('leap'), ns = f.t('nash');
      if (f.exploring) {
        var a = p.a, bb = p.b, mid = (a + bb) / 2;
        people(D, S, a, bb, 1, true);
        shareCurve(D, bb, { c: CA, w: 4.5 });
        D.line(mid, 0, mid, S.Y * 0.16, { c: C.ink, w: 2.5, dash: '5 5', layer: 'over' });
        D.label('split ' + num(mid, 3), [{ x: S.x(mid), y: S.y(S.Y * 0.16) - 8, anchor: 'middle' }, { x: S.x(mid), y: S.y(S.Y * 0.16) - 34, anchor: 'middle' }], { c: C.ink, size: S.ss, prio: 0, ring: 60 });
        var sh = share(a, bb);
        D.dot(a, 100 * sh, { c: CA, r: 9 });
        if (!busy(f, function (h) { return h.id === 'A'; })) D.near(a, 100 * sh, 'A: ' + pct(100 * sh), { c: CAT, d: 20, prio: 0, ring: 100 });
        vendor(D, S, bb, 'B', CB, CBT, 1); vendor(D, S, a, 'A', CA, CAT, 1);
        D.label('A\'s share as A moves', D.along(function (x) { return 100 * share(x, bb); }, [0.08, 0.92, 0.2, 0.8], 12, 'aboveOnly'), { c: CAT, size: S.ss });
        return;
      }
      // revealing: curve of A's share given B, the best spot, then the creep inward
      var pos = lp > 0 ? leapPos(p, s, lp) : { a: bs > 0.5 ? s.best : g.a, b: p.b };
      people(D, S, pos.a, pos.b, 1, true);
      if (cv > 0) {
        shareCurve(D, p.b, { c: CA, w: 4.5, pr: cv, op: lp > 0 ? 1 - 0.6 * lp : 1 });
        if (cv > 0.9 && lp <= 0) D.label('A\'s share as A moves', D.along(function (x) { return 100 * share(x, p.b); }, [0.08, 0.92, 0.2, 0.8], 12, 'aboveOnly'), { c: CAT, size: S.ss, op: seg(cv, 0.9, 1) });
      }
      if (f.ghostOn() && lp <= 0) {
        D.ghost(g.a, 100 * share(g.a, p.b), { op: f.gOp() });
        D.near(g.a, 100 * share(g.a, p.b), 'you: ' + pct(100 * share(g.a, p.b)), { c: PLUM, size: S.ss, op: f.gOp(), d: 20, ring: 90 });
      }
      if (f.ghostOn() && g.end) D.ghost(g.end.x, 0, { op: f.gOp(), r: 14 });
      if (f.ghostOn() && lp <= 0 && Math.abs(g.a - s.best) > 0.005) D.ghost(g.a, 0, { op: f.gOp(), r: 12 });
      if (bs > 0 && lp <= 0) {
        D.dot(s.best, 100 * s.bestShare, { c: C.ink, r: 10, pr: bs });
        D.near(s.best, 100 * s.bestShare, 'best: ' + num(s.best, 2) + ', ' + pct(100 * s.bestShare), { c: C.ink, op: bs, d: 22, prio: 0, ring: 120 });
      }
      vendor(D, S, pos.b, 'B', CB, CBT, 1);
      if (lp > 0 || bs > 0.5) vendor(D, S, lp > 0 ? pos.a : s.best, 'A', CA, CAT, 1);
      if (ns > 0) {
        D.line(0.5, 0, 0.5, S.Y * 0.62, { c: C.ink, w: 2.5, dash: '6 6', layer: 'over', op: ns });
        D.label(S.narrow ? 'Nash: both at 0.5' : 'Nash: both at 0.5, half the beach each', [{ x: S.x(0.5), y: S.y(S.Y * 0.62) - 10, anchor: 'middle' }], { c: C.ink, op: ns, prio: 0, size: S.ls });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['curve', 300, 1200, 'linear'], ['best', 1500, 600], ['leap', 2700, 1800], ['nash', 4400, 500]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, side = s.right ? 'right' : 'left';
      return {
        rows: [['A stands at', num(g.a, 2), num(s.best, 2) + ', beside B'], ['A\'s share there', pct(100 * share(g.a, p.b)), pct(100 * s.bestShare)], ['Both end up at', g.end ? num(g.end.x, 2) : '', '0.5']],
        why: 'A serves everyone up to the midpoint between the two vendors. With B at ' + num(p.b, 2) + ', A does best standing right beside B on the long side (the ' + side + '), at ' + num(s.best, 2) + ' on this 0.01 grid: ' + pct(100 * s.bestShare) + ' of the beach. ' +
          'But B then jumps to A\'s other side, and so on: every step toward the middle steals customers. They stop only when both stand at <b>0.5</b> with half each, where neither can gain by moving: the Nash equilibrium, minimum differentiation. ' +
          'Customers walk twice as far there (0.25 miles on average) as with the vendors at the quarter points (0.125).'
      };
    },
    explore: {
      hint: 'Drag vendor A (blue) or B (orange) along the beach. The blue curve is A\'s share wherever A might stand, with B where it is.',
      controls: [{ kind: 'seg', label: 'Jump to', options: [['nash', 'Nash: both at 0.5'], ['eff', 'Efficient: 0.25 and 0.75']],
        get: function (f) { return f.p.a === 0.5 && f.p.b === 0.5 ? 'nash' : f.p.a === 0.25 && f.p.b === 0.75 ? 'eff' : ''; },
        set: function (f, v) { if (v === 'nash') { f.p.a = 0.5; f.p.b = 0.5; } else { f.p.a = 0.25; f.p.b = 0.75; } } }],
      readout: function (f) {
        var a = f.p.a, b = f.p.b, sa = share(a, b), w = MB.walk(a, b), nash = a === 0.5 && b === 0.5;
        var head = 'A at ' + num(a, 2) + ': <b>' + pct(100 * sa) + '</b> of the beach. B at ' + num(b, 2) + ': <b>' + pct(100 * (1 - sa)) + '</b>. Average walk <b>' + num(w, 3) + ' miles</b>. ';
        if (nash) return head + '<span class="good">Neither can gain by moving: the Nash equilibrium.</span>';
        if (a === 0.25 && b === 0.75 || a === 0.75 && b === 0.25) return head + 'The shortest walks of all, but each vendor gains by creeping toward the middle, so it does not last.';
        if (a === b) return head + 'Side by side away from the middle: either one gains by stepping to the longer side.';
        return head + 'Whoever steps toward the middle steals customers from the other.';
      }
    }
  };

  /* =====================================================================
     10.3  n-firm Cournot: from monopoly to competition
     ===================================================================== */
  var MN = M.nfirm;
  var f103 = {
    key: 'f103', num: '10.2', book: 'Textbook §10.2.4', topic: 'n-firm Cournot', short: 'n-firm Cournot', model: MN,
    axes: function (f) {
      var k = f.p.k;
      return { xtitle: 'Number of firms, n', ytitle: 'Market price ($)', yfmt: function (v) { return '$' + num(v, 2); },
        xfmt: function (v) { return v === 1 || v === 2 || v === 5 || v === 10 || v === 15 || v === k ? num(v) : ''; } };
    },
    aspect: 0.7,
    // rule 2: the Cournot price at the whole number of firms under the pointer. Explore only: it is the answer.
    // The ring sits on the n axis (hover.at).
    hover: { snap: { x: 1, y: 1 }, at: function (f, x) { return [x, 0]; }, when: function (f) { return f.exploring; },
      text: function (f, x) { var n = Math.round(x); return n < 1 || n > MN.NMAX ? null : 'n = ' + n + ': P* = ' + money(MN.P(f.p, n)); } },
    question: function (f) { return 'What is the market price with one firm, with ' + f.p.k + ' firms, and where does it head as more firms enter?'; },
    setup: function (f) {
      var p = f.p;
      return 'Market demand is <b>P = ' + num(p.a) + ' - Q</b> and every firm has the same marginal cost, <b>MC = ' + money(p.c) + '</b>. The firms compete in quantities (Cournot), each taking the others\' output as given.';
    },
    steps: [
      { kind: 'drag', label: 'One firm (monopoly)', prompt: 'Drag the plum point on the n = 1 line to the market price.', check: function (f) { return f.g.m1; } },
      { kind: 'drag', label: function (f) { return f.p.k + ' firms'; }, prompt: function (f) { return 'Drag the plum point on the n = ' + f.p.k + ' line to the price with ' + f.p.k + ' firms.'; }, check: function (f) { return f.g.mk; } },
      { kind: 'drag', label: 'Many firms', prompt: 'Drag the dashed plum line to the price the market heads toward as n keeps growing.', check: function (f) { return f.g.mf; } }
    ],
    kbdHint: 'Keyboard: up and down arrows move the highlighted point (Shift for bigger steps), Enter confirms and moves to the next one.',
    initGuess: function (f) { var st = MN.start(f.dom); return { p1: st.p1, pk: st.pk, floor: st.floor, m1: false, mk: false, mf: false }; },
    handles: function (f, S) {
      var g = f.g, p = f.p;
      if (f.predicting) return byStep(f, [
        vHandle(S, 1, g.p1, function (f, Y) { f.g.p1 = Y; f.g.m1 = true; }, { step: 0, active: f.cur === 0, tag: function (f) { return 'n = 1: P = ' + money(f.g.p1); } }),
        vHandle(S, p.k, g.pk, function (f, Y) { f.g.pk = Y; f.g.mk = true; }, { step: 1, active: f.cur === 1, tag: function (f) { return 'n = ' + f.p.k + ': P = ' + money(f.g.pk); } }),
        vHandle(S, 14, g.floor, function (f, Y) { f.g.floor = Y; f.g.mf = true; }, { step: 2, active: f.cur === 2, tag: function (f) { return 'heads to P = ' + money(f.g.floor); } })
      ]);
      if (!f.exploring) return [];
      var n = Math.round(f.ex.n);
      return [{ x: f.ex.n, y: MN.P(p, f.ex.n), c: C.ink, active: !f.ex.touched, snap: { x: 1, y: 0 }, kstep: { x: 1, y: 0 }, ex: true,
        tag: function (f) { var n = Math.round(f.ex.n); return 'n = ' + n + ': P* = ' + money(MN.P(f.p, n)) + '\neach firm q = ' + num(MN.q(f.p, n), 2); },
        set: function (f, X) { f.ex.n = clamp(Math.round(X), 1, MN.NMAX); },
        key: function (f, dx, dy) { f.ex.n = clamp(Math.round(f.ex.n) + (dx || dy), 1, MN.NMAX); f.ex.touched = true; } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g;
      D.line(0, p.c, S.X, p.c, { c: C.soft, w: 3, dash: '9 7', pr: b, layer: 'over' });
      if (b > 0.9) D.label('MC = ' + money(p.c), [{ x: S.x1 - 6, y: S.y(p.c) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.c) + 26, anchor: 'end' }], { c: C.soft, size: S.ls, prio: 0 });
      if (f.predicting) {
        [1, p.k].forEach(function (n) { D.line(n, 0, n, S.Y, { c: C.line, w: 2.5, dash: '4 6', layer: 'under', reg: false }); });
        D.line(0, g.floor, S.X, g.floor, { c: PLUM, w: 3.5, dash: '10 8', layer: 'over', op: g.mf ? 1 : 0.6 });
        if (g.m1 && !busy(f, function (h) { return h.step === 0; })) D.near(1, g.p1, money(g.p1), { c: PLUM, d: 22, ring: 80 });
        if (g.mk && !busy(f, function (h) { return h.step === 1; })) D.near(p.k, g.pk, money(g.pk), { c: PLUM, d: 22, ring: 80 });
        if (!busy(f, function (h) { return h.step === 2; })) D.label(g.mf ? 'heads to ' + money(g.floor) : 'many firms', [{ x: S.x(14) - 22, y: S.y(g.floor) - 12, anchor: 'end' }, { x: S.x(14) - 22, y: S.y(g.floor) + 28, anchor: 'end' }], { c: PLUM, size: S.ss });
        return;
      }
      var dt = f.t('dots'), lb = f.t('labs'), fl = f.t('floor');
      if (f.ghostOn()) {
        D.ghost(1, g.p1, { op: f.gOp() }); D.ghost(p.k, g.pk, { op: f.gOp() });
        D.line(0, g.floor, S.X, g.floor, { c: PLUM, w: 3, dash: '4 8', op: 0.7 * f.gOp(), layer: 'over', reg: false });
        youTag(f, D, p.k, g.pk);
      }
      if (dt > 0) {
        var u = dt * (MN.NMAX - 1), pts = [];
        for (var n = 1; n <= MN.NMAX; n++) {
          if (n - 1 > u + 1e-9) break;
          pts.push([n, MN.P(p, n)]);
        }
        var last = Math.floor(u) + 1;
        if (last < MN.NMAX) pts.push([lerp(last, last + 1, u - Math.floor(u)), MN.P(p, lerp(last, last + 1, u - Math.floor(u)))]);
        D.path(pts, { c: C.blue, w: 4 });
        for (var m = 1; m <= MN.NMAX; m++) if (m - 1 <= u + 1e-9) D.dot(m, MN.P(p, m), { c: C.blue, r: m === 1 || m === p.k ? 9 : 6, pr: Math.min(1, (u - (m - 1)) * 2 + 0.2) });
      }
      if (lb > 0) {
        D.near(1, s.P1, S.narrow ? money(s.P1) : 'monopoly: ' + money(s.P1), { c: C.tBlue, op: lb, d: 20, prio: 0, ring: 110 });
        if (!f.exploring) D.near(p.k, s.Pk, 'n = ' + p.k + ': ' + money(s.Pk), { c: C.tBlue, op: lb, d: 20, prio: 0, ring: 110 });
      }
      if (fl > 0) {
        D.line(0, p.c, S.X, p.c, { c: C.green, w: 5, pr: fl, layer: 'over' });
        D.label('P falls toward MC', [{ x: S.x(12), y: S.y(p.c) - 14, anchor: 'middle' }, { x: S.x(10), y: S.y(p.c) - 14, anchor: 'middle' }, { x: S.x(12), y: S.y(p.c) - 44, anchor: 'middle' }], { c: C.tGreen, op: fl, prio: 0, size: S.ls });
      }
      if (f.exploring) {
        var nn = f.ex.n, P = MN.P(p, nn);
        D.drop(nn, P, { c: C.ink, op: 0.6 });
        if (!busy(f, function (h) { return h.ex; })) D.near(nn, P, 'n = ' + Math.round(nn) + ': ' + money(MN.P(p, Math.round(nn))), { c: C.ink, d: 24, prio: 0, ring: 110 });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['dots', 300, 2000, 'linear'], ['labs', 1900, 500], ['floor', 2500, 700]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var form = p.c ? '(' + num(p.a) + ' + n &times; ' + num(p.c) + ')/(n + 1)' : num(p.a) + '/(n + 1)', qf = p.c ? '(' + num(p.a) + ' - ' + num(p.c) + ')/(n + 1)' : num(p.a) + '/(n + 1)';
      return {
        rows: [['Price with 1 firm', money(g.p1), money(s.P1)], ['Price with ' + p.k + ' firms', money(g.pk), money(s.Pk)], ['As n grows, P heads to', money(g.floor), money(p.c) + ' (MC)']],
        why: 'With n identical Cournot firms each makes q = ' + qf + ', so P* = ' + form + '. One firm is the monopoly: <b>' + money(s.P1) + '</b>. With ' + p.k + ' firms, P* = <b>' + money(s.Pk) + '</b>. ' +
          'Each new firm pulls the price further down, toward MC = ' + money(p.c) + ', but it never quite gets there: competition is a limit, not a switch.'
      };
    },
    explore: {
      init: function (f) { f.ex.n = f.p.k; },
      hint: 'Drag the point along the curve, or step the number of firms. Raising MC lifts the floor the price falls toward.',
      controls: function (f) {
        var cmax = Math.max(0, Math.floor(Math.min(0.25 * f.p.a, 2 * 0.95 * f.dom.Y - f.p.a) / 10) * 10);
        return [
          { kind: 'stepper', label: 'Firms, n', get: function (f) { return f.ex.n; }, set: function (f, v) { f.ex.n = v; }, step: 1, min: 1, max: MN.NMAX, fmt: function (v) { return num(Math.round(v)); }, dur: 350 },
          { kind: 'stepper', label: 'MC', get: function (f) { return f.p.c; }, set: function (f, v) { f.p.c = v; }, step: 10, min: 0, max: Math.max(cmax, f.p0.c), fmt: money, dur: 350 }
        ];
      },
      readout: function (f) {
        var p = f.p, n = Math.round(f.ex.n), q = MN.q(p, n), P = MN.P(p, n);
        var tail = n === 1 ? 'One firm is the monopoly, the least competitive outcome.' : n === 2 ? 'Two firms: the Cournot duopoly, between monopoly and competition.' :
          P - p.c < 0.1 * (p.a - p.c) ? 'Close to MC: nearly the competitive outcome.' : 'Still above MC, so some market power remains.';
        return 'n = ' + n + ': each firm makes q = <b>' + num(q, 2) + '</b>, total Q = <b>' + num(n * q, 2) + '</b>, price P* = <b>' + money(P) + '</b>. ' + tail;
      }
    }
  };

  /* =====================================================================
     10.4  Four models, one market
     ===================================================================== */
  var M4 = M.four, MODS = M4.MODELS, MCOL = { cournot: C.ink, stackelberg: C.green, collusion: C.gold, bertrand: C.purple },
    MCOLT = { cournot: C.ink, stackelberg: C.tGreen, collusion: C.tGold, bertrand: C.tPurple };
  function projQ(S, p, X, Y) {
    var top = p.a / p.b, n = G.nearest(X, Y, [[0, p.a], [top, 0]], (S.x1 - S.x0) / S.X, (S.y0 - S.y1) / S.Y);
    return clamp(Math.round(n.x * 2) / 2, 0, top);
  }
  function onDemand(f, Q, setQ, o) {
    var p = f.p;
    return { x: Q, y: p.a - p.b * Q, c: o.c || PLUM, step: o.step, active: o.active,
      // while a new model is still to be placed, earlier points grab only close up, so a tap 10 units away on a
      // phone places the new point instead of moving an old one (the kit grabs within 32 px on touch)
      hit: function (pt) { var S = f.S, d = Math.hypot(pt.x - S.x(Q), pt.y - S.y(p.a - p.b * Q)), c = f.cur; return f.predicting && c < MODS.length && o.step !== c && !f.g[MODS[c]] ? d * 1.8 : d; },
      set: function (f, X, Y) { setQ(f, projQ(f.S, f.p, X, Y)); },
      key: function (f, dx, dy) { setQ(f, clamp(Q + (dx - dy) * 0.5, 0, p.a / p.b)); } };
  }
  function indPi(p, Q) { return (p.a - p.b * Q - p.c) * Q; }
  // is (x, y) within 40 px of the demand curve (vertically) and on its range?
  function nearDem(f, x, y) { var p = f.p, S = f.S; return x >= 0 && x <= p.a / p.b && Math.abs(S.y(y) - S.y(p.a - p.b * x)) < 40; }
  function f4place(m) {
    return function (f, X, Y) { var Q = projQ(f.S, f.p, X, Y); f.g[m] = { x: Q, y: f.p.a - f.p.b * Q }; };
  }
  var f104 = {
    key: 'f104', num: '10.5', book: 'Textbook §10.1 and §10.5.2 tables', topic: 'Four models, one market', short: 'Four models', model: M4,
    axes: { xtitle: 'Total quantity, Q', ytitle: 'Price ($)', yfmt: function (v) { return '$' + num(v, 2); } }, aspect: 0.78,
    coords: { x: 'Q', y: 'P', xdp: 1, yfmt: function (v) { return money(v); } },
    // rule 2: on the demand curve, the price and the industry profit (P - MC) x Q there; off the curve, coordinates
    hover: { snap: { x: 0.5, y: 0.5 },
      value: function (f, x, y) { return nearDem(f, x, y) ? 'industry profit ' + money(indPi(f.p, x)) : null; },
      text: function (f, x, y) {
        if (!nearDem(f, x, y)) return f.coordText(x, y);
        var P = f.p.a - f.p.b * x;
        return 'Q = ' + fx(x, 1) + ', P = ' + money(P) + ' on demand\nindustry profit ' + money(indPi(f.p, x));
      } },
    question: 'Same market, four ways to compete. Where on the demand curve does each one land?',
    setup: function (f) {
      var p = f.p;
      return 'Two firms, market demand <b>' + demP(p) + '</b>, MC = ' + money(p.c) + '. <b>Cournot</b>: both pick quantities at once. <b>Stackelberg</b>: A commits its quantity first. <b>Collusion</b>: they act as one monopoly and split it. <b>Bertrand</b>: they set prices. Point at the demand curve to see the industry profit, (P - MC) &times; Q, there.';
    },
    steps: MODS.map(function (m, i) {
      return { kind: 'place', key: m, handle: false, label: M4.NAMES[m], prompt: (i ? 'Next: ' : '') + 'Tap the demand curve where the ' + M4.NAMES[m] + ' market ends up. Drag to adjust.',
        place: f4place(m), kstart: function (f) { var Q = Math.round(f.sol.top * 0.25 * 2) / 2; return { x: Q, y: f.p.a - f.p.b * Q }; },
        check: function (f) {
          for (var j = 0; j < i; j++) { var o = f.g[MODS[j]]; if (o && Math.abs(o.x - f.g[m].x) < 1e-9) return 'That spot is taken by ' + M4.NAMES[MODS[j]] + '. Pick another.'; }
          return true;
        } };
    }),
    kbdHint: 'Keyboard: Enter drops the point on the curve, arrow keys slide it, Enter confirms and moves to the next model.',
    initGuess: function () { return { cournot: null, stackelberg: null, collusion: null, bertrand: null }; },
    handles: function (f) {
      if (!f.predicting) return [];
      return byStep(f, MODS.map(function (m, i) {
        var g = f.g[m]; if (!g) return null;
        return onDemand(f, g.x, function (f, Q) { f.g[m] = { x: Q, y: f.p.a - f.p.b * Q }; }, { step: i, active: f.cur === i });
      }));
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, top = s.top, fn = function (q) { return p.a - p.b * q; };
      if (f.exploring) {
        var o = s[p.m];
        if (o.P > p.c && o.Q > 0) D.area(box(0, p.c, o.Q, o.P), { fill: C.green, fo: 0.3 });
        D.area([[0, p.a], [o.Q, o.P], [0, o.P]], { fill: C.blue, fo: 0.15 });
        if (o.DWL > 1e-9) D.area([[o.Q, o.P], [s.cm, p.c], [o.Q, p.c]], { fill: C.red, fo: 0.28 });
        if (o.P > p.c) inRect(D, S, 'profit ' + money(o.pi), 0, p.c, o.Q, o.P, { c: C.tGreen });
        D.label('CS ' + money(o.CS), [{ x: S.x(o.Q * 0.3), y: S.y(lerp(o.P, p.a, 0.3)) + 6, anchor: 'start' }].concat(D.around(o.Q * 0.25, lerp(o.P, p.a, 0.25), 4)), { c: C.tBlue, size: S.ss, prio: 0, ring: 60 });
        if (o.DWL > 1e-9) D.label('DWL ' + money(o.DWL), [{ x: S.x(lerp(o.Q, s.cm, 0.35)), y: S.y(lerp(p.c, o.P, 0.25)) + 6, anchor: 'start' }].concat(D.around(o.Q, p.c, 30)), { c: C.tRed, size: S.ss, prio: 0, ring: 80 });
      }
      D.line(0, p.a, top, 0, { c: C.blue, w: 5, pr: b });
      if (b > 0.9) D.label('Demand, ' + demP(p), D.along(fn, [0.12, 0.2, 0.06].map(function (t) { return t * top; }), 12), { c: C.tBlue, size: S.ls, prio: 0 });
      if (p.c > 0) {
        D.line(0, p.c, S.X, p.c, { c: C.soft, w: 2.5, dash: '8 6', pr: b, layer: 'over' });
        if (b > 0.9) D.label('MC = ' + money(p.c), [{ x: S.x1 - 6, y: S.y(p.c) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.c) + 26, anchor: 'end' }], { c: C.soft, size: S.ss, prio: 0 });
      }
      if (f.predicting) {
        MODS.forEach(function (m) { var q = g[m]; if (q) D.near(q.x, q.y, M4.NAMES[m], { c: PLUM, size: S.ss, d: 20, ring: 110 }); });
        return;
      }
      if (f.ghostOn()) MODS.forEach(function (m) { var q = g[m]; if (q) D.ghost(q.x, q.y, { op: f.gOp() }); });
      MODS.forEach(function (m, i) {
        var t = f.t('m' + i), o = s[m]; if (t <= 0) return;
        var cur = f.exploring && p.m === m;
        if (cur) D.drop(o.Q, o.P, { c: C.ink, op: 0.7 });
        D.dot(o.Q, o.P, { c: MCOL[m], r: cur ? 12 : 9, pr: t, op: f.exploring && !cur ? 0.6 : 1 });
        var lab = S.narrow || !f.revealing ? M4.NAMES[m] : M4.NAMES[m] + ': Q ' + num(o.Q, 2) + ', ' + money(o.P);
        if (cur) lab = M4.NAMES[m] + ': Q ' + num(o.Q, 2) + ', ' + money(o.P);
        if (f.exploring && !cur && S.narrow) return;
        D.label(lab, [{ x: S.x(o.Q) + 16, y: S.y(o.P) - 12, anchor: 'start' }, { x: S.x(o.Q) + 16, y: S.y(o.P) + 6, anchor: 'start' }].concat(D.around(o.Q, o.P, 18)), { c: MCOLT[m], op: f.exploring && !cur ? 0.7 * t : t, prio: cur ? 0 : 1, size: cur ? S.ls : S.ss, ring: 80 });
      });
    },
    reveal: function () { return [['ghost', 0, 400], ['m0', 300, 600], ['m1', 900, 600], ['m2', 1500, 600], ['m3', 2100, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g;
      var rows = MODS.map(function (m) { var o = s[m]; return [M4.NAMES[m], g[m] ? 'Q ' + num(g[m].x, 1) : '', 'Q ' + num(o.Q, 2) + ' at ' + money(o.P)]; });
      var c = s.cournot, k = s.stackelberg, l = s.collusion, bt = s.bertrand;
      return {
        rows: rows,
        why: 'Collusion splits the monopoly output: Q = ' + num(l.Q, 2) + ' at ' + money(l.P) + ', industry profit <b>' + money(l.pi) + '</b>. Cournot firms make ' + num(c.qA, 2) + ' each: Q = ' + num(c.Q, 2) + ' at ' + money(c.P) + ', profit ' + money(c.pi) + '. ' +
          'A Stackelberg leader commits to ' + num(k.qA, 2) + ' and the follower replies ' + num(k.qB, 2) + ': Q = ' + num(k.Q, 2) + ' at ' + money(k.P) + ', profit ' + money(k.pi) + '. Bertrand price-setters undercut until P = MC = ' + money(p.c) + ': Q = ' + num(bt.Q, 2) + ', profit <b>$0</b>. ' +
          'Same demand, same costs: how firms compete decides the outcome.'
      };
    },
    explore: {
      init: function (f) { f.p.m = 'cournot'; f.resolve(); },
      hint: 'Pick a model. Green is industry profit, blue consumer surplus, red the deadweight loss against the competitive outcome.',
      controls: [{ kind: 'seg', label: 'Model', options: MODS.map(function (m) { return [m, M4.NAMES[m]]; }), get: function (f) { return f.p.m; }, set: function (f, v) { f.p.m = v; } }],
      // the classic page's worked calculation (Naveen's request), now for any market: one line per step
      readout: function (f) {
        var p = f.p, s = f.sol, o = s[p.m], m = o.P - p.c, Q = num(o.Q, 2), qa = num(o.qA, 2), cm = num(s.cm, 2);
        var st = ['Competitive output (where P = MC): Q<sub>c</sub> = (' + num(p.a) + ' - ' + num(p.c) + ')' + (p.b === 1 ? '' : '/' + num(p.b, 2)) + ' = ' + cm + '.'];
        if (p.m === 'cournot') st.push('Each firm best-responds to the other: q = Q<sub>c</sub>/3 = ' + qa + ' each, so Q = 2 &times; ' + qa + ' = ' + Q + '.');
        else if (p.m === 'stackelberg') st.push('The leader commits to Q<sub>c</sub>/2 = ' + qa + '; the follower replies with Q<sub>c</sub>/4 = ' + num(o.qB, 2) + '. Q = ' + Q + '.');
        else if (p.m === 'collusion') st.push('The cartel makes the monopoly output Q<sub>c</sub>/2 = ' + Q + ' and splits it, ' + qa + ' each.');
        else st.push('Undercutting drives the price to MC, so the market buys Q<sub>c</sub> = ' + Q + ', ' + qa + ' each.');
        st.push('Price from demand: P = ' + num(p.a) + ' - ' + (p.b === 1 ? '' : num(p.b, 2) + ' &times; ') + Q + ' = <b>' + money(o.P) + '</b>.');
        st.push('Margin P - MC = ' + money(m) + '. Industry profit ' + money(m) + ' &times; ' + Q + ' = <b>' + money(o.pi) + '</b>' +
          (p.m === 'stackelberg' ? ' (leader ' + money(o.piA) + ', follower ' + money(o.piB) + ')' : p.m === 'bertrand' ? '' : ' (' + money(o.piA) + ' each)') + '.');
        st.push('Consumer surplus <b>' + money(o.CS) + '</b>, deadweight loss <b>' + money(o.DWL) + '</b>.');
        return st.map(function (t, i) { return '<span class="w10-step"><b>' + (i + 1) + '.</b> ' + t + '</span>'; }).join('');
      }
    }
  };

  /* =====================================================================
     10.5  Bertrand: the incentive to undercut
     ===================================================================== */
  var MBT = M.bertrand;
  var f105 = {
    key: 'f105', num: '10.4', book: 'Textbook §10.5, Example 10.2', topic: 'Bertrand: the incentive to undercut', short: 'Bertrand undercutting', model: MBT,
    axes: { xtitle: 'Your price ($)', ytitle: 'Your profit ($)', xfmt: function (v) { return '$' + num(v); }, yfmt: function (v) { return v >= 1000 ? '$' + num(v / 1000, 1) + 'k' : '$' + num(v); } }, aspect: 0.72,
    coords: function (f, x, y, o) { return o.only === 'x' ? 'P = ' + money(Math.round(x)) : 'P = ' + money(Math.round(x)) + ', profit ' + money(Math.round(y / 10) * 10); },
    // rule 2: while drawing (and on hover) the pen's own position; in Explore, your true profit at that price
    hover: { snap: { x: 1, y: 10 },
      text: function (f, x, y) { return f.exploring ? 'P = ' + money(x) + ': profit ' + money(MBT.profit(f.p, x)) : f.coordText(x, y); } },
    question: function (f) { return 'Your rival charges ' + money(f.p.pr) + '. Draw your profit at every price, then pick your best price.'; },
    setup: function (f) {
      var p = f.p;
      return 'Identical products: buyers all go to the cheaper seller, and split evenly if the prices match. Market demand is <b>Q = ' + num(p.a) + ' - P</b>, your marginal cost is <b>MC = ' + money(p.c) + '</b>. Prices move in $1 steps.';
    },
    steps: [
      { kind: 'draw', key: 'curve', bins: 60, label: 'Your profit at every price',
        prompt: function (f) { return 'Draw it with your finger or mouse, from MC = ' + money(f.p.c) + ' to the right edge. Redraw any part.'; },
        kstart: function (f, x) { return x < f.p.c ? null : f.dom.Y * 0.3; },
        check: function (f) { return f.coverage('curve', f.p.c, f.dom.X) >= 0.6 ? true : 'Keep going: draw across more prices.'; } },
      { kind: 'place', key: 'P', handle: false, label: 'Your best price', prompt: 'Tap the price on the horizontal axis that earns you the most. Drag to adjust.',
        place: function (f, X) { f.g.P = clamp(Math.round(X), f.p.c, f.dom.X); },
        kstart: function (f) { return { x: Math.round((f.p.c + f.dom.X) / 2), y: 0 }; } }
    ],
    kbdHint: 'Keyboard: arrow keys raise or lower a flat line for the drawing, Enter accepts it. Then Enter drops your price, arrows move it, Enter confirms.',
    initGuess: function () { return { P: null }; },
    scoreInput: function (f) { return { drawn: f.drawn('curve'), P: f.g.P }; },
    handles: function (f, S) {
      var g = f.g, p = f.p;
      if (f.predicting) return byStep(f, [g.P != null ? hHandle(S, g.P, 0, function (f, X) { f.g.P = clamp(Math.round(X), f.p.c, f.dom.X); }, { step: 1, active: f.cur === 1, snap: 1, id: 'P' }) : null]);
      if (!f.exploring) return [];
      var yr = S.Y * 0.9;
      return [
        { x: f.ex.P, y: MBT.profit(p, f.ex.P), c: C.ink, active: !f.ex.touched, snap: { x: 1, y: 0 }, kstep: { x: 1, y: 0 }, id: 'me',
          tag: function (f) { return 'your P = ' + money(f.ex.P) + '\nprofit ' + money(MBT.profit(f.p, f.ex.P)); },
          set: function (f, X) { f.ex.war = null; f.ex.P = clamp(Math.round(X), 0, f.dom.X); },
          key: function (f, dx, dy) { f.ex.war = null; f.ex.P = clamp(f.ex.P + (dx || dy), 0, f.dom.X); f.ex.touched = true; } },
        hHandle(S, p.pr, yr, function (f, X) { f.ex.war = null; f.p.pr = clamp(Math.round(X), f.p.c, f.dom.X); }, { c: CB, snap: 1, id: 'rival',
          tag: function (f) { return 'rival P = ' + money(f.p.pr); } })
      ];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g;
      D.area(box(0, 0, p.c, S.Y), { fill: C.grey, fo: 0.16, op: b });
      if (b > 0.9 && p.c >= 5) {
        var lx = (S.x(0) + S.x(p.c)) / 2 + S.ss * 0.35, ly = (S.y0 + S.y1) / 2;
        D.add('over', '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" transform="rotate(-90 ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')" text-anchor="middle" font-size="' + S.ss + '" font-weight="700" fill="' + C.soft + '" paint-order="stroke" stroke="#e4e7e6" stroke-width="5" stroke-linejoin="round">' + (S.narrow ? 'below MC: a loss' : 'below MC: a loss on every sale') + '</text>');
      }
      D.line(p.c, 0, p.c, S.Y, { c: C.soft, w: 2.5, dash: '7 6', pr: b, layer: 'under' });
      if (b > 0.9) D.label('MC = ' + money(p.c), [{ x: S.x(p.c) + 8, y: S.y1 + 18, anchor: 'start' }], { c: C.soft, size: S.ss, prio: 0, fixed: true });
      var yr = S.Y * 0.9;
      D.line(p.pr, 0, p.pr, yr, { c: CB, w: 3, dash: '8 6', pr: b, layer: 'over' });
      if (b > 0.9 && !busy(f, function (h) { return h.id === 'rival'; })) D.label('rival ' + money(p.pr), [{ x: S.x(p.pr) + (f.exploring ? 22 : 10), y: S.y(yr) + 6, anchor: 'start' }, { x: S.x(p.pr) - 10, y: S.y(yr) + 6, anchor: 'end' }], { c: CBT, size: S.ls, prio: 0 });
      if (f.predicting) {
        D.drawing('curve');
        if (g.P != null && !busy(f, function (h) { return h.id === 'P'; })) D.label('best? ' + money(g.P), [{ x: S.x(g.P), y: S.y0 - 26, anchor: 'middle' }, { x: S.x(g.P) + 18, y: S.y0 - 24, anchor: 'start' }], { c: PLUM, size: S.ls, prio: 0 });
        return;
      }
      var cv = f.t('curve'), cl = f.t('cliff'), bs = f.t('best');
      if (f.ghostOn()) { D.drawing('curve'); if (g.P != null) D.ghost(g.P, 0, { op: f.gOp() }); }
      var pr = p.pr;
      if (cv > 0) {
        var up = [];
        for (var i = 0; i <= 80; i++) { var P = p.c + (pr - p.c) * i / 80 * cv; up.push([P, MBT.full(p, Math.min(P, pr - 1e-9))]); }
        D.path(up, { c: C.blue, w: 5 });
        if (cv > 0.9) D.label(S.narrow ? 'undercut: all buyers' : 'undercut: you get every buyer', D.along(function (P) { return MBT.full(p, P); }, [0.45, 0.3, 0.6].map(function (t) { return lerp(p.c, pr, t); }), 12, 'aboveOnly'), { c: C.tBlue, size: S.ss, op: seg(cv, 0.9, 1) });
      }
      if (cl > 0) {
        D.line(pr, 0, S.X, 0, { c: C.red, w: 6, pr: cl, layer: 'over' });
        D.add('over', Kit.K.ring(S.x(pr), S.y(s.match), { r: 9, c: C.purple, w: 3.5, fill: C.paper, op: cl }));
        D.L.dot(S.x(pr), S.y(s.match), 12);
        D.label('match: split, ' + money(s.match), [{ x: S.x(pr) + 16, y: S.y(s.match) + 6, anchor: 'start' }, { x: S.x(pr) - 16, y: S.y(s.match) + 6, anchor: 'end' }], { c: C.tPurple, op: cl, size: S.ss, prio: 0 });
        D.label(S.narrow ? 'above: no sales' : 'above the rival: no sales', [{ x: S.x((pr + S.X) / 2), y: S.y0 - 16, anchor: 'middle' }, { x: S.x1 - 4, y: S.y0 - 16, anchor: 'end' }], { c: C.tRed, op: cl, size: S.ss, prio: 0 });
      }
      if (bs > 0 && !f.exploring) {
        D.drop(s.Pb, s.pib, { pr: bs });
        D.dot(s.Pb, s.pib, { c: C.ink, r: 11, pr: bs });
        D.near(s.Pb, s.pib, 'best: ' + money(s.Pb) + ', profit ' + money(s.pib), { c: C.ink, op: bs, d: 22, prio: 0, ring: 120 });
      }
      if (f.exploring) {
        var Pn = f.ex.P, pn = MBT.profit(p, Pn);
        D.drop(Pn, pn, { c: C.ink, op: 0.6, y: pn > 0 });
        if (!busy(f, function (h) { return h.id === 'me'; })) D.near(Pn, pn, money(Pn) + ': ' + money(pn), { c: C.ink, d: 24, prio: 0, ring: 110 });
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['curve', 300, 1300, 'linear'], ['cliff', 1600, 600], ['best', 2200, 700]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, r = f.result || {};
      var cs = MBT.curveScore(p, f.drawn('curve'), f.dom);
      var rows = [['Your best price', g.P != null ? money(g.P) : '', money(s.Pb)], ['Profit there', g.P != null ? money(MBT.profit(p, g.P)) : '', money(s.pib)],
        ['Your curve, average miss', cs.dy != null ? money(cs.dy) : '', '$0']];
      var mk = p.c ? '(P - ' + num(p.c) + ')' : 'P';
      var why = s.above
        ? 'Below the rival you get every buyer, and your profit ' + mk + '(' + num(p.a) + ' - P) peaks at the monopoly price, ' + money(s.Pm) + '. The rival is above that, so charge <b>' + money(s.Pm) + '</b> and take the whole market: ' + money(s.pim) + '. Matching at ' + money(p.pr) + ' would split it (' + money(s.match) + '); above ' + money(p.pr) + ' you sell nothing.'
        : 'Below the rival you get every buyer: profit ' + mk + '(' + num(p.a) + ' - P), ' + (p.pr < s.Pm ? 'still rising at ' + money(p.pr) + ' because the monopoly price is ' + money(s.Pm) : 'at its peak at ' + money(p.pr) + ', the monopoly price') + '. Match and you split the market: ' + money(s.match) + '. Go above and you sell nothing. ' +
          'So undercut by the smallest step: <b>' + money(s.Pb) + '</b> (a penny under, with real prices) for <b>' + money(s.pib) + '</b>. Your rival reasons the same way, so the price is pushed down until it hits MC = ' + money(p.c) + '.';
      return { rows: rows, why: why };
    },
    explore: {
      init: function (f) { f.ex.P = f.sol.Pb; },
      hint: 'Drag your price (black) or the rival\'s (orange). What happens when both keep undercutting?<button type="button" class="btn ghost ex-act" data-act="war">Start a price war</button>',
      controls: [],
      act: function (f, a) {
        if (a !== 'war') return;
        var p = f.p, from = p.pr;
        f.ex.war = true;
        f.tween(from, p.c, Math.max(900, 70 * (from - p.c)), function (v, fin) {
          var pr = fin ? p.c : Math.round(v);
          f.p.pr = pr; f.ex.P = fin ? p.c : Math.max(p.c, MBT.best(f.p, pr));
        }, function () { f.ex.war = 'done'; f.render(); });
      },
      readout: function (f) {
        var p = f.p, P = f.ex.P, pr = p.pr, pf = MBT.profit(p, P);
        if (f.ex.war === 'done') return 'Each undercut is answered by another until both charge MC = ' + money(p.c) + '. Profit <b>$0</b> for both, and neither can gain by moving: the Bertrand equilibrium. Two firms are enough to reach the competitive price.';
        var share = P > pr ? '0% (priced out)' : P === pr ? '50% (split)' : '100% (undercut)';
        var note = P > pr ? 'Above the rival you sell nothing.' : P === pr ? 'Matching splits the market.' : P <= p.c ? 'At MC you win every buyer but earn nothing on them.' :
          'You take the whole market, but the rival has exactly the same reason to undercut you.';
        return 'Your price ' + money(P) + ', rival ' + money(pr) + ': share ' + share + ', profit <b>' + money(pf) + '</b>. ' + note;
      }
    }
  };

  /* =====================================================================
     10.6  Sequential game: backward induction on a game tree (chapter Figs 10.2 and 10.3)
     ===================================================================== */
  var MT = M.tree, K = Kit.K, esc = Kit.esc, MINUS = '\u2212';
  function pv6(v) { return v < 0 ? MINUS + num(-v, 0) : num(v, 0); }
  function pair6(v) { return '(' + pv6(v[0]) + ', ' + pv6(v[1]) + ')'; }
  // tree geometry in pixels for the current frame: root, B's nodes (or a leaf), the leaves under each
  function treeGeo(f) {
    var S = f.S, n = S.narrow, W = S.W, H = S.H, G = f.sol.G;
    // the four ends sit evenly at 1/8, 3/8, 5/8, 7/8 of the width, so neighbouring payoffs never touch on a phone
    var top = n ? 50 : 62, yB = H * 0.38, yL = H * 0.68, xB = [W * 0.25, W * 0.75], dx = W * 0.125;
    var subs = G.subs.map(function (s, k) {
      if (s.leaf) return { leaf: true, x: xB[k], y: yB, kids: [] };
      return { x: xB[k], y: yB, kids: [{ x: xB[k] - dx, y: yL }, { x: xB[k] + dx, y: yL }] };
    });
    return { n: n, W: W, H: H, root: { x: W / 2, y: top }, subs: subs, fs: n ? 16 : 19, ps: n ? 17 : 21, status: H - (n ? 14 : 20) };
  }
  // distance from a pixel point to a segment
  function dseg(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? clamp(((px - a.x) * dx + (py - a.y) * dy) / L2, 0, 1) : 0;
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }
  // which branch is under a pixel point? { who: 'a', i } for the first mover, { who: 'b', k, j } for B; the payoffs
  // under a leaf count as its branch
  function branchAt(f, px, py, touch) {
    var T = treeGeo(f), best = null, bd = touch ? 34 : 26;
    T.subs.forEach(function (s, i) {
      var d = dseg(px, py, T.root, s); if (d < bd) { bd = d; best = { who: 'a', i: i }; }
      s.kids.forEach(function (c, j) {
        var d2 = Math.min(dseg(px, py, s, c), Math.hypot(px - c.x, py - (c.y + T.ps * 1.3)) * 0.8);
        if (d2 < bd) { bd = d2; best = { who: 'b', k: i, j: j }; }
      });
    });
    return best;
  }
  function slots6(f) {
    var out = [], G = f.sol.G;
    G.subs.forEach(function (s, k) { if (!s.leaf) [0, 1].forEach(function (j) { out.push({ who: 'b', k: k, j: j }); }); });
    if (!f.exploring) [0, 1].forEach(function (i) { out.push({ who: 'a', i: i }); });
    return out;
  }
  function brWords(f, c) {
    var G = f.sol.G;
    return c.who === 'a' ? G.first + ': ' + Kit.rich(G.acts[c.i]).replace(/<[^>]+>/g, '') : G.second + ' after ' + G.acts[c.k].replace(/_([A-Z])/g, '$1') + ': ' + G.subs[c.k].acts[c.j].replace(/_([A-Z])/g, '$1');
  }
  function pick6(f, c) {
    if (f.predicting) {
      if (c.who === 'b') { f.g.b[c.k] = c.j; f.completeStep(0); } else { f.g.a = c.i; f.completeStep(1); }
    } else if (f.exploring && c.who === 'b') { f.ex.plan[c.k] = c.j; f.ex.touched = true; f.syncControls && f.syncControls(); }
  }
  function key6(f, e) {
    var k = e.key, arrows = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1 };
    if (f.revealing || !(f.predicting || f.exploring)) return;
    if (!arrows[k] && k !== 'Enter' && k !== ' ') return;
    e.preventDefault(); e.stopPropagation();
    var L = slots6(f), say = function (s) { f.$('.sr').textContent = s; };
    if (f.kc6 == null || f.kc6 >= L.length) f.kc6 = 0;
    if (!f.kbd) { f.kbd = true; if (arrows[k]) { say(brWords(f, L[f.kc6]) + '. Enter picks it.'); f.render(); return; } }
    if (arrows[k]) {
      var c = L[f.kc6];
      if (k === 'ArrowRight') f.kc6 = Math.min(L.length - 1, f.kc6 + 1);
      if (k === 'ArrowLeft') f.kc6 = Math.max(0, f.kc6 - 1);
      if (k === 'ArrowUp' && c.who === 'b') { var ia = L.findIndex(function (s) { return s.who === 'a' && s.i === c.k; }); if (ia >= 0) f.kc6 = ia; }
      if (k === 'ArrowDown' && c.who === 'a') { var ib = L.findIndex(function (s) { return s.who === 'b' && s.k === c.i; }); if (ib >= 0) f.kc6 = ib; }
      say(brWords(f, L[f.kc6]) + '.');
    } else {
      pick6(f, L[f.kc6]);
      say('Picked ' + brWords(f, L[f.kc6]) + '. ' + (f.predicting && f.done.every(Boolean) ? 'All three picked. Press Reveal the answer.' : ''));
    }
    f.render();
  }
  function bindTree(f) {
    if (f._t6) return; f._t6 = true;
    var kitTarget = f.target;
    f.target = function (pt, touch) {
      if (f.revealing) return null;
      // while predicting the kit completes the step on release; in Explore the press listener below does it all
      if (f.predicting) { var c = branchAt(f, pt.x, pt.y, touch); return c ? { kind: 'place', step: c.who === 'b' ? 0 : 1 } : null; }
      if (f.exploring) return null;
      return kitTarget.call(f, pt, touch);
    };
    // a press picks the branch at once; the kit then completes the step on release
    f.stage.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || f.revealing) return;
      var c = branchAt(f, f.local(e).x, f.local(e).y, e.pointerType !== 'mouse');
      if (!c || (f.exploring && c.who === 'a')) return;
      if (f.predicting) { if (c.who === 'b') f.g.b[c.k] = c.j; else f.g.a = c.i; }
      else if (f.exploring) { f.ex.plan[c.k] = c.j; f.ex.touched = true; f.resolve(); }
      f.render();
    }, true);
    f.capturesPlot = function () { return f.predicting; };
    f.stage.addEventListener('keydown', function (e) { key6(f, e); }, true);
    f._branch = function (c) {   // test hook: pixel point on the middle of a branch
      var T = treeGeo(f), s = T.subs[c.who === 'a' ? c.i : c.k], a = c.who === 'a' ? T.root : s, b = c.who === 'a' ? s : s.kids[c.j];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
  }
  function gameOf(f, v) {
    if (v === 'round') return JSON.parse(JSON.stringify(f.p0));
    if (v === 'fig103') return MT.defaults();
    return { kind: 'entry', fight: v === 'entry3' ? 3 : 0 };
  }
  var f106 = {
    key: 'f106', num: '10.3', book: 'Textbook Figs 10.2 and 10.3', topic: 'Sequential games: backward induction', short: 'Backward induction', model: MT,
    axes: { xtitle: '', ytitle: '', zero: false }, aspect: 0.62, narrowAspect: 1.15, maxH: 520,
    // a game tree, not an x-y plot: no coordinate tags and no hover readout
    coords: false,
    question: function (f) { return 'A moves first and B sees A\'s output. Solve the tree by backward induction.'; },
    setup: function (f) {
      var p = f.p;
      return 'Demand is <b>P = ' + num(p.a) + ' - q<sub>A</sub> - q<sub>B</sub></b> and MC = 0. <b class="c-blue">Firm A</b> produces ' + p.qa[0] + ' or ' + p.qa[1] +
        '; <b class="c-orange">Firm B</b> sees that choice and produces ' + p.qb[0] + ' or ' + p.qb[1] + '. Under each end of the tree is the profit (P &times; own output) of A (blue, top) and B (orange).';
    },
    steps: [
      { kind: 'place', label: 'B\'s choice at each of its nodes', place: function () {},
        prompt: function (f) { var n = f.g.b.filter(function (v) { return v != null; }).length; return 'Start at the end of the tree. At each of B\'s two nodes, tap the branch B picks once it has seen A\'s output. ' + n + ' of 2 picked.'; },
        check: function (f) { return f.g.b.every(function (v) { return v != null; }); } },
      { kind: 'place', label: 'A\'s first move', place: function () {},
        prompt: 'Now tap A\'s branch: which output does A choose, knowing how B will reply to each?',
        check: function (f) { return f.g.a != null; } }
    ],
    kbdHint: 'Keyboard: left and right arrows move between the branches, up and down jump between A\'s and B\'s branches, Enter or Space picks one.',
    initGuess: function () { return { b: [null, null], a: null }; },
    handles: function () { return []; },
    render: function (f, S, D) {
      bindTree(f);
      var s = f.sol, G = s.G, g = f.g, T = treeGeo(f), b = f.base(), out = '', n = T.n;
      var tb = f.t('b'), ta = f.t('a'), tp = f.t('spne'), ex = f.exploring, rep = ex ? MT.reply(f.p, f.ex.plan) : null;
      var txt = function (x, y, str, o) { out += K.text(x, y, str, Object.assign({ halo: false }, o)); };
      var ln = function (a, c, o) { out += K.pline(a.x, a.y, c.x, c.y, o); };
      var part = function (a, c, pr) { return { x: lerp(a.x, c.x, pr), y: lerp(a.y, c.y, pr) }; };
      out += '<rect x="0" y="0" width="' + S.W + '" height="' + S.H + '" fill="' + C.paper + '"/>';   // paints over the kit's axes
      // which branches are "chosen" in the truth picture, and how faded the others are
      var bOn = function (k, j) { return ex ? f.ex.plan[k] === j : s.bBR[k] === j; }, aOn = function (i) { return ex ? rep.a === i : s.aBR === i; };
      var fadeB = ex ? 1 : tb, fadeA = ex ? 1 : ta;
      // branches: base ink, the rejected ones fade as the reveal prunes them
      T.subs.forEach(function (sb, i) {
        var opA = b * (aOn(i) ? 1 : 1 - 0.65 * fadeA);
        ln(T.root, sb, { c: C.ink, w: 3, op: opA });
        sb.kids.forEach(function (c, j) { ln(sb, c, { c: C.ink, w: 3, op: b * (bOn(i, j) ? 1 : 1 - 0.65 * fadeB) * (ex || !f.truth ? 1 : 1 - 0.4 * (aOn(i) ? 0 : fadeA)) }); });
      });
      // the student's picks: solid plum while predicting, dashed ghosts after
      var gop = f.predicting ? 1 : f.ghostOn() ? f.gOp() : 0;
      if (gop > 0.01) {
        T.subs.forEach(function (sb, i) {
          if (g.a === i) ln(T.root, sb, { c: PLUM, w: 7, op: 0.85 * gop, dash: f.predicting ? null : '7 6' });
          if (g.b[i] != null && sb.kids[g.b[i]]) ln(sb, sb.kids[g.b[i]], { c: PLUM, w: 7, op: 0.85 * gop, dash: f.predicting ? null : '7 6' });
        });
      }
      // the truth: B's best replies (orange) drawn in, then A's (blue)
      T.subs.forEach(function (sb, i) {
        sb.kids.forEach(function (c, j) {
          if (!bOn(i, j)) return;
          var bad = ex && j !== s.bBR[i], pr = ex ? 1 : seg(tb, i * 0.35, i * 0.35 + 0.65);
          if (pr > 0.01) ln(sb, part(sb, c, pr), { c: bad ? C.red : CB, w: 7, dash: bad ? '10 7' : null });
          if (bad) txt(c.x, c.y + T.ps * 3.45, 'not credible', { size: n ? 14 : 16, weight: 800, c: C.tRed, anchor: 'middle' });
        });
        if (aOn(i)) { var pa = ex ? 1 : ta; if (pa > 0.01) ln(T.root, part(T.root, sb, pa), { c: CA, w: 7 }); }
      });
      // nodes
      out += K.dot(T.root.x, T.root.y, { c: CA, r: n ? 9 : 11, op: b });
      txt(T.root.x, T.root.y - (n ? 18 : 22), G.first, { size: T.fs, weight: 800, c: C.tBlue, anchor: 'middle', op: b });
      T.subs.forEach(function (sb, i) {
        // the first mover's branch label, beside the middle of the branch
        var mx = (T.root.x + sb.x) / 2, my = (T.root.y + sb.y) / 2, lab = n && G.short ? G.short[i] : G.acts[i];
        txt(mx + (i ? 12 : -12), my - 4, lab, { size: T.fs, weight: 700, c: C.tBlue, anchor: i ? 'start' : 'end', op: b });
        if (sb.leaf) {
          txt(sb.x, sb.y + T.ps * 1.15, pv6(G.subs[i].leaf[0]), { size: T.ps, weight: 800, c: C.tBlue, anchor: 'middle', op: b });
          txt(sb.x, sb.y + T.ps * 2.25, pv6(G.subs[i].leaf[1]), { size: T.ps, weight: 800, c: C.tOrange, anchor: 'middle', op: b });
          out += K.ring(sb.x, sb.y, { r: 5, c: C.ink, w: 2.5, fill: C.paper, op: b });
          return;
        }
        out += K.dot(sb.x, sb.y, { c: CB, r: n ? 9 : 11, op: b });
        txt(sb.x + (i ? 16 : -16), sb.y + 6, n ? G.sb : G.second, { size: T.fs, weight: 800, c: C.tOrange, anchor: i ? 'start' : 'end', op: b });
        sb.kids.forEach(function (c, j) {
          var lx = (sb.x + c.x) / 2 + (j ? 10 : -10), lb = n && G.subs[i].short ? G.subs[i].short[j] : G.subs[i].acts[j];
          txt(lx, (sb.y + c.y) / 2 + 2, lb, { size: n ? 15 : 17, weight: 700, c: C.tOrange, anchor: j ? 'start' : 'end', op: b });
          var pay = G.subs[i].pay[j];
          txt(c.x, c.y + T.ps * 1.15, pv6(pay[0]), { size: T.ps, weight: 800, c: C.tBlue, anchor: 'middle', op: b });
          txt(c.x, c.y + T.ps * 2.25, pv6(pay[1]), { size: T.ps, weight: 800, c: C.tOrange, anchor: 'middle', op: b });
          out += K.ring(c.x, c.y, { r: 5, c: C.ink, w: 2.5, fill: C.paper, op: b });
        });
        // backward induction: the payoffs this node is replaced by (desktop only, under the node's label)
        if (!n && !ex && tb > 0.5) txt(sb.x, sb.y - 18, '= ' + pair6(s.back[i]), { size: 16, weight: 700, c: C.soft, anchor: 'middle', op: seg(tb, 0.5, 1) });
      });
      // the end the game reaches: ring around its payoffs
      var reach = function (i, j, col, op) {
        var sb = T.subs[i], c = sb.leaf ? sb : sb.kids[j];
        out += '<rect x="' + (c.x - (n ? 30 : 40)).toFixed(1) + '" y="' + (c.y + 4).toFixed(1) + '" width="' + (n ? 60 : 80) + '" height="' + (T.ps * 2.6).toFixed(1) + '" rx="10" fill="none" stroke="' + col + '" stroke-width="3" opacity="' + op.toFixed(3) + '"/>';
      };
      if (ex) reach(rep.a, f.ex.plan[rep.a], rep.spne ? C.green : C.ink, 1);
      else if (tp > 0) reach(s.aBR, s.bBR[s.aBR], C.green, tp);
      // keyboard cursor
      if (f.kbd && f.kc6 != null && !f.revealing) {
        var L = slots6(f), cc = L[Math.min(f.kc6, L.length - 1)], sb2 = T.subs[cc.who === 'a' ? cc.i : cc.k];
        var A = cc.who === 'a' ? T.root : sb2, B2 = cc.who === 'a' ? sb2 : sb2.kids[cc.j];
        out += K.pline(A.x, A.y, B2.x, B2.y, { c: PLUM, w: 16, op: 0.22 });
      }
      // status line under the tree, shrunk to fit
      var st = '', col = C.soft;
      if (f.predicting) {
        var nb = g.b.filter(function (v) { return v != null; }).length + (g.a != null ? 1 : 0);
        st = nb < 3 ? nb + ' of 3 branches picked' : 'All picked: press Reveal the answer'; col = nb < 3 ? C.soft : PLUM;
      } else if (ex) {
        st = rep.spne ? (n ? 'Subgame perfect' : 'Subgame perfect: every move is a best reply') : rep.nash ? (n ? 'Nash, but the threat is not credible' : 'A Nash equilibrium, but it rests on a threat that is not credible') :
          (n ? 'Not an equilibrium' : 'B\'s plan is not a best reply where the game ends up');
        col = rep.spne ? C.tGreen : rep.nash ? C.tRed : C.soft;
      } else if (tp > 0) {
        st = 'SPNE: ' + (G.kind === 'market' ? 'A ' + f.p.qa[s.aBR] + '; B ' + f.p.qb[s.bBR[0]] + ' if ' + f.p.qa[0] + ', ' + f.p.qb[s.bBR[1]] + ' if ' + f.p.qa[1] : G.acts[s.aBR]) + (n ? '' : '. Payoffs ' + pair6(s.pay));
        col = C.tGreen;
      }
      if (st) { var sz = n ? 16 : 19, fit = Math.max(12, Math.min(sz, sz * (S.W - 12) / Kit.tw(st, sz))); txt(S.W / 2, T.status, st, { size: fit, weight: 800, c: col, anchor: 'middle', op: ex ? 1 : f.predicting ? b : tp }); }
      D.add('over', out);
    },
    reveal: function () { return [['ghost', 0, 400], ['b', 300, 1300], ['a', 1700, 800], ['spne', 2500, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, G = s.G;
      var qb = function (j) { return j == null ? '' : 'q<sub>B</sub> = ' + p.qb[j]; };
      var rows = [
        ['B after q<sub>A</sub> = ' + p.qa[0], qb(g.b[0]), qb(s.bBR[0])],
        ['B after q<sub>A</sub> = ' + p.qa[1], qb(g.b[1]), qb(s.bBR[1])],
        ['A\'s output', g.a == null ? '' : 'q<sub>A</sub> = ' + p.qa[g.a], 'q<sub>A</sub> = ' + p.qa[s.aBR]]
      ];
      var sub0 = G.subs[0].pay, sub1 = G.subs[1].pay;
      var why = 'Start at the end. After ' + p.qa[0] + ', B compares ' + pv6(sub0[0][1]) + ' with ' + pv6(sub0[1][1]) + ' and produces <b>' + p.qb[s.bBR[0]] + '</b>; after ' + p.qa[1] + ', it compares ' +
        pv6(sub1[0][1]) + ' with ' + pv6(sub1[1][1]) + ' and produces <b>' + p.qb[s.bBR[1]] + '</b>. So A really chooses between ' + money(s.back[0][0]) + ' and ' + money(s.back[1][0]) + ', and produces <b>' + p.qa[s.aBR] +
        '</b>. SPNE: A ' + p.qa[s.aBR] + '; B plays "' + p.qb[s.bBR[0]] + ' if ' + p.qa[0] + ', ' + p.qb[s.bBR[1]] + ' if ' + p.qa[1] + '", payoffs ' + pair6(s.pay) + '.';
      if (s.empty.length) {
        var e = s.empty[0];
        why += ' The game has another Nash equilibrium: B plans ' + p.qb[e.plan[0]] + ' after ' + p.qa[0] + ' and ' + p.qb[e.plan[1]] + ' after ' + p.qa[1] + ', and A plays ' + p.qa[e.a] +
          '. It rests on B\'s threat to produce ' + p.qb[e.plan[e.bad[0]]] + ' after ' + p.qa[e.bad[0]] + ', which B would not carry out: backward induction drops it.';
      }
      return { rows: rows, why: why };
    },
    explore: {
      init: function (f) { f.ex.game = 'round'; f.ex.plan = f.sol.bBR.slice(); },
      hint: 'Tap B\'s branches to change B\'s plan (what it says it will do at each node). A replies to the plan; red dashes mark a threat B would not carry out. Or load the chapter\'s games.',
      controls: [{ kind: 'seg', label: 'Game', options: [['round', 'This round'], ['fig103', 'Textbook Fig 10.3'], ['entry', 'Textbook Fig 10.2 entry'], ['entry3', 'Entry, fight pays 3']],
        get: function (f) { return f.ex.game; },
        set: function (f, v) { f.ex.game = v; f.p = gameOf(f, v); f.resolve(); f.ex.plan = f.sol.bBR.slice(); } }],
      readout: function (f) {
        var s = f.sol, G = s.G, r = MT.reply(f.p, f.ex.plan), plan = f.ex.plan;
        var act = function (k, j) { return Kit.rich(G.subs[k].acts[j]); };
        var planTxt = G.subs.map(function (sb, k) { return sb.leaf ? null : act(k, plan[k]) + ' after ' + Kit.rich(G.acts[k]); }).filter(Boolean).join(', ');
        var head = '<b>' + esc(G.second) + '\'s plan:</b> ' + planTxt + '. <b>' + esc(G.first) + '</b> replies ' + Kit.rich(G.acts[r.a]) + ': payoffs ' + pair6(r.pay) + '.<br>';
        if (r.spne) return head + '<span class="good">Subgame perfect: B\'s plan is its best choice at every node, and A best-replies. This is what backward induction finds.</span>';
        var bad = r.bad.map(function (k) { return act(k, plan[k]) + ' after ' + Kit.rich(G.acts[k]); }).join(' and ');
        if (r.nash) return head + '<span class="bad">A Nash equilibrium, but not subgame perfect: it rests on ' + esc(G.second) + '\'s threat (' + bad + '), which it would not carry out if the moment came.</span>';
        return head + 'Not an equilibrium: ' + esc(G.second) + '\'s plan is not its best choice at the node the game reaches' + (r.bad.length ? ' (' + bad + ')' : '') + '.';
      }
    }
  };

  window.W10FIGS = [f101, f103, f106, f105, f104, f102];
})();
