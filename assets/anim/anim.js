/* Step-by-step animations ("one more unit at a time").
 * One idea per animation. A button adds one step (one more unit, one price rise, one more firm), the newest piece
 * of the graph draws itself in, a table gains a row and one plain sentence says what just happened.
 * Inspired by the step animations in German Reyes's ECON 255 materials; the engine and figures here are our own.
 *
 * A week file pushes specs:  (window.ANIMS = window.ANIMS || []).push({ ... })   (see README.md for the spec)
 * A page mounts them:        Anim.mountAll({ mode: 'embed' | 'lecture', only: ['7.1'] })
 *   each spec mounts into the element with id "an-" + spec.fig with the dot removed (7.1 -> #an-71), if present.
 */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var C = { ink: '#14181b', soft: '#4a5257', mute: '#8b9396', grid: '#e3e6e2', blue: '#14568c', orange: '#a8431f',
            green: '#256647', red: '#93301f', plum: '#7a1f5c', gold: '#7d5a00', purple: '#5a4590',
            greenWash: 'rgba(37,102,71,.16)', redWash: 'rgba(147,48,31,.14)', plumWash: 'rgba(122,31,92,.10)' };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- helpers handed to every spec ---------------- */
  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) if (attrs[a] != null) e.setAttribute(a, attrs[a]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  /* the look being drawn: 'clean' (white card, grid, arrow-head axes) or 'studio' (the course films' look: paper
     background, no grid, plain axes, bigger bolder labels on the curves, thicker curves). Set before every draw. */
  var LOOK = 'clean';
  function paper() { return LOOK === 'studio' ? '#eff1ee' : '#fff'; }
  function halo(attrs) {
    attrs.stroke = paper(); attrs['stroke-width'] = 6; attrs['paint-order'] = 'stroke'; attrs['stroke-linejoin'] = 'round';
    return attrs;
  }
  function lin(d0, d1, r0, r1) {
    var f = function (v) { return r0 + (r1 - r0) * (v - d0) / (d1 - d0); };
    f.inv = function (r) { return d0 + (d1 - d0) * (r - r0) / (r1 - r0); };
    return f;
  }
  var MINUS = '\u2212';
  function num(v, dp) {
    var a = Math.abs(v);
    if (dp == null) dp = Math.abs(a - Math.round(a)) < 1e-9 ? 0 : 2;
    var s = a.toFixed(dp);
    if (a >= 1000) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < -1e-9 && +s !== 0 ? MINUS : '') + s;
  }
  function money(v, dp) {
    var a = Math.abs(v);
    if (dp == null) dp = Math.abs(a - Math.round(a)) < 1e-9 ? 0 : 2;
    var s = a.toFixed(dp);
    if (a >= 1000) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (v < -1e-9 && +s !== 0 ? MINUS : '') + '$' + s;
  }
  function signed(v, dp) { return (v < -1e-9 ? MINUS : '+') + money(Math.abs(v), dp); }

  /* a path through f on [a, b]; pieces outside [ylo, yhi] (data units) are left out */
  function curveD(f, a, b, xs, ys, n, ylo, yhi) {
    n = n || 60; var d = '', pen = false;
    for (var i = 0; i <= n; i++) {
      var x = a + (b - a) * i / n, y = f(x);
      if (!isFinite(y) || (ylo != null && y < ylo) || (yhi != null && y > yhi)) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + xs(x).toFixed(1) + ' ' + ys(y).toFixed(1);
      pen = true;
    }
    return d;
  }

  /* axes with arrow heads. o: { xs, ys, x0, x1, y0, y1 (data ranges), xTicks, yTicks, xFmt, yFmt, xLabel, yLabel,
     grid (bool), xAt (data y where the x axis sits, default y0) } */
  function axes(g, o) {
    var L = o.xs(o.x0), R = o.xs(o.x1), B = o.ys(o.xAt != null ? o.xAt : o.y0), T = o.ys(o.y1), Bot = o.ys(o.y0);
    var xf = o.xFmt || function (v) { return num(v); }, yf = o.yFmt || function (v) { return num(v); };
    if (LOOK === 'studio') return axesStudio(g, o, L, R, B, T, Bot, xf, yf);
    if (o.grid) (o.yTicks || []).forEach(function (v) {
      if (v !== (o.xAt != null ? o.xAt : o.y0)) el('line', { x1: L, y1: o.ys(v), x2: R, y2: o.ys(v), stroke: C.grid, 'stroke-width': 1.2 }, g);
    });
    el('line', { x1: L, y1: B, x2: R + 14, y2: B, stroke: C.ink, 'stroke-width': 2.4 }, g);
    el('path', { d: 'M' + (R + 22) + ' ' + B + ' l-13 -6.5 v13 z', fill: C.ink }, g);
    el('line', { x1: L, y1: Bot, x2: L, y2: T - 14, stroke: C.ink, 'stroke-width': 2.4 }, g);
    el('path', { d: 'M' + L + ' ' + (T - 22) + ' l-6.5 13 h13 z', fill: C.ink }, g);
    (o.xTicks || []).forEach(function (v) {
      el('line', { x1: o.xs(v), y1: B, x2: o.xs(v), y2: B + 6, stroke: C.ink, 'stroke-width': 1.8 }, g);
      el('text', { x: o.xs(v), y: B + 26, 'font-size': 18, 'text-anchor': 'middle', fill: C.soft }, g, xf(v));
    });
    (o.yTicks || []).forEach(function (v) {
      el('line', { x1: L - 6, y1: o.ys(v), x2: L, y2: o.ys(v), stroke: C.ink, 'stroke-width': 1.8 }, g);
      el('text', { x: L - 11, y: o.ys(v) + 6, 'font-size': 18, 'text-anchor': 'end', fill: C.soft }, g, yf(v));
    });
    if (o.yLabel) el('text', { x: L - 8, y: T - 30, 'font-size': 21, 'font-weight': 600, 'text-anchor': 'start', fill: C.ink }, g, o.yLabel);
    if (o.xLabel) el('text', { x: R + 22, y: B + (o.xLabelUp ? -14 : 52), 'font-size': 21, 'font-weight': 600, 'text-anchor': 'end', fill: C.ink }, g, o.xLabel);
  }

  function axesStudio(g, o, L, R, B, T, Bot, xf, yf) {
    var AX = '#5d6569';
    el('line', { x1: L, y1: B, x2: R + 8, y2: B, stroke: AX, 'stroke-width': 2 }, g);
    el('line', { x1: L, y1: Bot, x2: L, y2: T - 8, stroke: AX, 'stroke-width': 2 }, g);
    (o.xTicks || []).forEach(function (v) {
      el('line', { x1: o.xs(v), y1: B, x2: o.xs(v), y2: B + 7, stroke: AX, 'stroke-width': 1.6 }, g);
      el('text', { x: o.xs(v), y: B + 29, 'font-size': 19, 'text-anchor': 'middle', fill: C.soft }, g, xf(v));
    });
    (o.yTicks || []).forEach(function (v) {
      el('line', { x1: L - 7, y1: o.ys(v), x2: L, y2: o.ys(v), stroke: AX, 'stroke-width': 1.6 }, g);
      el('text', { x: L - 12, y: o.ys(v) + 6, 'font-size': 19, 'text-anchor': 'end', fill: C.soft }, g, yf(v));
    });
    if (o.yLabel) el('text', { x: L - 8, y: T - 30, 'font-size': 22, 'font-weight': 500, 'text-anchor': 'start', fill: C.soft }, g, o.yLabel);
    if (o.xLabel) el('text', { x: R + 10, y: B + (o.xLabelUp ? -14 : 56), 'font-size': 22, 'font-weight': 500, 'text-anchor': 'end', fill: C.soft }, g, o.xLabel);
  }

  function makeHelpers(state) {
    var H = {
      C: C, el: el, halo: halo, lin: lin, num: num, money: money, signed: signed, MINUS: MINUS, curveD: curveD, axes: axes,
      /* mark an element as new at this step: it draws in (paths) or fades in (everything else) */
      fresh: function (e, delay) { if (state.forward) state.fresh.push({ e: e, delay: delay || 0 }); return e; },
      curve: function (g, f, a, b, xs, ys, attrs, n, ylo, yhi) {
        var at = { d: curveD(f, a, b, xs, ys, n, ylo, yhi), fill: 'none', stroke: C.ink, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
        for (var k in attrs) at[k] = attrs[k];
        if (LOOK === 'studio' && +at['stroke-width'] >= 3) at['stroke-width'] = (+at['stroke-width'] * 1.3).toFixed(2);
        return el('path', at, g);
      },
      dot: function (g, x, y, color, r) {
        var big = LOOK === 'studio' && (r || 6) >= 6;
        return el('circle', { cx: x, cy: y, r: (r || 6) * (big ? 1.25 : 1), fill: color || C.ink, stroke: paper(), 'stroke-width': big ? 3 : 2 }, g);
      },
      label: function (g, x, y, text, color, o) {
        o = o || {};
        var st = LOOK === 'studio';
        return el('text', halo({ x: x, y: y, 'font-size': (o.size || 19) * (st ? 1.15 : 1), 'font-weight': st ? Math.max(o.weight || 650, 760) : (o.weight || 650), 'text-anchor': o.anchor || 'start',
                                  fill: color || C.ink, 'font-style': o.italic ? 'italic' : null }), g, text);
      },
      vline: function (g, x, y0, y1, color, dash, w) {
        return el('line', { x1: x, y1: y0, x2: x, y2: y1, stroke: color || C.mute, 'stroke-width': w || 1.6, 'stroke-dasharray': dash || '5 5' }, g);
      },
      hline: function (g, y, x0, x1, color, dash, w) {
        return el('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: color || C.mute, 'stroke-width': w || 1.6, 'stroke-dasharray': dash || '5 5' }, g);
      },
      /* draw only the first `frac` (0 to 1) of a path's length: lines that grow as a step glides in */
      part: function (path, frac) {
        if (frac >= 1) return path;
        if (frac <= 0) { path.setAttribute('opacity', 0); return path; }
        var L = path.getTotalLength(); path.setAttribute('stroke-dasharray', L + ' ' + L); path.setAttribute('stroke-dashoffset', L * (1 - frac));
        return path;
      },
      /* a legend row: a short line then its text */
      key: function (g, x, y, color, text, dash) {
        el('line', { x1: x, y1: y - 6, x2: x + 34, y2: y - 6, stroke: color, 'stroke-width': 4, 'stroke-dasharray': dash || null }, g);
        return el('text', { x: x + 42, y: y, 'font-size': 18, fill: color }, g, text);
      }
    };
    return H;
  }

  /* ---------------- reveal: new paths draw along their length, everything else fades in ---------------- */
  function reveal(items, dur, state) {
    if (!items.length || reduce) return Promise.resolve();
    items.forEach(function (it) {
      var e = it.e;
      if (e.tagName === 'path' && e.getAttribute('fill') === 'none' && !e.getAttribute('stroke-dasharray')) {
        var L = e.getTotalLength(); if (!L) return;
        it.draw = true; e.style.strokeDasharray = L; e.style.strokeDashoffset = L;
      } else e.style.opacity = 0;
    });
    return new Promise(function (done) {
      var finished = false;
      function finish() {
        if (finished) return; finished = true;
        items.forEach(function (it) {
          var e = it.e; e.style.transition = 'none';
          if (it.draw) { e.style.strokeDashoffset = 0; e.style.strokeDasharray = ''; } else e.style.opacity = '';
        });
        state.finish = null;
        done();
      }
      state.finish = finish;
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        items.forEach(function (it) {
          var e = it.e, d = it.delay;
          if (it.draw) { e.style.transition = 'stroke-dashoffset ' + dur + 'ms ease-in-out ' + d + 'ms'; e.style.strokeDashoffset = 0; }
          else { e.style.transition = 'opacity 280ms ease ' + (d + Math.round(dur * 0.6)) + 'ms'; e.style.opacity = 1; }
        });
      }); });
      var maxDelay = items.reduce(function (m, it) { return Math.max(m, it.delay); }, 0);
      setTimeout(finish, dur + maxDelay + 320);
    });
  }

  /* ---------------- one animation ---------------- */
  function mount(root, spec, opts) {
    opts = opts || {};
    var mode = opts.mode || 'embed';
    var P = {}; (spec.params || []).forEach(function (p) { P[p.key] = p.value; });
    var state = { k: 0, fresh: [], forward: false, busy: false, playing: null };
    var H = makeHelpers(state);
    var VB = spec.viewBox || [1000, 640];

    var look = opts.look || 'clean';
    root.classList.add('anim'); if (mode === 'lecture') root.classList.add('an-lecture');
    if (look === 'studio') root.classList.add('an-studio');
    root.setAttribute('data-fig', spec.fig);
    var lectureHref = opts.lectureHref ? opts.lectureHref.replace('{fig}', spec.fig) : null;
    root.innerHTML =
      '<div class="an-hd">' +
        '<p class="an-k">' + (spec.kicker || ((look === 'studio' ? 'Figure ' : 'Animation ') + (spec.num || spec.fig))) + '</p>' +
        '<h3 class="an-t">' + spec.title + '</h3>' +
        (spec.sub ? '<p class="an-sub">' + spec.sub + '</p>' : '') +
      '</div>' +
      '<div class="an-ctl"></div>' +
      '<div class="an-prog" aria-hidden="true"><span class="an-step"></span><span class="an-bar"><i></i></span></div>' +
      '<div class="an-stage">' +
        '<div class="an-graph"><svg viewBox="0 0 ' + VB[0] + ' ' + VB[1] + '" role="img" preserveAspectRatio="xMidYMid meet"></svg></div>' +
        '<div class="an-panel">' +
          '<div class="an-msg" aria-live="polite"></div>' +
          '<div class="an-tw"><table class="an-tab"><thead></thead><tbody></tbody></table></div>' +
          (spec.note ? '<p class="an-note">' + spec.note + '</p>' : '') +
        '</div>' +
      '</div>';
    var svg = root.querySelector('svg'), ctl = root.querySelector('.an-ctl');
    svg.setAttribute('aria-label', spec.alt || spec.title.replace(/<[^>]+>/g, ''));

    /* controls: parameter chips, then Back / Next / Play / Start over */
    (spec.params || []).forEach(function (p) {
      var wrap = document.createElement('div'); wrap.className = 'an-param';
      wrap.innerHTML = '<span class="an-plabel">' + p.label + '</span>';
      var seg = document.createElement('div'); seg.className = 'an-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', p.label.replace(/<[^>]+>/g, ''));
      p.options.forEach(function (o) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'an-chip';
        b.innerHTML = o.label; b.dataset.v = o.v; b.dataset.key = p.key; b.setAttribute('aria-pressed', o.v === P[p.key] ? 'true' : 'false');
        b.addEventListener('click', function () { setParam(p.key, o.v); });
        seg.appendChild(b);
      });
      wrap.appendChild(seg); ctl.appendChild(wrap);
    });
    var btns = document.createElement('div'); btns.className = 'an-btns';
    btns.innerHTML = '<button type="button" class="an-btn an-prev"></button><button type="button" class="an-btn an-next"></button>' +
      '<button type="button" class="an-btn an-play">Play</button><button type="button" class="an-btn an-reset">Start over</button>' +
      (lectureHref ? '<a class="an-btn an-full" href="' + lectureHref + '" target="_blank" rel="noopener">Full screen</a>' : '');
    ctl.appendChild(btns);
    var bNext = btns.querySelector('.an-next'), bPrev = btns.querySelector('.an-prev'), bPlay = btns.querySelector('.an-play');
    bNext.addEventListener('click', function () { stopPlay(); next(); });
    bPrev.addEventListener('click', function () { stopPlay(); prev(); });
    bPlay.addEventListener('click', function () { if (state.playing) stopPlay(); else play(); });
    btns.querySelector('.an-reset').addEventListener('click', function () { stopPlay(); reset(); });

    /* small screens: the svg shrinks with its width, so its text grows by up to 1.8x to stay readable */
    var textScale = 1, lastNarrow = null;
    function wantScale() {
      var w = svg.getBoundingClientRect().width;
      return w ? Math.min(spec.maxTextScale || 1.8, Math.max(1, 640 / w)) : 1;
    }
    function scaleText() {
      textScale = wantScale();
      if (textScale === 1) return;
      svg.querySelectorAll('text').forEach(function (t) {
        var fs = parseFloat(t.getAttribute('font-size')) || 16;
        t.setAttribute('font-size', (fs * textScale).toFixed(1));
      });
    }
    if (window.ResizeObserver) new ResizeObserver(function () {
      var w = svg.getBoundingClientRect().width;
      if (!state.busy && w && (Math.abs(wantScale() - textScale) > 0.08 || (w < 560) !== lastNarrow)) render('stay');
    }).observe(svg);

    function min() { return spec.min ? spec.min(P) : 0; }
    function max() { return spec.max(P); }

    /* ---- drawing. Gliding specs (spec.at) describe each step as numbers; the engine eases from one step's
       numbers to the next and redraws every frame, so prices slide, curves shift and dots travel. Older specs
       (no spec.at) redraw once per step and only their newest pieces draw in. ---- */
    function lerp(a, b, t) {
      if (typeof b === 'number') return typeof a === 'number' ? a + (b - a) * t : b;
      if (Array.isArray(b)) return b.map(function (v, i) { return lerp(a && a[i], v, t); });
      if (b && typeof b === 'object') { var o = {}; for (var key in b) o[key] = lerp(a && a[key], b[key], t); return o; }
      return b;
    }
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    function stateAt(k) { var o = spec.at(k, P, H); o.k = k; return o; }
    function paint(arg, dir) {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      H.width = svg.getBoundingClientRect().width || 1000; H.narrow = H.width < 560; H.textScale = wantScale();
      lastNarrow = H.narrow;
      LOOK = look;
      spec.draw(svg, arg, P, H, dir);
      scaleText();
    }
    function drawTable() {
      var t = spec.table ? spec.table(state.k, P, H) : null, tab = root.querySelector('.an-tab'), tw = root.querySelector('.an-tw');
      if (t) {
        tw.hidden = false;
        tab.tHead.innerHTML = '<tr>' + t.head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr>';
        tab.tBodies[0].innerHTML = t.rows.map(function (r) {
          return '<tr' + (r.cls ? ' class="' + r.cls + '"' : '') + '>' + r.c.map(function (c, i) {
            return '<td' + (r.tdc && r.tdc[i] ? ' class="' + r.tdc[i] + '"' : '') + '>' + c + '</td>';
          }).join('') + '</tr>';
        }).join('');
        var hit = tab.querySelector('tr.new') || tab.tBodies[0].lastElementChild;
        if (hit) tw.scrollTop = Math.max(0, hit.offsetTop - tw.clientHeight + hit.offsetHeight + 4);
      } else tw.hidden = true;
    }
    function drawText(dir) {
      root.querySelector('.an-msg').innerHTML = spec.say(state.k, P, dir, H);
      var atMax = state.k >= max(), atMin = state.k <= min();
      bNext.disabled = atMax; bPrev.disabled = atMin;
      bNext.textContent = atMax && spec.doneLabel ? spec.doneLabel(P) : (typeof spec.next === 'function' ? spec.next(state.k, P) : spec.next);
      bPrev.textContent = typeof spec.prev === 'function' ? spec.prev(state.k, P) : spec.prev;
      bPlay.disabled = false;
      if (!state.playing) bPlay.textContent = atMax ? 'Play again' : 'Play';
      var lo = min(), hi = max();
      root.querySelector('.an-step').textContent = 'Step ' + (state.k - lo + 1) + ' of ' + (hi - lo + 1);
      root.querySelector('.an-bar i').style.width = (hi > lo ? 100 * (state.k - lo) / (hi - lo) : 100) + '%';
    }
    function render(dir) {
      if (spec.at) {
        var s = stateAt(state.k); s.t = 1; s.from = state.k;
        paint(s, dir); drawTable(); drawText(dir);
        return Promise.resolve();
      }
      state.fresh = []; state.forward = dir === 'next';
      paint(state.k, dir); drawTable(); drawText(dir);
      var items = state.fresh; state.fresh = [];
      return reveal(items, spec.dur || 600, state);
    }
    /* glide from step `from` to step state.k: the sentence changes at once, the table when the motion ends */
    function glide(from, dir) {
      var to = state.k, a = stateAt(from), b = stateAt(to), dur = spec.dur || 900;
      drawText(dir);
      return new Promise(function (done) {
        var t0 = performance.now(), fin = false;
        function frame(f) { var s = lerp(a, b, f); s.k = to; s.from = from; s.t = f; paint(s, dir); }
        function finish() {
          if (fin) return; fin = true;
          frame(1); drawTable(); state.finish = null; done();
        }
        state.finish = finish;
        if (reduce) { finish(); return; }
        (function tick() {
          if (fin) return;
          var f = Math.min(1, (performance.now() - t0) / dur);
          if (f >= 1) { finish(); return; }
          frame(ease(f));
          requestAnimationFrame(tick);
        })();
        setTimeout(finish, dur + 300);
      });
    }
    /* a press during a motion finishes it at once and goes on: clicks are never dropped */
    function hurry() { if (state.busy && state.finish) { state.finish(); state.busy = false; } }
    function move(d) {
      hurry();
      if (state.busy) return Promise.resolve(false);
      if (d > 0 ? state.k >= max() : state.k <= min()) return Promise.resolve(false);
      var from = state.k; state.k += d;
      var dir = d > 0 ? 'next' : 'prev';
      if (!spec.at) {
        if (d < 0) { render(dir); return Promise.resolve(true); }
        state.busy = true;
        return render(dir).then(function () { state.busy = false; return true; });
      }
      state.busy = true;
      return glide(from, dir).then(function () { state.busy = false; return true; });
    }
    function next() { return move(1); }
    function prev() { return move(-1); }
    function reset() { hurry(); if (state.busy) return; state.k = min(); render('reset'); }
    function setParam(key, v) {
      hurry();
      if (state.busy || P[key] === v) return;
      stopPlay();
      P[key] = v;
      root.querySelectorAll('.an-chip').forEach(function (b) {
        if (b.dataset.key === key) b.setAttribute('aria-pressed', String(b.dataset.v === String(v)));
      });
      state.k = spec.keepStep ? Math.min(state.k, max()) : min();
      render('param');
    }
    function play() {
      if (state.k >= max()) reset();
      state.playing = true; bPlay.textContent = 'Pause'; bPlay.classList.add('on');
      (function loop() {
        if (!state.playing) return;
        if (state.k >= max()) { stopPlay(); render('stay'); return; }
        next().then(function () { if (state.playing) state.playing = setTimeout(loop, spec.playGap || (spec.at ? 450 : 1100)); });
      })();
    }
    function stopPlay() {
      if (state.playing && state.playing !== true) clearTimeout(state.playing);
      state.playing = null; bPlay.textContent = 'Play'; bPlay.classList.remove('on');
    }

    /* keys: a presentation clicker sends Page Down / Page Up. In lecture mode the whole page listens;
       embedded, only while focus is inside this animation. */
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target && e.target.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].indexOf(e.key) >= 0) {
        if ((e.key === ' ' || e.key === 'Enter') && t === 'BUTTON' && root.contains(e.target) && !e.target.classList.contains('an-next')) return;
        e.preventDefault(); stopPlay(); next();
      } else if (['ArrowLeft', 'PageUp', 'Backspace'].indexOf(e.key) >= 0) { e.preventDefault(); stopPlay(); prev(); }
      else if (e.key === 'r' || e.key === 'R') { stopPlay(); reset(); }
      else if (/^[1-9]$/.test(e.key) && spec.params && spec.params[0]) {
        var o = spec.params[0].options[+e.key - 1]; if (o) setParam(spec.params[0].key, o.v);
      }
    }
    if (mode === 'lecture') document.addEventListener('keydown', onKey);
    else root.addEventListener('keydown', onKey);
    if (mode !== 'lecture') root.tabIndex = -1;

    state.k = spec.start ? spec.start(P) : min();
    render('init');
    return { next: next, prev: prev, reset: reset, setParam: setParam, state: state, P: P };
  }

  function mountAll(opts) {
    opts = opts || {};
    var specs = (window.ANIMS || []).slice().sort(function (a, b) { return parseFloat(a.fig) - parseFloat(b.fig) || (a.fig > b.fig ? 1 : -1); });
    var out = {};
    specs.forEach(function (s) {
      if (opts.only && opts.only.indexOf(s.fig) < 0) return;
      var host = document.getElementById('an-' + s.fig.replace(/\./g, ''));
      if (host) out[s.fig] = mount(host, s, opts);
    });
    return out;
  }

  /* A chapter contents list (Naveen, Dec 2026): one link per animation on the page, in figure order,
     and a "Back to contents" link under each animation. contents(el) fills el; call after mountAll. */
  function contents(el, opts) {
    opts = opts || {};
    if (!el) return;
    var specs = (window.ANIMS || []).filter(function (s) { return document.getElementById('an-' + s.fig.replace(/\./g, '')); })
      .sort(function (a, b) { return parseFloat(a.num || a.fig) - parseFloat(b.num || b.fig); });
    if (!specs.length) return;
    if (!el.id) el.id = 'an-contents';
    var items = specs.map(function (s) {
      var id = 'an-' + s.fig.replace(/\./g, '');
      return '<li><a href="#' + id + '"><span class="an-toc-n">' + (s.num || s.fig) + '</span><span class="an-toc-t">' + s.title + '</span>' +
        '<span class="an-toc-go" aria-hidden="true">&rarr;</span></a></li>';
    }).join('');
    el.classList.add('an-toc');
    el.innerHTML = '<p class="an-toc-k">' + (opts.kicker || 'Animations in this chapter') + '</p>' +
      '<p class="an-toc-sub">' + (opts.sub || 'Pick one to jump to it. Each has a Play button, or step through it yourself.') + '</p><ol>' + items + '</ol>';
    specs.forEach(function (s) {
      var host = document.getElementById('an-' + s.fig.replace(/\./g, ''));
      var bay = host.closest('.an-bay') || host;
      if (bay.nextElementSibling && bay.nextElementSibling.classList.contains('an-back')) return;
      var back = document.createElement('p'); back.className = 'an-back';
      back.innerHTML = '<a href="#' + el.id + '">&uarr; Back to contents</a>';
      bay.parentNode.insertBefore(back, bay.nextSibling);
    });
    el.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#an-"]'); if (!a) return;
      var host = document.getElementById(a.getAttribute('href').slice(1)); if (!host) return;
      e.preventDefault();
      (host.closest('.an-bay') || host).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
      var r = host.querySelector('.anim'); if (r) r.focus({ preventScroll: true });
    });
  }

  window.Anim = { mount: mount, mountAll: mountAll, contents: contents, C: C, helpers: makeHelpers };
})();
