/* ============================================================================
 * Draw It: exam-style "draw this on the graph" drills, built on the shared
 * predict-then-see kit (assets/predict/kit/kit.js, README there). The kit is
 * not modified: every task is an ordinary kit spec, and whatever the kit does
 * not do (tap a region, shift a whole curve) is done inside the spec.
 *
 * Files
 *   draw-it.html                 the page (?w=N picks the week)
 *   assets/features/draw/draw.js this file: helpers for task specs + the page logic
 *   assets/features/draw/weekN.js one week's tasks: DrawIt.week(N, { tasks: [...] })
 *   assets/features/draw/draw.css page styles (switcher, session line)
 *
 * The on/off switch is FEATURES.draw in assets/features/features.js; the weeks
 * listed there are the weeks this page offers.
 * ==========================================================================*/
(function () {
  'use strict';
  var C = Kit.C, num = Kit.num, money = Kit.money, clamp = Kit.clamp, lerp = Kit.lerp;
  var PLUM = C.plum;

  /* ---------- small numeric helpers ---------- */
  function ri(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function snap(v, s) { return Math.round(v / s) * s; }
  function r6(v) { return +(+v).toFixed(6); }
  function shuffle(a, rng) { a = a.slice(); rng = rng || Math.random; for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ---------- straight lines P = a + bQ ---------- */
  function line(a, b) { return { a: a, b: b }; }
  function at(l, q) { return l.a + l.b * q; }
  function qAt(l, P) { return (P - l.a) / l.b; }
  function meet(l1, l2) { var q = (l2.a - l1.a) / (l1.b - l2.b); return { q: q, P: at(l1, q) }; }
  function up(l, off) { return { a: l.a + off, b: l.b }; }
  // horizontal shift of a line moved up by off: positive = right
  function hShift(l, off) { return -off / l.b; }

  /* ---------- geometry ---------- */
  function inPoly(x, y, pts) {
    var ins = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) ins = !ins;
    }
    return ins;
  }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  // pixel distance from a data point to a data polygon (0 inside)
  function polyDistPx(S, x, y, pts) {
    if (inPoly(x, y, pts)) return 0;
    var px = S.x(x), py = S.y(y), d = Infinity;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(px, py, S.x(pts[j][0]), S.y(pts[j][1]), S.x(pts[i][0]), S.y(pts[i][1])));
    return d;
  }
  // distance between two data points in pixels of a 560px-wide plot (the desktop size), so a score means the
  // same thing on a phone, where the plot is smaller (tap tolerance for regions stays in real pixels)
  function pxDist(S, x1, y1, x2, y2) { return Math.hypot(S.x(x1) - S.x(x2), S.y(y1) - S.y(y2)) * 560 / Math.max(200, S.x1 - S.x0); }
  // pixel distance from a data point to a line P = a + bQ (over the frame)
  function lineDistPx(S, x, y, l) { return segDist(S.x(x), S.y(y), S.x(0), S.y(l.a), S.x(S.X), S.y(at(l, S.X))); }
  function box(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function centroid(pts) { var x = 0, y = 0; pts.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; }

  /* ---------- scoring ---------- */
  // 1 within `full` px, 0 at `zero` px
  function pxScore(d, full, zero) { return Kit.Score.lin(d, full == null ? 14 : full, zero == null ? 70 : zero); }
  // relative error score: full within `full` (0.1 = 10%), zero at `zero`
  function relScore(g, t, full, zero) { var e = Math.abs(g - t) / Math.max(Math.abs(t), 1e-9); return Kit.Score.lin(e, full == null ? 0.1 : full, zero == null ? 0.6 : zero); }

  /* ---------- drawing helpers (data space, through the kit's Pen D) ---------- */
  function drawLine(D, S, l, o) { return D.line(0, l.a, S.X, at(l, S.X), o); }
  function nameLine(D, S, s, l, fracs, o) {
    o = o || {};
    return D.label(s, D.along(function (q) { return at(l, q); }, fracs.map(function (t) { return t * S.X; }), o.d || 12, o.pref), Object.assign({ size: S.fs }, o));
  }
  // label at the right end of a horizontal line at height y
  function nameH(D, S, s, y, o) {
    return D.label(s, [{ x: S.x1 - 6, y: S.y(y) - 10, anchor: 'end' }, { x: S.x1 - 6, y: S.y(y) + 26, anchor: 'end' }, { x: S.x1 - 80, y: S.y(y) - 10, anchor: 'end' }], Object.assign({ size: S.fs, prio: 0 }, o || {}));
  }
  // centred label in a region if it fits, else nearby
  function inArea(D, S, s, cx, cy, o) {
    o = o || {}; var size = o.size || S.ss, px = S.x(cx), py = S.y(cy) + size * 0.35;
    D.label(s, [{ x: px, y: py, anchor: 'middle' }, { x: px, y: py - size - 4, anchor: 'middle' }, { x: px, y: py + size + 4, anchor: 'middle' }].concat(D.around(cx, cy, 30)), Object.assign({ prio: 0, ring: 90, size: size }, o));
  }
  function youTag(f, D, x, y, s) { if (f.ghostOn() && f.gOp() > 0.5) D.near(x, y, s || 'you', { c: PLUM, size: D.S.ss, op: 0.85, ring: 70 }); }

  /* ---------- a knob that moves a whole straight line in parallel ----------
   * f.g[key] = { off, x, moved }: the copy of line l moved up by `off` passes through the knob.
   * o: { step, snap (of the offset), lo, hi (x range of the knob), others: [keys reset when this one moves], minMove } */
  function shiftState(f, key, x0) { return f.g[key] || (f.g[key] = { off: 0, x: x0, moved: false }); }
  function shiftKnob(f, key, l, o) {
    o = o || {};
    var g = shiftState(f, key, o.x0), sn = o.snap || 0.5;
    // while the next step is a tap that has not been made yet, the knob steps aside: on a phone the kit gives a
    // knob a 32px grab radius, and a knob left near the answer would swallow the tap. It comes back once the
    // point is placed, so the curve can still be corrected.
    var nx = f.predicting && o.step != null && f.cur > o.step ? f.spec.steps[f.cur] : null;
    if (nx && nx.kind === 'place' && nx.key && !f.g[nx.key]) return null;
    var F = typeof l === 'function' ? l : function (x) { return at(l, x); };   // a line P = a + bQ, or any curve y(x)
    var y = F(g.x) + g.off;
    return { x: g.x, y: y, c: PLUM, step: o.step, active: o.active != null ? o.active : !g.moved, id: key,
      tag: o.tag || function (f) { var g = f.g[key]; return o.tagText ? o.tagText(f, g) : null; },
      set: function (f, X, Y) {
        var g = f.g[key];
        g.x = clamp(X, o.lo == null ? 0 : o.lo, o.hi == null ? f.dom.X : o.hi);
        g.off = r6(snap(Y - F(g.x), sn));
        if (o.maxUp != null) g.off = Math.min(g.off, o.maxUp);
        if (o.maxDown != null) g.off = Math.max(g.off, -o.maxDown);
        g.moved = Math.abs(g.off) >= (o.minMove || sn) - 1e-9;
        (o.others || []).forEach(function (k) { if (f.g[k]) { f.g[k].off = 0; f.g[k].moved = false; } });
      } };
  }
  // a knob that slides along the x axis (grip h) or the y axis (grip v); set(f, v)
  function axisKnob(f, S, axis, v, set, o) {
    o = o || {};
    if (axis === 'x') return { x: v, y: 0, c: PLUM, grip: 'h', snap: { x: o.snap || 0.5, y: 0 }, step: o.step, active: o.active, id: o.id,
      tag: o.tag, hit: function (pt) { return Math.abs(pt.y - S.y0) < 34 ? Math.abs(pt.x - S.x(v)) : 1e9; }, set: function (f, X) { set(f, X); } };
    return { x: 0, y: v, c: PLUM, grip: 'v', snap: { x: 0, y: o.snap || 0.5 }, step: o.step, active: o.active, id: o.id,
      tag: o.tag, hit: function (pt) { return Math.abs(pt.x - S.x0) < 34 ? Math.abs(pt.y - S.y(v)) : 1e9; }, set: function (f, X, Y) { set(f, Y); } };
  }
  // is a handle with this id being dragged or keyed right now?
  function busy(f, id) { var d = f.drag; return !!((d && d.kind === 'handle' && d.h.id === id) || (f.kbd && f._kh && f._kh.id === id)); }

  /* ---------- regions you tap ----------
   * regions: [{ id, name, pts, fill }]; returns the region id under (x, y), or one within tol px */
  function regionAt(S, regions, x, y, tol) {
    var i, hit = null;
    for (i = 0; i < regions.length; i++) if (inPoly(x, y, regions[i].pts)) { hit = regions[i]; break; }
    if (hit) return hit;
    var best = null, bd = tol == null ? 10 : tol;
    regions.forEach(function (r) { var d = polyDistPx(S, x, y, r.pts); if (d <= bd) { bd = d; best = r; } });
    return best;
  }

  /* a "tap the area" step: grade the tapped point against regions [{ id, name, pts, fill, tc }];
   * want: the id (or ids) that count. Returns { total, hit, msg } */
  function regionGrade(f, regions, want, o) {
    o = o || {}; want = [].concat(want);
    var g = f.g.pt, S = f.S;
    if (!g) return { total: 0, hit: null, msg: 'No point was tapped.' };
    var r = regionAt(S, regions, g.x, g.y, o.tol == null ? 10 : o.tol);
    var w = regions.filter(function (x) { return want.indexOf(x.id) >= 0; }).map(function (x) { return x.name; });
    if (r && want.indexOf(r.id) >= 0) return { total: 100, hit: r, msg: 'Right: you tapped the ' + r.name + '.' };
    return { total: 0, hit: r, msg: (r ? 'You tapped the ' + r.name + '. ' : 'Your point is not inside any of the marked areas. ') + 'The ' + w.join(' or the ') + ' is the area to tap.' };
  }
  // shade the regions after the reveal; the wanted ones stronger, each with its name
  function showRegions(f, S, D, regions, want, t) {
    want = [].concat(want);
    if (t <= 0) return;
    regions.forEach(function (r) {
      var on = want.indexOf(r.id) >= 0;
      D.area(r.pts, { fill: r.fill || C.grey, fo: on ? 0.42 : 0.16, op: t, stroke: on ? (r.tc || C.ink) : null, sw: 2.5 });
    });
    regions.forEach(function (r) {
      var c = r.at || centroid(r.pts), on = want.indexOf(r.id) >= 0;
      if (r.label !== false) inArea(D, S, r.short || r.name, c[0], c[1], { c: r.tc || C.ink, op: t * (on ? 1 : 0.8), size: on ? S.ls : S.ss, weight: on ? 800 : 600 });
    });
  }
  function tapGhost(f, D) { var g = f.g.pt; if (f.ghostOn() && g) { D.ghost(g.x, g.y, { op: f.gOp() }); youTag(f, D, g.x, g.y); } }

  /* ---------- the task builder ----------
   * def: {
   *   key, topic,                                       unique key (also the element id), short topic line
   *   gen(rng) -> p | null,                             fresh numbers (null = retry)
   *   solve(p) -> sol, domain(p) -> { X, Y, xs, ys },
   *   axes, aspect, narrowAspect, coords, hover, kbdHint,
   *   question(f), setup(f), steps, initGuess(f), handles(f, S), render(f, S, D), reveal(f),
   *   grade(f) -> { total 0..100, msg: 'what you did', rows: [[label, you, answer]], why: 'HTML' }
   * } */
  function task(def) {
    function gen(rng, prev) {
      var p = null;
      for (var i = 0; i < 400; i++) {
        p = def.gen(rng);
        if (p && (!prev || JSON.stringify(p) !== JSON.stringify(prev))) return p;
      }
      return p || def.gen(Math.random);
    }
    var model = {
      defaults: function () { return gen(Math.random, null); },
      random: function (rng, prev) { return gen(rng || Math.random, prev); },
      solve: function (p) { return def.solve ? def.solve(p) : {}; },
      domain: function (p) { return def.domain(p); },
      score: function () { return { total: 0 }; }
    };
    var spec = {
      key: def.key, num: '', topic: def.topic, short: def.topic, model: model,
      axes: def.axes || { xtitle: 'Quantity', ytitle: 'Price ($)', xname: 'Q', yname: 'P' },
      aspect: def.aspect || 0.8, narrowAspect: def.narrowAspect || 1.05, maxH: def.maxH, extraBottom: def.extraBottom,
      question: def.question, setup: def.setup, steps: def.steps,
      initGuess: def.initGuess || function () { return {}; },
      handles: def.handles, render: def.render,
      reveal: def.reveal || function () { return [['ghost', 0, 350], ['ans', 250, 900], ['lab', 900, 500]]; },
      score: function (f) { var g = def.grade(f); return { total: Math.round(clamp(g.total, 0, 100)) }; },
      verdict: function (f) {
        var g = def.grade(f), res = f.result;
        var head = res ? (res.total >= 85 ? 'Correct.' : res.total >= 50 ? 'Partly right.' : 'Not quite.') : undefined;
        return { head: head, cheer: res ? g.msg : undefined, rows: g.rows, why: g.why };
      },
      coords: def.coords, hover: def.hover,
      kbdHint: def.kbdHint || 'Keyboard: Enter places a point and arrow keys move it; on a curve knob the arrow keys move the curve. Space switches knobs, Enter confirms.'
    };
    spec.drawit = def;
    return spec;
  }

  /* ---------- weeks register here ---------- */
  var WEEKS = {};
  function week(w, o) { WEEKS[w] = o; }

  /* ---------- the page ---------- */
  var UNIT = { 1: 'u1', 2: 'u1', 3: 'u1', 4: 'u1', 5: 'u2', 6: 'u2', 7: 'u2', 8: 'u3', 9: 'u3', 10: 'u3', 11: 'u4', 12: 'u4' };
  // the week names used on the week hubs (pilot S07 was thrown by a different name)
  var NAMES = {
    1: 'Mathematical Review, Utility, Preferences, and Indifference Curves', 2: 'Indifference Curves, Budget Constraints, and the Consumer Optimum', 3: 'Demand Theory: Price Changes and Income Effects',
    4: 'Elasticity, Revenue, and Consumer Surplus', 5: 'Production Theory', 6: 'Production Costs', 7: 'Profit Maximization and the Competitive Firm',
    8: 'Welfare, Monopoly, and Price Discrimination', 9: 'Non-Linear Pricing, Natural Monopoly, and Game Theory', 10: 'Oligopoly Models and Spatial Competition',
    11: 'Public Goods and Externalities', 12: 'Adverse Selection and Moral Hazard'
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function qs(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; }
  function sget(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }
  function sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } }

  function boot() {
    var main = document.getElementById('main-content');
    var F = window.EC224Features;
    if (!F || !F.on('draw')) {
      main.innerHTML = '<section class="di-off"><h1>Graph Questions</h1><p>This tool is not available right now.</p><p><a href="index.html">Go to the course home</a></p></section>';
      document.title = 'Graph Questions · EC224';
      return;
    }
    var weeks = ((F.list && F.list.draw && F.list.draw.weeks) || []).slice().sort(function (a, b) { return a - b; });
    var w = parseInt(qs('w'), 10);
    // after the first visit the instructions fold away behind a link, so the question starts higher
    (function () {
      var lede = document.querySelector('.di-page .lede'), seen = false;
      try { seen = localStorage.getItem('ec224-di-seen') === '1'; localStorage.setItem('ec224-di-seen', '1'); } catch (e) {}
      if (seen) document.documentElement.setAttribute('data-di-seen', '');
      if (!lede || !seen) return;
      lede.hidden = true;
      var how = document.createElement('button');
      how.type = 'button'; how.className = 'dr-link di-how'; how.textContent = 'How it works'; how.setAttribute('aria-expanded', 'false');
      how.addEventListener('click', function () { lede.hidden = !lede.hidden; how.setAttribute('aria-expanded', lede.hidden ? 'false' : 'true'); });
      lede.parentNode.insertBefore(how, lede);
    })();
    var sw = document.getElementById('di-weeks');
    function switcher(cur) {
      sw.innerHTML = '<span class="di-weeks-lbl">Week</span>' + weeks.map(function (k) {
        return '<a class="di-wk' + (k === cur ? ' on' : '') + '" href="draw-it.html?w=' + k + '"' + (k === cur ? ' aria-current="page"' : '') + '>' + k + '</a>';
      }).join('');
    }
    if (!(weeks.indexOf(w) >= 0)) {
      switcher(null);
      document.getElementById('di-stage').innerHTML = '<p class="di-note">' + (isFinite(w) ? 'There are no graph questions for week ' + w + ' yet. ' : '') + 'Pick a week above.</p>';
      document.getElementById('di-session').hidden = true;
      document.getElementById('di-next-row').hidden = true;
      return;
    }
    switcher(w);
    var u = UNIT[w] || 'u1';
    document.documentElement.style.setProperty('--unit', 'var(--' + u + ')');
    document.documentElement.style.setProperty('--unit-ink', 'var(--' + u + '-ink)');
    var crumb = document.getElementById('di-crumb-week');
    crumb.textContent = 'Week ' + w; crumb.href = 'week' + w + '.html';
    document.getElementById('di-numeral').textContent = (w < 10 ? '0' : '') + w;
    document.getElementById('di-sub').textContent = 'Week ' + w + ': ' + (NAMES[w] || '');
    document.title = 'Week ' + w + ': Graph Questions · EC224';
    var s = document.createElement('script');
    s.src = 'assets/features/draw/week' + w + '.js';
    s.onload = function () { run(w); };
    s.onerror = function () { document.getElementById('di-stage').innerHTML = '<p class="di-note">The questions for this week did not load. Reload the page to try again.</p>'; };
    document.body.appendChild(s);
  }

  function run(w) {
    var wk = WEEKS[w]; if (!wk) return;
    var specs = wk.tasks, stage = document.getElementById('di-stage');
    stage.innerHTML = specs.map(function (sp) { return '<div id="' + sp.key + '" class="di-task mathjax_ignore tex2jax_ignore" hidden></div>'; }).join('');
    var figs = Kit.mount(specs, { films: false, store: 'ec224-draw-w' + w });
    var SK = 'ec224-draw-session-w' + w;
    var ses = sget(SK) || { n: 0, right: 0, sum: 0, q: 0 };
    var deck = [], cur = null, shown = {}, counted = {};
    var btn = document.getElementById('di-next'), out = document.getElementById('di-session');
    function stats() {
      out.innerHTML = ses.n ? 'This session: <b>' + ses.n + '</b> answered, <b>' + ses.right + '</b> right, average score <b>' + Math.round(ses.sum / ses.n) + '</b>. <button type="button" class="di-reset linkish">Start over</button>'
        : 'Answer on the graph, then press Reveal. A question counts as right at a score of 85 or more.';
    }
    function nextKey() {
      if (!deck.length) {
        deck = shuffle(specs.map(function (sp) { return sp.key; }));
        if (cur && deck.length > 1 && deck[0] === cur) deck.push(deck.shift());
      }
      return deck.shift();
    }
    function barH() { var t = document.querySelector('.topbar'); return t && getComputedStyle(t).position === 'sticky' ? t.offsetHeight : 0; }
    function show(key, scroll) {
      specs.forEach(function (sp) { document.getElementById(sp.key).hidden = sp.key !== key; });
      var f = figs[key];
      if (shown[key]) f.newRound(true);
      shown[key] = true; cur = key; ses.q++; sset(SK, ses);
      var sp = f.spec, head = f.root.querySelector('.fig-num');
      if (head) head.innerHTML = 'Question ' + ses.q + '<span>' + esc(sp.topic) + '</span>';
      f.render();
      btn.textContent = 'Skip to another question';
      btn.classList.remove('di-primary');
      // the question, its graph and Reveal on one laptop screen (pilot: Reveal sat below the fold)
      // returning visitors: if Reveal would start off screen, open on the question itself (the week picker is just above)
      if (!scroll && document.documentElement.hasAttribute('data-di-seen') && !window.__diOpened) {
        window.__diOpened = true;
        var tk0 = document.getElementById(key); setTimeout(function () { var rv0 = tk0 && tk0.querySelector('button.reveal'); if (window.pageYOffset > 40) return;
        if (rv0 && rv0.getBoundingClientRect().bottom > window.innerHeight - 8) window.scrollTo(0, tk0.getBoundingClientRect().top + window.pageYOffset - barH() - 8); }, 350);
      }
      if (scroll) { var tk = document.getElementById(key); if (tk) { var r = tk.getBoundingClientRect(); if (r.top < barH() || r.top > 160) window.scrollTo({ top: r.top + window.pageYOffset - barH() - 8, behavior: Kit.RM ? 'auto' : 'smooth' }); } }
    }
    document.addEventListener('kit:tally', function () {
      var f = cur && figs[cur]; if (!f || f.predicting) return;
      btn.textContent = 'Next question';
      btn.classList.add('di-primary');
      var tag = cur + ':' + f.round;
      if (f.result && !counted[tag]) {
        counted[tag] = true;
        ses.n++; ses.sum += f.result.total; if (f.result.total >= 85) ses.right++;
        sset(SK, ses); stats();
      }
    });
    // "Try a new one" inside the figure starts a fresh round of the same question: back to "skip"
    stage.addEventListener('click', function (e) {
      if (e.target.closest('.newone')) { btn.textContent = 'Skip to another question'; btn.classList.remove('di-primary'); }
    });
    btn.addEventListener('click', function () { show(nextKey(), true); });
    out.addEventListener('click', function (e) {
      if (!e.target.closest('.di-reset')) return;
      ses = { n: 0, right: 0, sum: 0, q: 0 }; sset(SK, ses); stats(); show(nextKey(), true);
    });
    stats();
    show(nextKey(), false);
    window.__draw = { figs: figs, show: show, cur: function () { return cur; }, session: function () { return ses; } };
  }

  window.DrawIt = {
    task: task, week: week, weeks: WEEKS, boot: boot,
    ri: ri, pick: pick, snap: snap, r6: r6, shuffle: shuffle,
    line: line, at: at, qAt: qAt, meet: meet, up: up, hShift: hShift,
    inPoly: inPoly, polyDistPx: polyDistPx, pxDist: pxDist, lineDistPx: lineDistPx, segDist: segDist, box: box, centroid: centroid,
    pxScore: pxScore, relScore: relScore,
    drawLine: drawLine, nameLine: nameLine, nameH: nameH, inArea: inArea, youTag: youTag,
    shiftKnob: shiftKnob, shiftState: shiftState, axisKnob: axisKnob, busy: busy, regionAt: regionAt,
    regionGrade: regionGrade, showRegions: showRegions, tapGhost: tapGhost
  };
})();
