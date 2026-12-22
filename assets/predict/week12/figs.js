/* Week 12 figures as predict-then-see specs on the shared kit (../kit/kit.js, README there).
 * Economics lives in models.js; verify.js checks every randomized draw.
 * Colors follow week12-viz.html: buyers' average offer E[WTP] blue, the peach owner's reservation price orange
 * (dashed), lemons-only (unraveled) region red, pooling region green; in 12.2 the high type blue, the low type
 * orange, the outside option grey (dashed), the separating band green. Plum always means "you". */
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp, seg = Kit.seg;
  var M = window.W12, PLUM = C.plum;

  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) side(D, x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, prio: 1 }, 'UL UR DL DR L R'); }
  // label beside a data point, tried in a fixed order of sides; pref is a string of R L UR UL DR DL
  function side(D, x, y, s, o, pref) {
    var S = D.S, px = S.x(x), py = S.y(y), d = (o && o.d) || 18, at = {
      R: { x: px + d, y: py + 6, anchor: 'start' }, L: { x: px - d, y: py + 6, anchor: 'end' },
      UR: { x: px + d * 0.6, y: py - d * 0.8, anchor: 'start' }, UL: { x: px - d * 0.6, y: py - d * 0.8, anchor: 'end' },
      DR: { x: px + d * 0.6, y: py + d + 12, anchor: 'start' }, DL: { x: px - d * 0.6, y: py + d + 12, anchor: 'end' } };
    var order = (pref || 'R L UR UL DR DL').split(' ');
    ['R', 'L', 'UR', 'UL', 'DR', 'DL'].forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
    return D.label(s, order.map(function (k) { return at[k]; }), Object.assign({ ring: 26, prio: 0 }, o || {}));
  }
  // is handle h (by test) being dragged or keyed right now? its tag then shows the number, so the static label hides
  function busy(f, test) { var d = f.drag; return !!((d && d.kind === 'handle' && test(d.h)) || (f.kbd && f._kh && test(f._kh))); }
  function cornerText(S, D, ytxt) {
    var fs = S.narrow ? 15 : 16;
    D.text(S.x0 - 10, S.y0 + 5.5, ytxt, { size: fs, weight: 500, c: C.soft, anchor: 'end', halo: false });
    D.text(S.x0, S.y0 + 25, '0', { size: fs, weight: 500, c: C.soft, anchor: 'middle', halo: false });
  }

  /* =====================================================================
     12.1  The market for lemons (has a film)
     ===================================================================== */
  var L = M.lemons;
  function kfmt(d) { return '$' + (d / 1000).toFixed(1) + 'k'; }
  // p* as a fraction when it is a simple one (2/3), else three decimals
  function psTxt(s) { return s.fd <= 6 ? s.fn + '/' + s.fd : num(s.ps, 3); }
  function psEq(s) { return s.fd <= 6 ? ' = ' + s.fn + '/' + s.fd : ' ≈ ' + num(s.ps, 3); }
  function pTxt(v) { return (+v).toFixed(2); }
  function eqTxt(p) { return num(p.WL) + ' + ' + num(p.WH - p.WL) + 'p'; }
  function isKnife(f) { return Math.abs(f.ex.p - f.sol.ps) < 1e-9; }
  var f121 = {
    key: 'f121', num: '12.1', book: 'Textbook Fig 12.1, Example 12.1', topic: 'The market for lemons', short: 'Lemons', model: L,
    axes: function (f) { var Y0 = f.dom.Y0; return { xtitle: 'Fraction of peaches p', ytitle: 'Dollars', zero: false, xfmt: function (v) { return num(v, 1); }, yfmt: function (v) { return kfmt(v + Y0); } }; },
    // the frame's y is dollars minus the frame bottom Y0: map back to dollars for tags and the hover readout
    coords: function (f, x, y, o) {
      var px = 'p = ' + pTxt(x), dy = money(Math.round((y + f.dom.Y0) / 10) * 10);
      return o.only === 'x' ? px : o.only === 'y' ? dy : px + ', ' + dy;
    },
    // hover: the point's p and dollars; in Explore also the buyers' average offer at that p (hidden in the question: it is the answer line)
    hover: { snap: { x: 0.01, y: 10 }, value: function (f, x) { return f.exploring ? 'buyers offer E[WTP] = ' + money(L.E(f.p, x)) : null; } },
    film: { name: 'fig121-lemons', label: 'Animation: the market for lemons', title: 'Watch first, 37 seconds',
      caption: 'Buyers cannot tell a peach from a lemon, so they pay at most the average value, E[WTP] = 1,200 + 1,200p. Peach owners need $2,000, so both types trade only when at least 2/3 of the cars are peaches; with half peaches the offer is $1,800, peaches exit, and the market unravels until only lemons trade. Then try one yourself.' },
    question: function (f) { return 'How many peaches does the market need to keep them for sale? And at p = ' + pTxt(f.p.p0) + ', what does a car sell for?'; },
    setup: function (f) {
      var p = f.p;
      return 'A <b>lemon</b> is worth ' + money(p.WL) + ' to a buyer; its owner sells for ' + money(p.vL) + '. A <b>peach</b> is worth ' + money(p.WH) + ' to a buyer; its owner needs <b class="c-orange">' + money(p.vH) +
        '</b> (the dashed line). Buyers cannot tell them apart, so they offer the average value of a car from the pool. p is the share of peaches.';
    },
    steps: [
      { kind: 'drag', label: 'Critical share p*', prompt: 'Slide the plum point along the dashed reservation-price line to the smallest share of peaches at which peach owners still sell (the critical share).',
        check: function (f) { return f.g.m1 ? (Math.abs(f.g.ps - L.start(f.dom).ps) > 0.005 ? true : 'Slide it along the line first.') : false; } },
      { kind: 'drag', label: function (f) { return 'Price at p = ' + pTxt(f.p.p0); },
        prompt: function (f) { return 'On the dotted line at p = ' + pTxt(f.p.p0) + ', drag the plum point up or down to the most a buyer will pay for a car that is actually for sale.'; },
        check: function (f) { return f.g.m2; } }
    ],
    kbdHint: 'Keyboard: left and right arrows slide the first point (Shift for bigger steps), Enter confirms. Then up and down arrows move the price point, Enter confirms. Space switches points.',
    initGuess: function (f) { var st = L.start(f.dom); return { ps: st.ps, m1: false, top: st.top, m2: false }; },
    handles: function (f, S) {
      var p = f.p, g = f.g, Y0 = f.dom.Y0, top = Y0 + f.dom.Y;
      if (f.predicting) {
        var hs = [{ x: g.ps, y: p.vH - Y0, c: PLUM, grip: 'h', step: 0, active: f.cur === 0, ps: true,
          tag: function (f) { return 'p* = ' + pTxt(f.g.ps); },
          hit: function (pt) { return Math.abs(pt.y - S.y(p.vH - Y0)) < 34 ? Math.abs(pt.x - S.x(g.ps)) : 1e9; },
          set: function (f, X) { f.g.ps = clamp(Math.round(X * 100) / 100, 0.01, 0.99); f.g.m1 = true; },
          key: function (f, dx, dy) { f.g.ps = clamp(Math.round((f.g.ps + 0.01 * (dx || dy)) * 100) / 100, 0.01, 0.99); f.g.m1 = true; } }];
        if (f.cur >= 1 || f.done[1]) hs.push({ x: p.p0, y: g.top - Y0, c: PLUM, grip: 'v', step: 1, active: f.cur === 1, price: true,
          tag: function (f) { return money(f.g.top) + ' at p = ' + pTxt(f.p.p0); },
          hit: function (pt) { return Math.abs(pt.x - S.x(p.p0)) < 34 ? Math.abs(pt.y - S.y(g.top - Y0)) : 1e9; },
          set: function (f, X, Y) { f.g.top = clamp(Math.round((Y + Y0) / 10) * 10, Y0, top); f.g.m2 = true; },
          key: function (f, dx, dy) { f.g.top = clamp(Math.round((f.g.top + 10 * (dy || dx)) / 10) * 10, Y0, top); f.g.m2 = true; } });
        return hs;
      }
      if (!f.exploring) return [];
      var x = f.ex.p;
      return [{ x: x, y: L.E(p, x) - Y0, c: C.ink, grip: 'h', active: true, offer: true,
        tag: function (f) { var k = isKnife(f); return (k ? 'p = p*' + psEq(f.sol) : 'p = ' + pTxt(f.ex.p)) + '\nbuyers offer ' + money(k ? f.p.vH : L.E(f.p, f.ex.p)); },
        set: function (f, X) { var v = clamp(Math.round(X * 100) / 100, 0, 1); if (Math.abs(X - f.sol.ps) < 0.008) v = f.sol.ps; f.ex.p = v; },
        key: function (f, dx, dy) {
          var d = dx || dy, cur = f.ex.p, ps = f.sol.ps, v = clamp(Math.round((cur + 0.01 * d) * 100) / 100, 0, 1);
          if (cur !== ps && (cur - ps) * (v - ps) <= 0) v = ps;   // stop on the knife-edge on the way past
          else if (cur === ps) v = clamp(d > 0 ? Math.ceil((ps + 1e-9) * 100) / 100 + (Math.abs(d) - 1) * 0.01 : Math.floor((ps - 1e-9) * 100) / 100 - (Math.abs(d) - 1) * 0.01, 0, 1);
          f.ex.p = v; f.ex.touched = true; f.resolve();
        } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, Y0 = f.dom.Y0, N = S.narrow;
      function y(d) { return d - Y0; }
      cornerText(S, D, kfmt(Y0));
      var zn = f.t('zones'), ln = f.t('line'), kn = f.t('ps'), of = f.t('offer'), ex = f.t('exit');
      // pooling / lemons-only regions
      if (zn > 0) {
        D.area([[0, 0], [s.ps, 0], [s.ps, S.Y], [0, S.Y]], { fill: C.red, fo: 0.09, op: zn });
        D.area([[s.ps, 0], [1, 0], [1, S.Y], [s.ps, S.Y]], { fill: C.green, fo: 0.12, op: zn });
        var lx = S.x(s.ps / 2), rx = S.x((s.ps + 1) / 2), ty = S.y1 + 22;
        D.label(N ? 'Lemons only' : 'Lemons only: peaches exit', [{ x: lx, y: ty, anchor: 'middle' }, { x: lx, y: ty + 26, anchor: 'middle' }], { c: C.tRed, op: zn, size: S.ss, weight: 700, prio: 0 });
        D.label(N ? 'Pooling' : 'Pooling: both trade', [{ x: rx, y: ty, anchor: 'middle' }, { x: rx, y: ty + 26, anchor: 'middle' }], { c: C.tGreen, op: zn, size: S.ss, weight: 700, prio: 0 });
      }
      // the peach owner's reservation price
      D.line(0, y(p.vH), 1, y(p.vH), { c: C.orange, w: 3.5, dash: '11 7', pr: b });
      if (b > 0.5) {
        var ry = S.y(y(p.vH)), rs = (N ? 'peach seller ' : 'peach owner\'s reservation price ') + money(p.vH);
        D.label(rs, [{ x: S.x1 - 6, y: ry + 26, anchor: 'end' }, { x: S.x1 - 6, y: ry - 12, anchor: 'end' }, { x: S.x0 + 10, y: ry + 26, anchor: 'start' }, { x: S.x0 + 10, y: ry - 12, anchor: 'start' }], { c: C.tOrange, size: S.ls, prio: 0, ring: 30 });
      }
      // the share of peaches the second question is about
      if (!(f.exploring && f.ex.touched)) {
        D.line(p.p0, 0, p.p0, S.Y, { c: C.soft, w: 2, dash: '3 6', pr: b, layer: 'under', reg: false });
        if (b > 0.5) D.label('p = ' + pTxt(p.p0), [{ x: S.x(p.p0) + 8, y: S.y1 - 6, anchor: 'start' }, { x: S.x(p.p0) - 8, y: S.y1 - 6, anchor: 'end' }], { c: C.soft, size: S.ss, prio: 0, fixed: true });
      }
      if (f.predicting) {
        if (g.m1) {
          D.drop(g.ps, y(p.vH), { c: PLUM, op: 0.55, y: false });
          if (!busy(f, function (h) { return h.ps; })) side(D, g.ps, y(p.vH), 'p* = ' + pTxt(g.ps), { c: PLUM, size: S.ls }, 'UR UL DR DL');
        }
        if (f.cur >= 1 || f.done[1]) { if (g.m2 && !busy(f, function (h) { return h.price; })) side(D, p.p0, y(g.top), money(g.top), { c: PLUM, size: S.ls, d: 22 }, 'L R'); }
        return;
      }
      // the buyers' average offer
      if (ln > 0) {
        D.line(0, y(p.WL), 1, y(p.WH), { c: C.blue, w: 5, pr: ln });
        D.dot(0, y(p.WL), { c: C.blue, r: 7, pr: ln, reg: false });
        D.dot(1, y(p.WH), { c: C.blue, r: 7, pr: seg(ln, 0.9, 1), reg: false });
      }
      if (ln > 0.9) {
        var fn = function (x) { return y(L.E(p, x)); }, lo = seg(ln, 0.9, 1);
        // spots along the line away from the p0 marker and the knife-edge
        var fr = (N ? [0.86, 0.78, 0.92, 0.3, 0.22, 0.14] : [0.3, 0.22, 0.4, 0.14, 0.5, 0.08, 0.86, 0.62, 0.74]).filter(function (v) { return Math.abs(v - p.p0) > 0.12 && Math.abs(v - s.ps) > 0.1; });
        D.curveLabel(N ? 'E[WTP]' : 'E[WTP] = ' + eqTxt(p), fn, fr, { c: C.tBlue, op: lo, pref: N ? 'below' : 'aboveOnly', d: 14, ring: 40 });
        // end values: named while the line draws in, then they give way to the zone names (they crowded them and the
        // unravelling labels on some draws); the setup text and the hover readout carry them. Phones never show them.
        var eo = lo * (1 - zn);
        if (!N && eo > 0.02) D.label((N ? 'lemons ' : 'all lemons ') + money(p.WL), [{ x: S.x(0) + 12, y: S.y(y(p.WL)) + 26, anchor: 'start' }, { x: S.x(0) + 12, y: S.y(y(p.WL)) - 14, anchor: 'start' }], { c: C.tBlue, op: eo, size: S.ss, ring: 30 });
        if (!N && eo > 0.02) D.label((N ? 'peaches ' : 'all peaches ') + money(p.WH), [{ x: S.x(1) - 14, y: S.y(y(p.WH)) + 30, anchor: 'end' }, { x: S.x(1) - 12, y: S.y(y(p.WH)) - 14, anchor: 'end' }], { c: C.tBlue, op: eo, size: S.ss, ring: 30 });
      }
      if (f.ghostOn()) {
        D.ghost(g.ps, y(p.vH), { op: f.gOp() }); youTag(f, D, g.ps, y(p.vH), 'your p*');
        if (g.m2) D.ghost(p.p0, y(g.top), { op: f.gOp() });
      }
      // the knife-edge
      if (kn > 0) {
        D.drop(s.ps, y(p.vH), { c: C.ink, w: 2.5, dash: '6 6', y: false, pr: kn, reg: false });   // unregistered so labels may cross it
        D.dot(s.ps, y(p.vH), { c: C.ink, r: 10, pr: kn });
        D.xval(s.ps, 'p*' + psEq(s), { c: C.ink, op: kn, anchor: (f.exploring && f.ex.touched ? s.ps > 0.5 : p.p0 > s.ps) ? 'end' : 'start', dx: (f.exploring && f.ex.touched ? s.ps > 0.5 : p.p0 > s.ps) ? -10 : 10 });
      }
      if (f.exploring && f.ex.touched) { exploreMarks(f, S, D, y); return; }
      // at p0: the average offer, then (if it falls short) the unravelling down to the lemon value
      if (of > 0) {
        var yo = lerp(Y0, s.E0, of);
        D.line(p.p0, 0, p.p0, y(yo), { c: C.blue, w: 3, dash: '6 5', reg: false });
        D.dot(p.p0, y(yo), { c: C.blue, r: 9 });
        if (of > 0.8) side(D, p.p0, y(s.E0), (N ? 'offer ' : 'average offer ') + money(s.E0), { c: C.tBlue, op: seg(of, 0.8, 1), d: 22 }, 'L UL R');
      }
      if (ex > 0) {
        if (!s.pool) {
          var ye = lerp(s.E0, p.WL, ex);
          if (ex < 1) D.arrow(p.p0, y(s.E0), p.p0, y(ye), { c: C.tRed, w: 3.5 });
          else D.arrow(p.p0, y(s.E0) - 0.0, p.p0, y(p.WL + 0.06 * (s.E0 - p.WL)), { c: C.tRed, w: 3.5 });
          D.dot(p.p0, y(p.WL), { c: C.ink, r: 10, pr: seg(ex, 0.7, 1) });
          side(D, p.p0, y(p.WL), N ? 'lemons: ' + money(p.WL) : 'peaches exit: lemons only, at most ' + money(p.WL), { c: C.tRed, op: seg(ex, 0.6, 1), d: 22 }, 'R DR L DL');
        } else {
          D.dot(p.p0, y(s.E0), { c: C.ink, r: 10, pr: ex });
          side(D, p.p0, y(s.E0), N ? 'both trade' : 'covers ' + money(p.vH) + ': both types trade', { c: C.tGreen, op: ex, d: 24 }, 'DR R UL L');
        }
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['line', 300, 1100], ['ps', 1350, 650], ['zones', 1850, 600], ['offer', 2450, 800], ['exit', 3350, 1000]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, pp = pTxt(p.p0);
      var why = 'Buyers cannot tell the cars apart, so they offer the average value: E[WTP] = p &times; ' + money(p.WH) + ' + (1 - p) &times; ' + money(p.WL) + ' = ' + eqTxt(p) +
        '. Peach owners sell only if that covers their ' + money(p.vH) + ' reservation price: ' + eqTxt(p).replace('p', 'p*') + ' = ' + num(p.vH) + ', so p* = ' + num(s.num) + '/' + num(s.den) + '<b>' + psEq(s) + '</b>. ';
      why += s.pool
        ? 'At p = ' + pp + ' the offer is ' + money(s.E0) + ', which covers ' + money(p.vH) + ', so both types trade at one price between ' + money(p.vH) + ' and <b>' + money(s.E0) + '</b> (pooling). Buyers who get a lemon overpay.'
        : 'At p = ' + pp + ' the offer is only ' + money(s.E0) + ', short of ' + money(p.vH) + ', so peach owners keep their cars. Buyers know every car left is a lemon and pay at most <b>' + money(p.WL) + '</b>: lemons trade between ' + money(p.vL) + ' and ' + money(p.WL) + ', and the ' + money(s.gainH) + ' gain on every peach is lost.';
      return {
        rows: [['Critical share p*', pTxt(g.ps), psTxt(s)], ['Most a buyer pays at p = ' + pp, g.m2 ? money(g.top) : '', money(s.top)], ['Outcome at p = ' + pp, '', s.pool ? 'pooling, both trade' : 'lemons only (unraveled)']],
        why: why
      };
    },
    explore: {
      init: function (f) { f.ex.p = f.p.p0; },
      hint: 'Drag the point along the blue line to change the share of peaches (it stops on p*), or step the peach owners\' reservation price. Left of p* peaches exit and the price falls to the lemon value.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'Peach owner\'s reservation price', get: function (f) { return f.p.vH; }, set: function (f, v) { f.p.vH = Math.round(v); },
          step: 100, min: f.p.WL + 100, max: f.p.WH - 100, fmt: money, dur: 350 }];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, x = f.ex.p, E = L.E(p, x), knife = isKnife(f);
        if (knife) return 'p = p*' + psEq(s) + ': buyers offer exactly <b>' + money(p.vH) + '</b>, the reservation price. Peach owners are just willing to sell; any fewer peaches and they leave.';
        if (E >= p.vH) return 'p = ' + pTxt(x) + ': buyers offer <b>' + money(E) + '</b>, which covers the <b>' + money(p.vH) + '</b> reservation price. <b class="c-green">Pooling</b>: both types trade at a price between ' + money(p.vH) + ' and ' + money(E) + '.';
        return 'p = ' + pTxt(x) + ': buyers offer <b>' + money(E) + '</b>, below the <b>' + money(p.vH) + '</b> reservation price. <b class="c-red">Lemons only</b>: peaches exit, and lemons trade between ' + money(p.vL) + ' and ' + money(p.WL) + '. Here p*' + psEq(s) + '.';
      }
    }
  };
  function exploreMarks(f, S, D, y) {
    var p = f.p, s = f.sol, x = f.ex.p, E = L.E(p, x), knife = isKnife(f), pool = knife || E >= p.vH, N = S.narrow;
    D.drop(x, y(E), { y: false });
    var on = busy(f, function (h) { return h.offer; });   // the knob's tag shows p and the offer while it moves
    // phones: no room for a pooled-offer label beside the knob without covering the reserve label; the readout and the tag carry it
    if (pool) { if (!on && !(N && !knife)) side(D, x, y(knife ? p.vH : E), (knife ? 'critical share: ' : 'offer ') + money(knife ? p.vH : E), { c: knife ? C.ink : C.tGreen, d: 24, size: S.ls }, 'L UL DR R'); }
    else {
      D.arrow(x, y(E), x, y(p.WL + 0.06 * (E - p.WL)), { c: C.tRed, w: 3.5 });
      D.dot(x, y(p.WL), { c: C.ink, r: 9 });
      if (!on) side(D, x, y(E), 'offer ' + money(E), { c: C.tBlue, d: 24 }, 'L UL R');
      side(D, x, y(p.WL), N ? 'lemons only' : 'peaches exit: ' + money(p.WL), { c: C.tRed, d: 22 }, 'R DR L DL');
    }
  }

  /* =====================================================================
     12.2  Spence signaling: the separating range
     ===================================================================== */
  var SP = M.spence;
  function kv(v) { return (v < 0 ? '-$' : '$') + num(Math.abs(v), 1) + 'k'; }
  function cost(c) { return c === 1 ? 's' : num(c, 1) + 's'; }
  function edgeHandle(f, S, x, set, step, act) {
    var ky = 0.16 * f.dom.Y;
    return { x: x, y: ky, c: PLUM, grip: 'h', step: step, active: act, edge: step + 1, tag: 's* = ' + num(x),
      hit: function (pt) { return pt.y > S.y1 - 10 && pt.y < S.y0 + 10 ? Math.abs(pt.x - S.x(x)) : 1e9; },
      set: function (f, X) { set(f, clamp(Math.round(X), 0, f.dom.X)); },
      key: function (f, dx, dy) { set(f, clamp(Math.round(x + (dx || dy)), 0, f.dom.X)); } };
  }
  function edgeLabel(D, S, x, s, c, op, right) {
    var px = S.x(x), y = S.y1 + 18;
    D.label(s, right ? [{ x: px + 10, y: y, anchor: 'start' }, { x: px - 10, y: y, anchor: 'end' }] : [{ x: px - 10, y: y, anchor: 'end' }, { x: px + 10, y: y, anchor: 'start' }], { c: c, op: op, size: S.ls, prio: 0, ring: 40 });
  }
  var f122 = {
    key: 'f122', num: '12.2', book: 'Textbook Fig 12.3', topic: 'Spence signaling', short: 'Spence signaling', model: SP,
    axes: { xtitle: 'Education required, s* (years)', ytitle: 'Net pay ($000)', yfmt: function (v) { return '$' + num(v) + 'k'; } },
    coords: function (f, x, y, o) { var sx = 's* = ' + num(Math.round(x)); return o.only === 'x' ? sx : o.only === 'y' ? kv(Math.round(y)) : sx + ', ' + kv(Math.round(y)); },
    // hover: in Explore also what each type nets with education s* (in the question these lines are hidden: they give the edges away)
    hover: { snap: 1, value: function (f, x) { return f.exploring ? 'high nets ' + kv(SP.high(f.p, x)) + ', low ' + kv(SP.low(f.p, x)) : null; } },
    question: 'Which education thresholds s* separate the two types?',
    setup: function (f) {
      var p = f.p;
      return 'An employer pays <b>' + kv(p.yH) + '</b> to anyone with at least s* years of education and <b>' + kv(p.yL) + '</b> otherwise. A year of education costs the high type ' + kv(p.a) + ' and the low type ' + kv(p.b) + ': <b class="c-blue">c<sub>H</sub> = ' + cost(p.a) +
        '</b> and <b class="c-orange">c<sub>L</sub> = ' + cost(p.b) + '</b> ($000). Education adds nothing to anyone\'s productivity. A threshold separates the types when the high type gets the education and the low type does not.';
    },
    steps: [
      { kind: 'drag', label: 'Left edge of the range', prompt: 'Drag the plum line to the smallest s* at which the low type no longer fakes the education.',
        check: function (f) { return f.g.m1 ? (f.g.lo !== SP.start(f.dom).lo ? true : 'Drag it to a new spot first.') : false; } },
      { kind: 'drag', label: 'Right edge of the range', prompt: 'Now drag the second plum line to the largest s* the high type will still pay for.',
        check: function (f) { return f.g.m2 ? (f.g.hi !== SP.start(f.dom).hi ? true : 'Drag it to a new spot first.') : false; } }
    ],
    kbdHint: 'Keyboard: left and right arrows move the highlighted line (Shift for 5), Enter confirms. Space switches lines.',
    initGuess: function (f) { var st = SP.start(f.dom); return { lo: st.lo, m1: false, hi: st.hi, m2: false }; },
    handles: function (f, S) {
      var g = f.g;
      if (f.predicting) {
        var hs = [edgeHandle(f, S, g.lo, function (f, v) { f.g.lo = v; f.g.m1 = true; }, 0, f.cur === 0)];
        if (f.cur >= 1 || f.done[1]) hs.push(edgeHandle(f, S, g.hi, function (f, v) { f.g.hi = v; f.g.m2 = true; }, 1, f.cur === 1));
        return hs;
      }
      if (!f.exploring) return [];
      var x = f.ex.s;
      return [{ x: x, y: 0.05 * f.dom.Y, c: C.ink, grip: 'h', active: true, tag: 's* = ' + num(x),
        hit: function (pt) { return pt.y > S.y1 - 10 && pt.y < S.y0 + 10 ? Math.abs(pt.x - S.x(x)) : 1e9; },
        set: function (f, X) { f.ex.s = clamp(Math.round(X), 0, f.dom.X); },
        key: function (f, dx, dy) { f.ex.s = clamp(Math.round(f.ex.s + (dx || dy)), 0, f.dom.X); f.ex.touched = true; f.resolve(); } }];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, b = f.base(), g = f.g, N = S.narrow;
      var th = f.t('high'), he = f.t('hiEdge'), tl = f.t('low'), le = f.t('loEdge'), bd = f.t('band');
      // the separating band
      if (bd > 0 && s.hi > s.lo) {
        D.area([[s.lo, 0], [s.hi, 0], [s.hi, S.Y], [s.lo, S.Y]], { fill: C.green, fo: 0.14, op: bd });
      }
      // the wage with the diploma and the outside option
      D.line(0, p.yH, S.X, p.yH, { c: C.soft, w: 2, dash: '2 6', pr: b, layer: 'under', reg: false });
      D.line(0, p.yL, S.X, p.yL, { c: C.grey, w: 3.5, dash: '10 7', pr: b });
      if (b > 0.5) {
        D.label((N ? 'diploma pays ' : 'diploma wage ') + kv(p.yH), [{ x: S.x1 - 6, y: S.y(p.yH) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.yH) + 24, anchor: 'end' }], { c: C.soft, size: S.ss });
        D.label((N ? 'outside option ' : 'no diploma: outside option ') + kv(p.yL), [{ x: S.x1 - 6, y: S.y(p.yL) + 24, anchor: 'end' }, { x: S.x1 - 6, y: S.y(p.yL) - 10, anchor: 'end' }], { c: C.soft, size: S.ls, prio: 0, ring: 30 });
      }
      if (f.predicting) {
        var both = f.cur >= 1 || f.done[1];
        if (both) D.area([[Math.min(g.lo, g.hi), 0], [Math.max(g.lo, g.hi), 0], [Math.max(g.lo, g.hi), S.Y], [Math.min(g.lo, g.hi), S.Y]], { fill: PLUM, fo: 0.12 });
        D.line(g.lo, 0, g.lo, S.Y, { c: PLUM, w: 3.5, layer: 'over', reg: false });
        if (g.m1 && !busy(f, function (h) { return h.edge === 1; })) edgeLabel(D, S, g.lo, 's* = ' + num(g.lo), PLUM, 1, g.lo > (both ? g.hi : -1));
        if (both) {
          D.line(g.hi, 0, g.hi, S.Y, { c: PLUM, w: 3.5, layer: 'over', reg: false });
          if (g.m2 && !busy(f, function (h) { return h.edge === 2; })) edgeLabel(D, S, g.hi, 's* = ' + num(g.hi), PLUM, 1, g.hi >= g.lo);
        }
        return;
      }
      var hiEnd = Math.min(S.X, p.yH / p.a), loEnd = Math.min(S.X, p.yH / p.b);
      if (th > 0) {
        D.line(0, p.yH, lerp(0, hiEnd, th), p.yH - p.a * lerp(0, hiEnd, th), { c: C.blue, w: 5 });
        if (th > 0.9) D.curveLabel(N ? 'High: ' + num(p.yH) + ' - ' + cost(p.a) : 'High type: ' + num(p.yH) + ' - ' + cost(p.a), function (x) { return SP.high(p, x); }, [0.82, 0.7, 0.9, 0.6, 0.5, 0.95], { c: C.tBlue, op: seg(th, 0.9, 1), ring: 40 });
      }
      if (tl > 0) {
        D.line(0, p.yH, lerp(0, loEnd, tl), p.yH - p.b * lerp(0, loEnd, tl), { c: C.orange, w: 5 });
        if (tl > 0.9) {
          // left of the steep line first (the open triangle under it), then along it
          var lc = [0.82, 0.72, 0.9, 0.62].map(function (t) { var x = t * loEnd; return { x: S.x(x) - 14, y: S.y(SP.low(p, x)) + 6, anchor: 'end' }; });
          D.label((N ? 'Low, faking: ' : 'Low type, faking: ') + num(p.yH) + ' - ' + cost(p.b), lc.concat(D.along(function (x) { return SP.low(p, x); }, [0.45, 0.6, 0.3, 0.75].map(function (t) { return t * loEnd; }), 12)), { c: C.tOrange, op: seg(tl, 0.9, 1), size: S.fs, ring: 40 });
        }
      }
      if (f.ghostOn()) {
        [g.lo, g.hi].forEach(function (x, i) {
          D.line(x, 0, x, S.Y, { c: PLUM, w: 3, dash: '5 6', op: f.gOp(), layer: 'over', reg: false });
          D.ghost(x, 0.16 * f.dom.Y, { op: f.gOp() });
          if (!i) youTag(f, D, x, 0.16 * f.dom.Y);
        });
      }
      if (bd > 0) {
        var cx = S.x((s.lo + s.hi) / 2), bl = s.hi - s.lo < 1e-9 ? 'no separating range' : (N ? 'separates: ' : 'separating range: ') + num(s.lo, 1) + ' to ' + num(s.hi, 1);
        D.label(bl, [{ x: cx, y: S.y1 + 18, anchor: 'middle' }, { x: cx, y: S.y1 + 44, anchor: 'middle' }], { c: s.hi > s.lo ? C.tGreen : C.tRed, op: bd, size: S.ls, weight: 700, prio: 0 });
      }
      if (f.exploring && f.ex.touched) { spenceExplore(f, S, D); return; }
      if (he > 0) {
        D.line(s.hi, 0, s.hi, S.Y, { c: C.green, w: 3, pr: he, layer: 'over', reg: false });
        D.dot(s.hi, p.yL, { c: C.blue, r: 10, pr: he });
        
      }
      if (le > 0) {
        D.line(s.lo, 0, s.lo, S.Y, { c: C.green, w: 3, pr: le, layer: 'over', reg: false });
        D.dot(s.lo, p.yL, { c: C.orange, r: 10, pr: le });
        
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['high', 300, 900], ['hiEdge', 1150, 600], ['low', 1700, 900], ['loEdge', 2550, 600], ['band', 3100, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, yH = num(p.yH), yL = num(p.yL);
      return {
        rows: [['Left edge: lowest s*', num(g.lo), num(s.lo)], ['Right edge: highest s*', num(g.hi), num(s.hi)], ['High type nets at s* = ' + num(s.lo), '', kv(s.hiLo)]],
        why: 'The low type fakes the education only if ' + yH + ' - ' + cost(p.b) + '* &gt; ' + yL + ', so it stays out once ' + cost(p.b) + '* &ge; ' + num(s.gap) + ': <b>s* &ge; ' + num(s.lo) + '</b>. The high type still signals while ' + yH + ' - ' + cost(p.a) + '* &ge; ' + yL + ': <b>s* &le; ' + num(s.hi) +
          '</b>. In between, only the high type pays for it, because education is cheaper for that type (single crossing). It adds no output, so every unit of s is waste, and the least-cost threshold s* = ' + num(s.lo) + ' separates the types with the least of it.'
      };
    },
    explore: {
      init: function (f) { f.ex.s = f.sol.lo; },
      hint: 'Drag the threshold line, or change how costly education is for the low type. The green band is every threshold that separates.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'Low type\'s cost c_L', get: function (f) { return f.p.b; }, set: function (f, v) { f.p.b = Math.round(v / 5) * 5; },
          step: 5, min: f.p.a, max: Math.max(60, 4 * f.p.a), fmt: function (v) { return cost(Math.round(v / 5) * 5); }, dur: 350 }];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, t = f.ex.s, hv = SP.high(p, t), lv = SP.low(p, t), yL = kv(p.yL);
        var head = 'At s* = ' + num(t) + ': the high type nets <b>' + kv(hv) + '</b>; the low type would net <b>' + kv(lv) + '</b> by faking it; the outside option is <b>' + yL + '</b>. ';
        if (p.b <= p.a) return head + '<b class="c-red">No separation.</b> With equal costs, any threshold the high type will pay for, the low type will too: single crossing fails.';
        if (lv > p.yL) return head + '<b class="c-red">Too low</b>: the low type copies the high type, so the diploma tells the employer nothing.';
        if (hv < p.yL) return head + '<b class="c-red">Too high</b>: even the high type skips the education. Nobody signals.';
        return head + '<b class="c-green">Separates</b>: only the high type gets it. ' + (t === s.lo ? 'This is the least-cost threshold.' : 'Anything above ' + num(s.lo, 1) + ' is extra waste.') + ' Range now ' + num(s.lo, 1) + ' to ' + num(s.hi, 1) + '.';
      }
    }
  };
  function spenceExplore(f, S, D) {
    var p = f.p, s = f.sol, t = f.ex.s, hv = SP.high(p, t), lv = SP.low(p, t);
    if (s.hi > s.lo) [s.lo, s.hi].forEach(function (x) { D.line(x, 0, x, S.Y, { c: C.green, w: 2.5, layer: 'under', reg: false }); });
    D.line(t, 0, t, S.Y, { c: C.ink, w: 2.5, dash: '4 5', layer: 'over', reg: false });
    if (hv >= 0) { D.dot(t, hv, { c: C.blue, r: 9 }); side(D, t, hv, kv(hv), { c: C.tBlue, size: S.ls }, 'UR R UL L'); }
    if (lv >= 0) { D.dot(t, lv, { c: C.orange, r: 9 }); side(D, t, lv, kv(lv), { c: C.tOrange, size: S.ls }, 'R DR L DL'); }
  }

  /* =====================================================================
     12.3  Moral hazard: steeper pay, more effort (chapter Fig 12.4, Table 12.1)
     ===================================================================== */
  var AG = M.agent;
  function mm(v) { return (v < 0 ? '-' : '') + num(Math.abs(v), 3); }
  function betaTxt(b) { return b === 0.5 ? '1/2' : b === 0.25 ? '1/4' : b === 0.75 ? '3/4' : num(b, 3); }
  // a marker that slides along contract line i (x = profit only)
  function lineHandle(f, S, i, get, setv, o) {
    var c = f.sol.S[i], Y0 = f.dom.Y0, x = get(), yv = c.w0 + c.beta * x - Y0;
    return { x: x, y: yv, c: PLUM, grip: 'h', step: o.step, active: o.active, id: o.id,
      hit: function (pt) { return Math.abs(pt.y - S.y(yv)) < 34 ? Math.abs(pt.x - S.x(x)) : 1e9; },
      set: function (f, X) { setv(f, clamp(Math.round(X), 0, f.dom.X)); },
      key: function (f, dx, dy) { setv(f, clamp(Math.round(get() + (dx || dy)), 0, f.dom.X)); },
      tag: o.tag };
  }
  var f123 = {
    key: 'f123', num: '12.3', book: 'Textbook Fig 12.4, Table 12.1', topic: 'Moral hazard: pay and effort', short: 'Moral hazard', model: AG,
    axes: function (f) { var Y0 = f.dom.Y0; return { xtitle: 'Profit π ($ millions)', ytitle: 'CEO pay w ($ millions)', zero: false, yfmt: function (v) { return num(v + Y0); } }; },
    coords: function (f, x, y, o) { var Y0 = f.dom.Y0; return o.only === 'x' ? 'π = ' + num(Math.round(x)) : o.only === 'y' ? 'w = ' + num(Math.round(y + Y0)) : 'π = ' + num(Math.round(x)) + ', w = ' + num(Math.round(y + Y0)); },
    question: 'How hard does the CEO work under each pay scheme, and which one do the shareholders pick?',
    setup: function (f) {
      var p = f.p, s = f.sol;
      return 'Shareholders cannot see the CEO&rsquo;s effort e, only profit <b>π = ' + p.k + 'e</b>. Effort costs her <b>' + (p.m === 1 ? '' : p.m) + 'e²</b>, and she needs at least <b>' + p.U + '</b> (her outside option) to sign. ' +
        'Pay is <b>w = w<sub>0</sub> + βπ</b>, with each salary set so she just gets ' + p.U + ': <b>S1 flat, w = ' + mm(s.S[0].w0) + '</b>; <b class="c-blue">S2 half the profit, w = ' + mm(s.S[1].w0) + ' + 0.5π</b>; ' +
        '<b class="c-orange">S3 all of it, w = ' + mm(s.S[2].w0) + ' + π</b> (a franchise fee). Money is in $ millions.';
    },
    steps: [
      { kind: 'drag', label: 'Where S2 leads', prompt: 'Slide the plum point along the blue S2 line to the profit the CEO will produce under it.',
        check: function (f) { return f.g.ma ? true : 'Slide the point along the blue line first.'; } },
      { kind: 'drag', label: 'Where S3 leads', prompt: 'Now slide the second point along the orange S3 line to the profit under the franchise.',
        check: function (f) { return f.g.mb ? true : 'Slide the point along the orange line first.'; } }
    ],
    kbdHint: 'Keyboard: left and right arrows slide the highlighted point along its line (Shift for bigger steps), Enter confirms. Space switches points.',
    hover: { snap: 1, value: function (f, x) { var s = f.sol; return 'S2 pays ' + mm(s.S[1].w0 + 0.5 * x) + ', S3 pays ' + mm(s.S[2].w0 + x); } },
    initGuess: function (f) { var st = AG.start(f.dom); return { a: st.a, ma: false, b: st.b, mb: false }; },
    handles: function (f, S) {
      var g = f.g;
      if (f.predicting) {
        var hs = [lineHandle(f, S, 1, function () { return g.a; }, function (f, v) { f.g.a = v; f.g.ma = true; }, { step: 0, active: f.cur === 0, id: 'a', tag: function (f) { return 'S2: π = ' + num(f.g.a); } })];
        if (f.cur >= 1 || f.done[1]) hs.push(lineHandle(f, S, 2, function () { return g.b; }, function (f, v) { f.g.b = v; f.g.mb = true; }, { step: 1, active: f.cur === 1, id: 'b', tag: function (f) { return 'S3: π = ' + num(f.g.b); } }));
        return hs;
      }
      return [];
    },
    render: function (f, S, D) {
      var p = f.p, s = f.sol, g = f.g, b = f.base(), Y0 = f.dom.Y0, N = S.narrow, X = S.X;
      function y(v) { return v - Y0; }
      cornerText(S, D, num(Y0));
      var t1 = f.t('s1'), t2 = f.t('s2'), t3 = f.t('s3'), tf = f.t('fee');
      var ex = f.exploring, dim = ex ? 0.35 : 1;
      // pay = 0 reference
      if (Y0 < 0) D.line(0, y(0), X, y(0), { c: C.line, w: 2, layer: 'under', reg: false });
      var cols = [C.soft, C.blue, C.orange], tcols = [C.soft, C.tBlue, C.tOrange];
      s.S.forEach(function (c, i) {
        var x1 = X, y1 = c.w0 + c.beta * x1;
        if (y1 > Y0 + S.Y) { x1 = (Y0 + S.Y - c.w0) / c.beta; y1 = Y0 + S.Y; }
        D.line(0, y(c.w0), x1, y(y1), { c: cols[i], w: i ? 5 : 4, pr: b, op: dim });
      });
      if (b > 0.85) {
        var nm = N ? ['S1', 'S2', 'S3'] : ['S1: w = ' + mm(s.S[0].w0), 'S2: w = ' + mm(s.S[1].w0) + ' + 0.5π', 'S3: w = ' + mm(s.S[2].w0) + ' + π'];
        D.label(nm[0], [{ x: S.x1 - 6, y: S.y(y(s.S[0].w0)) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(y(s.S[0].w0)) + 24, anchor: 'end' }], { c: tcols[0], size: S.ls, op: dim, prio: 0 });
        D.curveLabel(nm[1], function (x) { return y(s.S[1].w0 + 0.5 * x); }, [0.9, 0.8, 0.95, 0.7], { c: tcols[1], pref: 'below', op: dim });
        D.curveLabel(nm[2], function (x) { return y(s.S[2].w0 + x); }, [0.3, 0.22, 0.38, 0.15], { c: tcols[2], pref: 'below', op: dim });
      }
      if (f.predicting) {
        if (g.ma && !busy(f, function (h) { return h.id === 'a'; })) side(D, g.a, y(s.S[1].w0 + 0.5 * g.a), 'π = ' + num(g.a), { c: PLUM, size: S.ls }, 'UL UR L R');
        if ((f.cur >= 1 || f.done[1]) && g.mb && !busy(f, function (h) { return h.id === 'b'; })) side(D, g.b, y(s.S[2].w0 + g.b), 'π = ' + num(g.b), { c: PLUM, size: S.ls }, 'UL L UR R');
        return;
      }
      if (f.ghostOn()) {
        D.ghost(g.a, y(s.S[1].w0 + 0.5 * g.a), { op: f.gOp() }); D.ghost(g.b, y(s.S[2].w0 + g.b), { op: f.gOp() });
        youTag(f, D, g.a, y(s.S[1].w0 + 0.5 * g.a));
      }
      if (ex) {
        s.S.forEach(function (c, i) { D.dot(c.profit, y(c.pay), { c: cols[i], r: 7, op: 0.45, reg: false }); });
        agentExplore(f, S, D, y); return;
      }
      // where each contract leads
      [t1, t2, t3].forEach(function (t, i) {
        if (t <= 0) return;
        var c = s.S[i];
        D.drop(c.profit, y(c.pay), { op: t, y: false });
        D.dot(c.profit, y(c.pay), { c: cols[i], r: 10, pr: t });
        if (t > 0.8) side(D, c.profit, y(c.pay), 'e = ' + num(c.e, 2) + (N ? '' : ', π = ' + num(c.profit)), { c: tcols[i], op: seg(t, 0.8, 1), size: S.ls, d: 20 }, i === 0 ? 'UR R DR' : i === 1 ? 'UL L DR R' : 'L UL DL');
      });
      if (tf > 0 && s.S[2].w0 < 0) {
        D.dot(0, y(s.S[2].w0), { c: C.orange, r: 7, pr: tf, reg: false });
        side(D, 0, y(s.S[2].w0), 'franchise fee ' + num(-s.S[2].w0), { c: C.tOrange, op: tf, size: S.ss, d: 16 }, 'R UR DR');
      }
    },
    reveal: function () { return [['ghost', 0, 400], ['s1', 300, 600], ['s2', 900, 800], ['s3', 1700, 800], ['fee', 2500, 600]]; },
    verdict: function (f) {
      var p = f.p, s = f.sol, g = f.g, S2 = s.S[1], S3 = s.S[2];
      return {
        rows: [['Profit under S2', num(g.a), num(S2.profit)], ['Profit under S3', num(g.b), num(S3.profit)], ['Shareholders keep: S1 / S2 / S3', '', mm(s.S[0].keep) + ' / ' + mm(S2.keep) + ' / ' + mm(S3.keep)]],
        why: 'The CEO maximizes w<sub>0</sub> + β(' + p.k + 'e) - ' + (p.m === 1 ? '' : p.m) + 'e², so ' + p.k + 'β = ' + 2 * p.m + 'e and <b>e = ' + num(p.k / (2 * p.m), 3) + 'β</b>: effort depends only on her share of profit, never on the salary. ' +
          'A flat salary buys no effort (e = 0). Half the profit gives e = ' + num(S2.e, 2) + ' and profit <b>' + num(S2.profit) + '</b>; all of it gives the first-best e = ' + num(S3.e, 2) + ' and profit <b>' + num(S3.profit) + '</b>. ' +
          'Each salary just meets her outside option of ' + p.U + ', so the shareholders keep what is left: ' + mm(s.S[0].keep) + ', ' + mm(S2.keep) + ' and <b>' + mm(S3.keep) + '</b>. With a risk-neutral CEO and no luck, the franchise S3 is best: she pays a fee of ' + mm(-S3.w0) + ' and keeps every dollar of profit.'
      };
    },
    explore: {
      init: function (f) { f.ex.beta = 0.5; f.ex.luck = 'no'; },
      hint: 'Pick any profit share β (the salary moves to keep her at her outside option) and add luck to see the trade-off between incentives and insurance.',
      controls: function (f) {
        return [{ kind: 'stepper', label: 'Profit share β', get: function (f) { return f.ex.beta; }, set: function (f, v) { f.ex.beta = clamp(Math.round(v * 4) / 4, 0, 1); },
          step: 0.25, min: 0, max: 1, fmt: function (v) { return num(Math.round(v * 4) / 4, 2); }, dur: 350 },
          { kind: 'seg', label: 'Profit', options: [['no', 'No luck'], ['luck', 'With luck']], get: function (f) { return f.ex.luck; }, set: function (f, v) { f.ex.luck = v; } }];
      },
      readout: function (f) {
        var p = f.p, s = f.sol, luck = f.ex.luck === 'luck', c = AG.at(p, f.ex.beta, luck);
        var head = 'β = <b>' + num(c.beta, 2) + '</b>: effort ' + num(c.e, 3) + ', expected profit ' + num(c.profit, 3) + ', effort cost ' + num(c.cost, 3) + (luck ? ', risk premium ' + num(c.rp, 3) : '') +
          '. Salary w<sub>0</sub> = ' + mm(c.w0) + ', so the shareholders keep <b>' + mm(c.keep) + '</b>. ';
        return head + (luck ? 'With luck (r&sigma;² = ' + num(p.rv) + ') the best share is <b>β* = ' + betaTxt(s.betaLuck) + '</b>, keeping ' + mm(s.keepLuck) + ': more pay riding on profit buys effort but loads risk onto her, and she must be paid for it.'
          : 'Without luck the best share is <b>β* = 1</b> (the franchise), keeping ' + mm(s.keepBest) + '.');
      }
    }
  };
  function agentExplore(f, S, D, y) {
    var p = f.p, luck = f.ex.luck === 'luck', c = AG.at(p, f.ex.beta, luck), X = S.X, Y0 = f.dom.Y0;
    var x1 = X, y1 = c.w0 + c.beta * x1;
    if (y1 > Y0 + S.Y) { x1 = (Y0 + S.Y - c.w0) / c.beta; y1 = Y0 + S.Y; }
    D.line(0, y(c.w0), x1, y(y1), { c: C.ink, w: 4 });
    D.drop(c.profit, y(c.pay), { y: false });
    D.dot(c.profit, y(c.pay), { c: C.ink, r: 10 });
    side(D, c.profit, y(c.pay), 'e = ' + num(c.e, 3) + ', keep ' + mm(c.keep), { c: C.ink, size: S.ls, d: 24 }, 'UL L DR DL R');
  }

  window.W12FIGS = [f121, f122, f123];
})();
