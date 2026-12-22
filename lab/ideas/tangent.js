/* "Marginal cost is a slope": a continuous, film-style animation in the
   spirit of 3Blue1Brown. Textbook benchmark firm (Ch 6-7): STC = 64 + 10q - 4q^2 + q^3,
   SMC = 10 - 8q + 3q^2. Act 1: the secant through q = 4 shrinks into the
   tangent (slope -> SMC(4) = 26). Act 2: the tangent slides along TC while its
   slope traces the MC curve below. Window.Tangent.mount(el). */
(function () {
  var NS = 'http://www.w3.org/2000/svg', uid = 0;
  var TC = function (q) { return 64 + 10 * q - 4 * q * q + q * q * q; };
  var MC = function (q) { return 10 - 8 * q + 3 * q * q; };
  var C = { bg: '#16191d', axis: '#8a9399', ink: '#eef0ec', soft: '#a9b1b5', tc: '#6cb4ee', sec: '#f2b84b', mc: '#e8637a', dim: '#3a4046' };
  var W = 800, H = 680, X0 = 80, X1 = 760, Q1 = 5.6;
  var top = { y0: 300, y1: 30, v1: 180 }, bot = { y0: 610, y1: 370, v1: 60 };
  var sx = function (q) { return X0 + (X1 - X0) * q / Q1; };
  var sy = function (p, v) { return p.y0 + (p.y1 - p.y0) * v / p.v1; };
  var ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function path(f, a, b, p) { var d = ''; for (var i = 0; i <= 120; i++) { var q = a + (b - a) * i / 120; d += (i ? 'L' : 'M') + sx(q).toFixed(1) + ' ' + sy(p, f(q)).toFixed(1); } return d; }

  function css() {
    if (document.getElementById('tg-css')) return;
    var s = document.createElement('style'); s.id = 'tg-css';
    s.textContent = '.tg{background:' + C.bg + ';border-radius:14px;padding:14px 14px 16px;color:' + C.ink + ';font-family:"Libre Franklin",system-ui,sans-serif}' +
      '.tg svg{display:block;width:100%;height:auto}.tg text{font-family:"Libre Franklin",system-ui,sans-serif}' +
      '.tg-cap{min-height:3.2em;margin:6px 6px 12px;font-size:clamp(16px,2.2vw,20px);line-height:1.45;color:' + C.ink + '}' +
      '.tg-bar{display:flex;gap:10px;align-items:center;margin:0 6px}.tg button{font:inherit;font-weight:700;font-size:15px;border:0;border-radius:999px;padding:9px 18px;background:#eef0ec;color:#16191d;cursor:pointer}' +
      '.tg button:focus-visible{outline:3px solid ' + C.sec + ';outline-offset:2px}.tg-t{color:' + C.soft + ';font-size:14px}';
    document.head.appendChild(s);
  }

  function mount(root) {
    css();
    root.innerHTML = '<div class="tg"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Animation: the slope of total cost becomes marginal cost"></svg><p class="tg-cap" aria-live="polite"></p><div class="tg-bar"><button type="button">Play</button><span class="tg-t">About 20 seconds</span></div></div>';
    var svg = root.querySelector('svg'), cap = root.querySelector('.tg-cap'), btn = root.querySelector('button');

    // static frame
    var k = Math.min(1.7, Math.max(1, 520 / (root.clientWidth || 800))), fs = function (n) { return Math.round(n * k); };
    [top, bot].forEach(function (p) {
      el('line', { x1: X0, y1: p.y0, x2: X1, y2: p.y0, stroke: C.axis, 'stroke-width': 2 }, svg);
      el('line', { x1: X0, y1: p.y0, x2: X0, y2: p.y1, stroke: C.axis, 'stroke-width': 2 }, svg);
    });
    for (var q = 1; q <= 5; q++) { var tk = el('text', { x: sx(q), y: bot.y0 + 8 + fs(17), fill: C.soft, 'font-size': fs(17), 'text-anchor': 'middle' }, svg); tk.textContent = q; }
    var ql = el('text', { x: X1, y: bot.y0 + 14 + fs(17) * 2.1, fill: C.soft, 'font-size': fs(18), 'text-anchor': 'end' }, svg); ql.textContent = 'quantity, q';
    var lt = el('text', { x: X0 + 10, y: top.y1 + 4, fill: C.tc, 'font-size': fs(22), 'font-weight': 700 }, svg); lt.textContent = 'Total cost, STC';
    var lb = el('text', { x: X0 + 10, y: bot.y1 + 4, fill: C.mc, 'font-size': fs(22), 'font-weight': 700 }, svg); lb.textContent = 'Marginal cost, SMC = slope of STC';
    el('path', { d: path(TC, 0, Q1, top), fill: 'none', stroke: C.tc, 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    var mcGhost = el('path', { d: path(MC, 0.3, 5.4, bot), fill: 'none', stroke: C.dim, 'stroke-width': 3, 'stroke-dasharray': '6 8', opacity: 0 }, svg);
    var mcTrace = el('path', { fill: 'none', stroke: C.mc, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, svg);
    var run = el('line', { stroke: C.soft, 'stroke-width': 2, 'stroke-dasharray': '4 6' }, svg);
    var rise = el('line', { stroke: C.soft, 'stroke-width': 2, 'stroke-dasharray': '4 6' }, svg);
    var cp = el('clipPath', { id: 'tg-clip' + (++uid) }, el('defs', {}, svg)); el('rect', { x: X0, y: top.y1 - 10, width: X1 - X0, height: top.y0 - top.y1 + 10 }, cp);
    var sec = el('line', { 'clip-path': 'url(#tg-clip' + uid + ')', stroke: C.sec, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, svg);
    var drop = el('line', { stroke: C.sec, 'stroke-width': 1.5, 'stroke-dasharray': '3 6', opacity: 0.7 }, svg);
    var A = el('circle', { r: 8, fill: C.sec, stroke: C.bg, 'stroke-width': 3 }, svg);
    var B = el('circle', { r: 7, fill: C.ink, stroke: C.bg, 'stroke-width': 3 }, svg);
    var M = el('circle', { r: 8, fill: C.mc, stroke: C.bg, 'stroke-width': 3, opacity: 0 }, svg);
    var read = el('text', { x: X0 + 10, y: top.y1 + 10 + fs(30), fill: C.ink, 'font-size': fs(24), 'font-weight': 700 }, svg);
    var read2 = el('text', { x: X0 + 10, y: top.y1 + 14 + fs(56), fill: C.soft, 'font-size': fs(18) }, svg);

    function secant(qa, dq) {
      var qb = qa + dq, ya = TC(qa), yb = TC(qb), m = (yb - ya) / dq, L = 1.3;
      var xa = qa - L, xb = qb + L;
      sec.setAttribute('x1', sx(xa)); sec.setAttribute('y1', sy(top, ya + m * (xa - qa)));
      sec.setAttribute('x2', sx(xb)); sec.setAttribute('y2', sy(top, ya + m * (xb - qa)));
      A.setAttribute('cx', sx(qa)); A.setAttribute('cy', sy(top, ya));
      B.setAttribute('cx', sx(qb)); B.setAttribute('cy', sy(top, yb));
      run.setAttribute('x1', sx(qa)); run.setAttribute('y1', sy(top, ya)); run.setAttribute('x2', sx(qb)); run.setAttribute('y2', sy(top, ya));
      rise.setAttribute('x1', sx(qb)); rise.setAttribute('y1', sy(top, ya)); rise.setAttribute('x2', sx(qb)); rise.setAttribute('y2', sy(top, yb));
      var show = dq > 0.05 ? 1 : 0; [B, run, rise].forEach(function (e) { e.setAttribute('opacity', show); });
      return m;
    }

    var raf = 0, t0 = 0;
    // timeline (ms)
    var T1 = 1500, T2 = 7500, T3 = 9500, T4 = 18500;
    function frame(now) {
      var t = now - t0, m;
      if (t < T2) { // act 1: shrink the secant
        var u = ease(Math.max(0, Math.min(1, (t - T1) / (T2 - T1))));
        var dq = 1.5 * Math.pow(0.004, u); // 1.5 down to 0.006
        m = secant(4, dq);
        read.textContent = 'slope = ' + m.toFixed(2);
        read2.textContent = '\u0394q = ' + (dq < 0.01 ? dq.toFixed(3) : dq.toFixed(2));
        cap.textContent = t < T1 ? 'The textbook\u2019s benchmark firm, at q = 4. Make more output: the extra cost per unit is the rise over the run.'
          : 'Now make the extra step smaller and smaller. The line settles into the tangent, and its slope settles at $26.';
      } else if (t < T3) { // pause on the tangent, drop to MC
        m = secant(4, 0.0001);
        read.textContent = 'slope = 26.00'; read2.textContent = 'SMC(4) = 26';
        var v = (t - T2) / (T3 - T2);
        M.setAttribute('opacity', 1); M.setAttribute('cx', sx(4)); M.setAttribute('cy', sy(bot, 26) + (1 - ease(v)) * -40);
        drop.setAttribute('x1', sx(4)); drop.setAttribute('y1', sy(top, TC(4))); drop.setAttribute('x2', sx(4)); drop.setAttribute('y2', sy(bot, 26));
        cap.textContent = 'That slope is marginal cost: at q = 4, the next unit costs $26. Plot it below.';
      } else { // act 2: slide the tangent, trace MC
        var w = ease(Math.min(1, (t - T3) / (T4 - T3)));
        var q = 4 + (w < 0.25 ? -w / 0.25 * 3.6 : -3.6 + (w - 0.25) / 0.75 * 5.0); // 4 -> 0.4 -> 5.4
        m = secant(q, 0.0001);
        var lo = w < 0.25 ? q : 0.4, hi = w < 0.25 ? 4 : q;
        mcTrace.setAttribute('d', path(MC, lo, Math.max(lo + 0.001, hi), bot));
        mcGhost.setAttribute('opacity', 0.6);
        M.setAttribute('cx', sx(q)); M.setAttribute('cy', sy(bot, MC(q)));
        drop.setAttribute('x1', sx(q)); drop.setAttribute('y1', sy(top, TC(q))); drop.setAttribute('x2', sx(q)); drop.setAttribute('y2', sy(bot, MC(q)));
        read.textContent = 'slope = ' + m.toFixed(2); read2.textContent = 'q = ' + q.toFixed(2);
        cap.textContent = q < 1.9 && w > 0.2 ? 'Where total cost flattens out, the slope is smallest: marginal cost bottoms out at about $4.67, near q = 1.33.'
          : w < 0.25 ? 'Slide the tangent along total cost. Wherever it goes, its slope is the height of marginal cost.'
          : 'Where total cost bends upward, the slope climbs, and so does marginal cost. Every point on SMC is a slope on STC.';
      }
      if (t < T4 + 400) raf = requestAnimationFrame(frame); else { btn.textContent = 'Replay'; btn.disabled = false; }
    }
    function reset() { cancelAnimationFrame(raf); mcTrace.setAttribute('d', ''); mcGhost.setAttribute('opacity', 0); M.setAttribute('opacity', 0); drop.setAttribute('x1', 0); drop.setAttribute('x2', 0); drop.setAttribute('y1', 0); drop.setAttribute('y2', 0); var m = secant(4, 1.5); read.textContent = 'slope = ' + m.toFixed(2); read2.textContent = '\u0394q = 1.50'; cap.textContent = 'How does a curve have a slope at a single point? Press play.'; }
    btn.addEventListener('click', function () { reset(); btn.textContent = 'Playing'; btn.disabled = true; t0 = performance.now(); raf = requestAnimationFrame(frame); });
    reset();
  }
  window.Tangent = { mount: mount };
})();
