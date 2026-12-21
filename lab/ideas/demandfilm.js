/* "Where the demand curve comes from": film-style, continuous. Week 3's own
   numbers: U = X^0.5 Y^0.5, I = $60, P_Y = $3, so X* = 30 / P_X, Y* = 10.
   P_X falls from $6 to $1.50; the budget line pivots out, the tangent
   indifference curve rides along, and each optimum drops into the lower panel
   to trace the demand curve. window.DemandFilm.mount(el). */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var I = 60, PY = 3, P0 = 6, P1 = 1.5;
  var C = { bg: '#16191d', axis: '#8a9399', ink: '#eef0ec', soft: '#a9b1b5', bud: '#f2b84b', ic: '#6cb4ee', dem: '#e8637a', dim: '#3a4046' };
  var W = 800, H = 720, X0 = 90, X1 = 760, XM = 26;
  var top = { y0: 320, y1: 40, v1: 24 }, bot = { y0: 640, y1: 400, v1: 7 };
  var sx = function (x) { return X0 + (X1 - X0) * x / XM; };
  var sy = function (p, v) { return p.y0 + (p.y1 - p.y0) * v / p.v1; };
  var ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (parent) parent.appendChild(e); return e; }
  function ic(px) { var u2 = 300 / px, d = '', first = true; for (var i = 0; i <= 120; i++) { var x = 1 + (XM - 1) * i / 120, y = u2 / x; if (y > 23.5) continue; d += (first ? 'M' : 'L') + sx(x).toFixed(1) + ' ' + sy(top, y).toFixed(1); first = false; } return d; }
  function demand(pa, pb) { var d = ''; for (var i = 0; i <= 100; i++) { var p = pa + (pb - pa) * i / 100; d += (i ? 'L' : 'M') + sx(30 / p).toFixed(1) + ' ' + sy(bot, p).toFixed(1); } return d; }
  var uid = 0;

  function css() {
    if (document.getElementById('df-css')) return;
    var s = document.createElement('style'); s.id = 'df-css';
    s.textContent = '.df{background:' + C.bg + ';border-radius:14px;padding:14px 14px 16px;color:' + C.ink + ';font-family:"Libre Franklin",system-ui,sans-serif}' +
      '.df svg{display:block;width:100%;height:auto}.df text{font-family:"Libre Franklin",system-ui,sans-serif}' +
      '.df-cap{min-height:3.2em;margin:6px 6px 12px;font-size:clamp(16px,2.2vw,20px);line-height:1.45}' +
      '.df-bar{display:flex;gap:10px;align-items:center;margin:0 6px}.df button{font:inherit;font-weight:700;font-size:15px;border:0;border-radius:999px;padding:9px 18px;background:#eef0ec;color:#16191d;cursor:pointer}' +
      '.df button:focus-visible{outline:3px solid ' + C.bud + ';outline-offset:2px}.df-t{color:' + C.soft + ';font-size:14px}';
    document.head.appendChild(s);
  }

  function mount(root) {
    css();
    root.innerHTML = '<div class="df"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Animation: the demand curve traced from the consumer optimum as the price falls"></svg><p class="df-cap" aria-live="polite"></p><div class="df-bar"><button type="button">Play</button><span class="df-t">About 18 seconds</span></div></div>';
    var svg = root.querySelector('svg'), cap = root.querySelector('.df-cap'), btn = root.querySelector('button');
    var k = Math.min(1.7, Math.max(1, 520 / (root.clientWidth || 800))), fs = function (n) { return Math.round(n * k); };
    var id = 'df-clip' + (++uid), cp = el('clipPath', { id: id }, el('defs', {}, svg));
    el('rect', { x: X0, y: top.y1 - 10, width: X1 - X0 + 2, height: top.y0 - top.y1 + 10 }, cp);

    [top, bot].forEach(function (p) {
      el('line', { x1: X0, y1: p.y0, x2: X1, y2: p.y0, stroke: C.axis, 'stroke-width': 2 }, svg);
      el('line', { x1: X0, y1: p.y0, x2: X0, y2: p.y1, stroke: C.axis, 'stroke-width': 2 }, svg);
    });
    [5, 10, 15, 20, 25].forEach(function (x) { var t = el('text', { x: sx(x), y: bot.y0 + 8 + fs(17), fill: C.soft, 'font-size': fs(17), 'text-anchor': 'middle' }, svg); t.textContent = x; });
    var xl = el('text', { x: X1, y: bot.y0 + 14 + fs(17) * 2.1, fill: C.soft, 'font-size': fs(18), 'text-anchor': 'end' }, svg); xl.textContent = 'quantity of X';
    [2, 4, 6].forEach(function (p) { var t = el('text', { x: X0 - 10, y: sy(bot, p) + fs(6), fill: C.soft, 'font-size': fs(16), 'text-anchor': 'end' }, svg); t.textContent = '$' + p; });
    var yl = el('text', { x: X0 + 10, y: top.y1 + 4, fill: C.soft, 'font-size': fs(19) }, svg); yl.textContent = 'Y';
    var pl = el('text', { x: X0 + 10, y: bot.y1 + 4, fill: C.dem, 'font-size': fs(22), 'font-weight': 700 }, svg); pl.textContent = 'Her demand for X';

    var trail = el('g', {}, svg);
    var icP = el('path', { fill: 'none', stroke: C.ic, 'stroke-width': 4, 'clip-path': 'url(#' + id + ')' }, svg);
    var bud = el('line', { stroke: C.bud, 'stroke-width': 4, 'stroke-linecap': 'round', 'clip-path': 'url(#' + id + ')' }, svg);
    var dGhost = el('path', { d: demand(P0, P1), fill: 'none', stroke: C.dim, 'stroke-width': 3, 'stroke-dasharray': '6 8', opacity: 0 }, svg);
    var dTrace = el('path', { fill: 'none', stroke: C.dem, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, svg);
    var drop = el('line', { stroke: C.soft, 'stroke-width': 1.5, 'stroke-dasharray': '3 6' }, svg);
    var pLine = el('line', { stroke: C.dem, 'stroke-width': 1.5, 'stroke-dasharray': '3 6', opacity: 0.7 }, svg);
    var opt = el('circle', { r: 8, fill: C.ink, stroke: C.bg, 'stroke-width': 3 }, svg);
    var dm = el('circle', { r: 8, fill: C.dem, stroke: C.bg, 'stroke-width': 3 }, svg);
    var lb = el('text', { x: X1, y: top.y1 + 10 + fs(28), fill: C.bud, 'font-size': fs(24), 'font-weight': 700, 'text-anchor': 'end' }, svg);
    var lb2 = el('text', { x: X1, y: top.y1 + 14 + fs(54), fill: C.soft, 'font-size': fs(18), 'text-anchor': 'end' }, svg);
    var icl = el('text', { fill: C.ic, 'font-size': fs(18), 'font-weight': 700 }, svg); icl.textContent = 'IC';

    function at(px, traceFrom) {
      var xI = I / px, x = 30 / px, y = 10;
      bud.setAttribute('x1', sx(0)); bud.setAttribute('y1', sy(top, I / PY)); bud.setAttribute('x2', sx(xI)); bud.setAttribute('y2', sy(top, 0));
      icP.setAttribute('d', ic(px));
      icl.setAttribute('x', sx(XM) - fs(26)); icl.setAttribute('y', sy(top, 300 / px / XM) - 10);
      opt.setAttribute('cx', sx(x)); opt.setAttribute('cy', sy(top, y));
      dm.setAttribute('cx', sx(x)); dm.setAttribute('cy', sy(bot, px));
      drop.setAttribute('x1', sx(x)); drop.setAttribute('y1', sy(top, y)); drop.setAttribute('x2', sx(x)); drop.setAttribute('y2', sy(bot, px));
      pLine.setAttribute('x1', sx(0)); pLine.setAttribute('y1', sy(bot, px)); pLine.setAttribute('x2', sx(x)); pLine.setAttribute('y2', sy(bot, px));
      lb.textContent = 'P\u2093 = $' + px.toFixed(2); lb2.textContent = 'she buys ' + x.toFixed(1) + ' units of X';
      if (traceFrom != null) dTrace.setAttribute('d', demand(traceFrom, px));
    }

    var raf = 0, t0 = 0, T1 = 2500, T2 = 13000, T3 = 17500, stamps;
    function frame(now) {
      var t = now - t0;
      if (t < T1) { at(P0); dTrace.setAttribute('d', ''); cap.textContent = 'At P\u2093 = $6 her budget line is steep. Her best bundle is where it just touches an indifference curve: 5 units of X.'; }
      else if (t < T2) {
        var u = ease((t - T1) / (T2 - T1)), px = P0 + (P1 - P0) * u;
        at(px, P0);
        stamps.forEach(function (s) { if (!s.done && px <= s.p) { s.done = true; el('circle', { cx: sx(30 / s.p), cy: sy(top, 10), r: 4.5, fill: C.soft, opacity: 0.8 }, trail); } });
        cap.textContent = px > 3.5 ? 'Now let the price of X fall. The budget line swings out, and the tangent point slides right.'
          : 'Each tangent point drops into the lower panel at its price. Together they trace her demand curve.';
      } else {
        at(P1, P0); dGhost.setAttribute('opacity', 0);
        cap.textContent = 'Every point on the demand curve is a best choice at one price. That is where the demand curve comes from.';
      }
      if (t < T3) raf = requestAnimationFrame(frame); else { btn.textContent = 'Replay'; btn.disabled = false; }
    }
    function reset() { cancelAnimationFrame(raf); trail.innerHTML = ''; dTrace.setAttribute('d', ''); at(P0); cap.textContent = 'Why does the demand curve slope down? Watch one consumer as the price of X falls. Press play.'; }
    btn.addEventListener('click', function () { reset(); stamps = [5, 4, 3, 2.5, 2].map(function (p) { return { p: p, done: false }; }); btn.textContent = 'Playing'; btn.disabled = true; t0 = performance.now(); raf = requestAnimationFrame(frame); });
    reset();
  }
  window.DemandFilm = { mount: mount };
})();
