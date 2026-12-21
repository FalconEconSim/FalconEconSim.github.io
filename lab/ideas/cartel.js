/* The Cartel Game: a short repeated prisoner's dilemma for EC224.
   Usage: CartelGame.mount(element). Builds its own DOM and scoped CSS (cg- prefix).
   Payoffs are the course's OPEC example (Week 9 flashcards):
   both keep the quota 900 each, cheat vs keep 1200 / 300, both cheat 600 each. */
(function () {
  'use strict';

  var PAY = { KK: [900, 900], CK: [1200, 300], KC: [300, 1200], CC: [600, 600] };
  var ROUNDS = 6;

  var RIVALS = [
    {
      key: 'copycat', name: 'Copycat',
      reveal: 'Your rival was a Copycat: it kept the deal in round 1, then did whatever you did the round before.',
      meaning: 'Every cheat gets punished next round, so steady cooperation pays best. Economists call this tit-for-tat.',
      move: function (you, r) { return r === 0 ? 'K' : you[r - 1]; }
    },
    {
      key: 'always', name: 'Always cheats',
      reveal: 'Your rival always cheats, no matter what you do.',
      meaning: 'With no hope of cooperation, cheating back is your best response, just like the one-shot game.',
      move: function () { return 'C'; }
    },
    {
      key: 'grudge', name: 'Holds a grudge',
      reveal: 'Your rival held a grudge: it kept the deal until you cheated once, then cheated every round after.',
      meaning: 'One cheat ends the cartel for good. That threat is what keeps members in line (a grim trigger strategy).',
      move: function (you) { return you.indexOf('C') >= 0 ? 'C' : 'K'; }
    }
  ];

  var CSS = [
    '.cg{--cg-paper:#eff1ee;--cg-raised:#fff;--cg-ink:#14181b;--cg-soft:#4a5257;--cg-line:#d3d8d4;',
    '--cg-plum:#7a1f5c;--cg-plum-d:#63174a;--cg-plum-w:#f3e6ee;--cg-green:#256647;--cg-green-w:#e2efe7;',
    '--cg-red:#b3412c;--cg-red-w:#f8e5df;',
    'font-family:"Libre Franklin",system-ui,sans-serif;color:var(--cg-ink);background:var(--cg-raised);',
    'border:1px solid var(--cg-line);border-radius:14px;padding:28px;max-width:920px;margin:0 auto;box-sizing:border-box;line-height:1.5;font-size:16px}',
    '.cg *,.cg *::before,.cg *::after{box-sizing:border-box}',
    '.cg h3{font-size:26px;line-height:1.15;margin:0 0 10px;font-weight:800;letter-spacing:-.005em}',
    '.cg p{margin:0 0 10px}',
    '.cg-kicker{color:var(--cg-plum);font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase;margin:0 0 6px}',
    '.cg-soft{color:var(--cg-soft)}',
    '.cg-screen{animation:cg-in .35s ease both}',
    '@keyframes cg-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
    /* buttons */
    '.cg-btn{font:inherit;font-weight:700;font-size:16px;border-radius:999px;padding:12px 22px;cursor:pointer;',
    'border:2px solid transparent;transition:background .15s,border-color .15s,color .15s,transform .1s,opacity .15s;line-height:1.2}',
    '.cg-btn:active{transform:translateY(1px)}',
    '.cg-btn:focus-visible{outline:3px solid var(--cg-plum);outline-offset:3px}',
    '.cg-btn-main{background:var(--cg-plum);color:#fff}',
    '.cg-btn-main:hover{background:var(--cg-plum-d)}',
    '.cg-btn-keep{background:var(--cg-green-w);color:var(--cg-green);border-color:var(--cg-green)}',
    '.cg-btn-keep:hover{background:var(--cg-green);color:#fff}',
    '.cg-btn-cheat{background:var(--cg-red-w);color:var(--cg-red);border-color:var(--cg-red)}',
    '.cg-btn-cheat:hover{background:var(--cg-red);color:#fff}',
    '.cg-btn[aria-disabled="true"]{opacity:.45;cursor:default;pointer-events:none}',
    '.cg-actions{display:flex;gap:12px;flex-wrap:wrap}',
    '.cg-actions .cg-btn{flex:1 1 180px;padding:12px 14px;white-space:nowrap}',
    /* layout */
    '.cg-top{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:16px}',
    '.cg-round{font-weight:700;font-size:15px;color:var(--cg-soft)}',
    '.cg-round b{color:var(--cg-ink)}',
    '.cg-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:28px;align-items:start}',
    '.cg-intro{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:center}',
    /* firm cards */
    '.cg-firms{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}',
    '.cg-firm{background:var(--cg-paper);border:1px solid var(--cg-line);border-radius:12px;padding:14px 14px 12px;text-align:center}',
    '.cg-firm-name{font-size:13px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cg-soft)}',
    '.cg-chip{margin:10px auto 8px;height:44px;border-radius:999px;display:flex;align-items:center;justify-content:center;',
    'font-weight:800;font-size:15px;background:var(--cg-raised);border:2px dashed var(--cg-line);color:var(--cg-soft);',
    'transition:background .2s,border-color .2s,color .2s,transform .25s}',
    '.cg-chip.cg-k{background:var(--cg-green);border:2px solid var(--cg-green);color:#fff}',
    '.cg-chip.cg-c{background:var(--cg-red);border:2px solid var(--cg-red);color:#fff}',
    '.cg-chip.cg-flip{transform:rotateX(90deg)}',
    '.cg-dots span{display:inline-block;width:7px;height:7px;margin:0 3px;border-radius:50%;background:var(--cg-soft);animation:cg-dot .9s infinite ease-in-out}',
    '.cg-dots span:nth-child(2){animation-delay:.15s}.cg-dots span:nth-child(3){animation-delay:.3s}',
    '@keyframes cg-dot{0%,80%,100%{opacity:.25;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}',
    '.cg-total{font-size:28px;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1}',
    '.cg-total-l{font-size:12px;color:var(--cg-soft)}',
    '.cg-gain{display:inline-block;font-size:13px;font-weight:700;color:var(--cg-soft);min-height:1.2em;transition:opacity .3s}',
    /* feedback */
    '.cg .cg-say{min-height:3em;margin:14px 0 0;font-size:16px}',
    '.cg-say b.cg-k{color:var(--cg-green)}.cg-say b.cg-c{color:var(--cg-red)}',
    /* matrix */
    '.cg-mx{width:100%;border-collapse:separate;border-spacing:6px;table-layout:fixed;margin:-6px}',
    '.cg-mx th{font-size:13px;font-weight:700;color:var(--cg-soft);padding:2px 4px;text-align:center}',
    '.cg-mx th.cg-rowh{text-align:right;width:27%}',
    '.cg-mx .cg-corner{font-weight:600;font-size:12px;text-align:right;line-height:1.25}',
    '.cg-mx td{background:var(--cg-paper);border:2px solid transparent;border-radius:10px;padding:10px 6px;text-align:center;',
    'transition:background .3s,border-color .3s,transform .3s,opacity .3s;font-variant-numeric:tabular-nums}',
    '.cg-mx td .cg-py{display:block;font-weight:800;font-size:17px;line-height:1.2}',
    '.cg-mx td .cg-pr{display:block;font-size:13px;color:var(--cg-soft)}',
    '.cg-mx.cg-dim td{opacity:.55}',
    '.cg-mx td.cg-lit{opacity:1;background:var(--cg-plum-w);border-color:var(--cg-plum);transform:scale(1.03)}',
    '.cg-kk{color:var(--cg-green)}.cg-cc{color:var(--cg-red)}',
    '.cg-cap{font-size:13px;color:var(--cg-soft);margin:8px 0 0}',
    /* history */
    '.cg-hist{margin-top:22px}',
    '.cg-hist-row{display:grid;grid-template-columns:52px repeat(6,1fr);gap:6px;align-items:center;margin-bottom:6px}',
    '.cg-hist-row>span:first-child{font-size:12px;font-weight:700;color:var(--cg-soft);text-transform:uppercase;letter-spacing:.04em}',
    '.cg-h{height:26px;border-radius:7px;background:var(--cg-paper);border:1px dashed var(--cg-line);font-size:12px;font-weight:800;',
    'display:flex;align-items:center;justify-content:center;color:#fff;transition:background .25s}',
    '.cg-h.cg-k{background:var(--cg-green);border:1px solid var(--cg-green)}',
    '.cg-h.cg-c{background:var(--cg-red);border:1px solid var(--cg-red)}',
    '.cg-h.cg-now{border:2px solid var(--cg-plum)}',
    /* end-of-match panel */
    '.cg-panel{background:var(--cg-plum-w);border-left:4px solid var(--cg-plum);border-radius:10px;padding:16px 18px;margin-top:4px}',
    '.cg-panel .cg-btn{margin-top:6px}',
    '.cg-score{display:flex;gap:18px;flex-wrap:wrap;font-weight:700;margin:4px 0 10px;font-variant-numeric:tabular-nums}',
    /* final */
    '.cg-table{width:100%;border-collapse:collapse;margin:6px 0 18px;font-variant-numeric:tabular-nums}',
    '.cg-table th,.cg-table td{padding:9px 8px;border-bottom:1px solid var(--cg-line);text-align:right}',
    '.cg-table th:first-child,.cg-table td:first-child{text-align:left}',
    '.cg-table th{font-size:13px;color:var(--cg-soft);font-weight:700}',
    '.cg-table tfoot td{font-weight:800;border-bottom:0}',
    '.cg-lesson{border-left:4px solid var(--cg-green);padding:2px 0 2px 14px;margin:0 0 12px}',
    '.cg-lesson.cg-warn{border-color:var(--cg-red)}',
    '.cg-final{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:32px;align-items:start}',
    '@media (max-width:720px){',
    '.cg{padding:18px 14px;border-radius:12px}',
    '.cg h3{font-size:22px}',
    '.cg-grid,.cg-intro,.cg-final{grid-template-columns:1fr;gap:20px}',
    '.cg-total{font-size:24px}',
    '.cg-mx td{padding:8px 3px}.cg-mx td .cg-py{font-size:15px}',
    '.cg-hist-row{grid-template-columns:44px repeat(6,1fr);gap:4px}',
    '.cg-actions .cg-btn{flex:1 1 130px;padding:12px 12px;white-space:normal}',
    '}',
    '@media (prefers-reduced-motion:reduce){.cg *{animation:none!important;transition:none!important}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('cg-style')) return;
    var s = document.createElement('style');
    s.id = 'cg-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function money(n) { return '$' + n.toLocaleString('en-US'); }
  function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function matrixHTML() {
    function cell(y, r) {
      var p = PAY[y + r];
      var cls = y + r === 'KK' ? ' cg-kk' : (y + r === 'CC' ? ' cg-cc' : '');
      return '<td data-cell="' + y + r + '"><span class="cg-py' + cls + '">' + money(p[0]) + '</span>' +
        '<span class="cg-pr">rival ' + money(p[1]) + '</span></td>';
    }
    return '<table class="cg-mx" aria-label="Profit each round. Rows are your choice, columns are the rival\'s choice.">' +
      '<thead><tr><th class="cg-rowh cg-corner">You \u2193<br>Rival \u2192</th><th scope="col">Keeps deal</th><th scope="col">Cheats</th></tr></thead>' +
      '<tbody><tr><th scope="row" class="cg-rowh">Keep deal</th>' + cell('K', 'K') + cell('K', 'C') + '</tr>' +
      '<tr><th scope="row" class="cg-rowh">Cheat</th>' + cell('C', 'K') + cell('C', 'C') + '</tr></tbody></table>';
  }

  function mount(el) {
    if (!el) return;
    injectCSS();
    el.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'cg';
    el.appendChild(root);

    var S = { match: 0, you: [], riv: [], tY: 0, tR: 0, results: [], busy: false };
    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, reduced() ? Math.min(ms, 60) : ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function $(sel) { return root.querySelector(sel); }

    function screenIntro() {
      clearTimers();
      root.innerHTML =
        '<div class="cg-screen cg-intro">' +
        '<div><p class="cg-kicker">Weeks 9 and 10 \u00b7 Try it</p>' +
        '<h3>The Cartel Game</h3>' +
        '<p>You and a rival oil producer agree to restrict output so prices stay high.</p>' +
        '<p>Each round you each choose: keep the deal, or cheat and pump more.</p>' +
        '<p>You will face 3 rivals for ' + ROUNDS + ' rounds each, and each rival has a hidden strategy.</p>' +
        '<p class="cg-soft">Your goal: earn as much total profit as you can.</p>' +
        '<div class="cg-actions" style="margin-top:16px"><button type="button" class="cg-btn cg-btn-main" data-go>Start match 1</button></div></div>' +
        '<div>' + matrixHTML() +
        '<p class="cg-cap">Profit per round. Big number is yours, small number is the rival\'s. Same numbers as the OPEC example in Week 9.</p></div>' +
        '</div>';
      $('[data-go]').addEventListener('click', function () { startMatch(0, true); });
    }

    function startMatch(i, focus) {
      clearTimers();
      S.match = i; S.you = []; S.riv = []; S.tY = 0; S.tR = 0; S.busy = false;
      var hist = function (who) {
        var h = '<div class="cg-hist-row"><span>' + who + '</span>';
        for (var r = 0; r < ROUNDS; r++) h += '<span class="cg-h" data-h="' + who + r + '"></span>';
        return h + '</div>';
      };
      root.innerHTML =
        '<div class="cg-screen">' +
        '<div class="cg-top"><p class="cg-kicker" style="margin:0">Match ' + (i + 1) + ' of ' + RIVALS.length + ' \u00b7 Rival ' + (i + 1) + '</p>' +
        '<span class="cg-round" data-round></span></div>' +
        '<div class="cg-grid"><div>' +
        '<div class="cg-firms">' +
        '<div class="cg-firm"><div class="cg-firm-name">You</div><div class="cg-chip" data-chip="you">Your move</div>' +
        '<div class="cg-total" data-total="you">$0</div><div class="cg-total-l">total profit <span class="cg-gain" data-gain="you"></span></div></div>' +
        '<div class="cg-firm"><div class="cg-firm-name">Rival ' + (i + 1) + '</div><div class="cg-chip" data-chip="riv">?</div>' +
        '<div class="cg-total" data-total="riv">$0</div><div class="cg-total-l">total profit <span class="cg-gain" data-gain="riv"></span></div></div>' +
        '</div>' +
        '<div data-zone><div class="cg-actions" role="group" aria-label="Your move">' +
        '<button type="button" class="cg-btn cg-btn-keep" data-move="K">Keep the deal</button>' +
        '<button type="button" class="cg-btn cg-btn-cheat" data-move="C">Cheat (produce more)</button></div>' +
        '<p class="cg-say" data-say aria-live="polite"></p></div>' +
        '</div><div>' + matrixHTML() +
        '<div class="cg-hist" aria-hidden="true">' + hist('You') + hist('Rival') + '<p class="cg-cap">K kept the deal, C cheated.</p></div>' +
        '</div></div></div>';
      root.querySelectorAll('[data-move]').forEach(function (b) {
        b.addEventListener('click', function () { play(b.getAttribute('data-move')); });
      });
      setRound();
      $('[data-say]').textContent = i === 0
        ? 'Round 1. Make your first move.'
        : 'New rival, new hidden strategy. Make your first move.';
      if (focus) $('[data-move="K"]').focus();
    }

    function setRound() {
      var r = Math.min(S.you.length + 1, ROUNDS);
      $('[data-round]').innerHTML = 'Round <b>' + r + '</b> of ' + ROUNDS;
      root.querySelectorAll('.cg-h').forEach(function (h) { h.classList.remove('cg-now'); });
      if (S.you.length < ROUNDS) {
        var a = root.querySelector('[data-h="You' + S.you.length + '"]');
        if (a) a.classList.add('cg-now');
      }
    }

    function setChip(who, m) {
      var c = $('[data-chip="' + who + '"]');
      c.className = 'cg-chip' + (m === 'K' ? ' cg-k' : m === 'C' ? ' cg-c' : '');
      c.textContent = m === 'K' ? 'Keeps deal' : m === 'C' ? 'Cheats' : (who === 'riv' ? '?' : 'Your move');
    }

    function countUp(node, from, to) {
      if (reduced()) { node.textContent = money(to); return; }
      var t0 = null, dur = 450;
      function step(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur);
        var e = 1 - Math.pow(1 - k, 3);
        node.textContent = money(Math.round((from + (to - from) * e) / 10) * 10);
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    function lock(on) {
      S.busy = on;
      root.querySelectorAll('[data-move]').forEach(function (b) { b.setAttribute('aria-disabled', on ? 'true' : 'false'); });
    }

    function play(m) {
      if (S.busy || S.you.length >= ROUNDS) return;
      lock(true);
      var r = S.you.length;
      var rm = RIVALS[S.match].move(S.you, r);
      S.you.push(m); S.riv.push(rm);
      setChip('you', m);
      $('[data-gain="you"]').textContent = '';
      $('[data-gain="riv"]').textContent = '';
      var mx = $('.cg-mx');
      mx.classList.remove('cg-dim');
      root.querySelectorAll('.cg-mx td').forEach(function (td) { td.classList.remove('cg-lit'); });
      var rc = $('[data-chip="riv"]');
      rc.className = 'cg-chip';
      rc.innerHTML = '<span class="cg-dots" aria-label="Rival is deciding"><span></span><span></span><span></span></span>';
      $('[data-say]').textContent = 'Rival ' + (S.match + 1) + ' is deciding\u2026';

      later(function () {
        rc.classList.add('cg-flip');
        later(function () {
          setChip('riv', rm);
          rc.classList.add('cg-flip');
          void rc.offsetWidth;
          rc.classList.remove('cg-flip');
          resolve(m, rm, r);
        }, 180);
      }, 650);
    }

    function resolve(m, rm, r) {
      var p = PAY[m + rm];
      var oy = S.tY, or = S.tR;
      S.tY += p[0]; S.tR += p[1];
      $('.cg-mx').classList.add('cg-dim');
      $('[data-cell="' + m + rm + '"]').classList.add('cg-lit');
      countUp($('[data-total="you"]'), oy, S.tY);
      countUp($('[data-total="riv"]'), or, S.tR);
      $('[data-gain="you"]').textContent = '+' + money(p[0]);
      $('[data-gain="riv"]').textContent = '+' + money(p[1]);
      var hy = root.querySelector('[data-h="You' + r + '"]'), hr = root.querySelector('[data-h="Rival' + r + '"]');
      hy.classList.add(m === 'K' ? 'cg-k' : 'cg-c'); hy.textContent = m;
      hr.classList.add(rm === 'K' ? 'cg-k' : 'cg-c'); hr.textContent = rm;

      var say = {
        KK: 'You both <b class="cg-k">kept the deal</b>. High prices, ' + money(900) + ' each.',
        CK: 'You <b class="cg-c">cheated</b> while they held back. You take ' + money(1200) + ', they get ' + money(300) + '.',
        KC: 'They <b class="cg-c">cheated</b> on you. You get ' + money(300) + ', they take ' + money(1200) + '.',
        CC: 'You <b class="cg-c">both cheated</b>. Prices fell, ' + money(600) + ' each.'
      }[m + rm];
      var sayEl = $('[data-say]');
      sayEl.innerHTML = say;
      if (S.you.length >= ROUNDS) {
        later(endMatch, 900);
      } else {
        if (S.you.length === ROUNDS - 1) sayEl.innerHTML = say + ' Next round is the last one.';
        setRound();
        later(function () { lock(false); }, 250);
      }
    }

    function endMatch() {
      var R = RIVALS[S.match];
      var youCheated = S.you.indexOf('C') >= 0;
      var lastCheat = S.you[ROUNDS - 1] === 'C';
      var personal = '';
      if (R.key === 'copycat') {
        personal = !youCheated ? 'You never cheated, so you both earned the full cartel profit every round.'
          : (lastCheat && S.you.slice(0, ROUNDS - 1).indexOf('C') < 0 ? 'You only cheated in the last round, when it could not copy you back.'
            : (lastCheat ? 'Each time you cheated before the last round, it hit back the very next round.' : 'Each time you cheated, it hit back the very next round.'));
      } else if (R.key === 'always') {
        personal = S.you.indexOf('K') < 0 ? 'You cheated every round too, which was the best you could do.'
          : 'Each round you kept the deal, you earned only ' + money(300) + ' while it took ' + money(1200) + '.';
      } else {
        personal = !youCheated ? 'You never crossed it, so the cartel held all ' + ROUNDS + ' rounds.'
          : (S.you.indexOf('C') === ROUNDS - 1 ? 'You cheated only in the final round, so the grudge never got a chance to bite.'
            : 'Once you cheated in round ' + (S.you.indexOf('C') + 1) + ', it never trusted you again.');
      }
      S.results.push({ name: R.name, you: S.tY, riv: S.tR, lastCheat: lastCheat });
      $('.cg-round').innerHTML = 'Match over';
      root.querySelectorAll('.cg-h').forEach(function (h) { h.classList.remove('cg-now'); });
      var last = S.match === RIVALS.length - 1;
      $('[data-zone]').innerHTML =
        '<div class="cg-panel cg-screen" aria-live="polite">' +
        '<p class="cg-kicker">Rival ' + (S.match + 1) + ' revealed</p>' +
        '<p><b>' + R.reveal + '</b></p>' +
        '<p>' + personal + '</p>' +
        '<p class="cg-soft">' + R.meaning + '</p>' +
        '<div class="cg-score"><span>You ' + money(S.tY) + '</span><span class="cg-soft">Rival ' + money(S.tR) + '</span>' +
        '</div><p class="cg-soft" style="font-size:14px">Keeping the deal all ' + ROUNDS + ' rounds pays ' + money(900 * ROUNDS) + ' each.</p>' +
        '<button type="button" class="cg-btn cg-btn-main" data-next>' + (last ? 'See your results' : 'Next rival') + '</button>' +
        '</div>';
      var nb = $('[data-next]');
      nb.addEventListener('click', function () { if (last) screenFinal(); else startMatch(S.match + 1, true); });
      nb.focus({ preventScroll: true });
    }

    function screenFinal() {
      clearTimers();
      var tY = 0, tR = 0, rows = '', lastCheats = 0;
      S.results.forEach(function (x) {
        tY += x.you; tR += x.riv; if (x.lastCheat) lastCheats++;
        rows += '<tr><td>' + x.name + '</td><td>' + money(x.you) + '</td><td>' + money(x.riv) + '</td></tr>';
      });
      var lastNote = lastCheats > 0
        ? 'You cheated in the final round in ' + lastCheats + ' of ' + RIVALS.length + ' matches, where nothing could punish it.'
        : 'You never cheated in a final round, but nothing could have punished you if you had.';
      root.innerHTML =
        '<div class="cg-screen cg-final">' +
        '<div><p class="cg-kicker">All 3 matches done</p><h3>How you did</h3>' +
        '<table class="cg-table"><thead><tr><th>Opponent</th><th>You</th><th>Rival</th></tr></thead><tbody>' + rows +
        '</tbody><tfoot><tr><td>Total</td><td>' + money(tY) + '</td><td>' + money(tR) + '</td></tr></tfoot></table>' +
        '<button type="button" class="cg-btn cg-btn-main" data-again>Play again</button></div>' +
        '<div><p class="cg-kicker">What this shows</p>' +
        '<p class="cg-lesson cg-warn">Played once, cheating is a dominant strategy: ' + money(1200) + ' beats ' + money(900) + ', and ' + money(600) + ' beats ' + money(300) + '.</p>' +
        '<p class="cg-lesson">Played again and again, a rival who punishes (the Copycat, the Grudge) makes keeping the deal pay, which is how cartels like OPEC can hold together.</p>' +
        '<p class="cg-lesson cg-warn"><b>The catch: a known last round.</b> ' + lastNote +
        ' If round ' + ROUNDS + ' is a sure cheat, round ' + (ROUNDS - 1) + ' has nothing left to protect, and by backward induction the deal unravels all the way to round 1.</p>' +
        '<p class="cg-soft" style="font-size:14px">That is why cartels hold up better when no one knows which round is the last.</p>' +
        '</div></div>';
      var b = $('[data-again]');
      b.addEventListener('click', function () { S.results = []; startMatch(0, true); });
      b.focus({ preventScroll: true });
    }

    screenIntro();
    return { restart: function () { S.results = []; screenIntro(); } };
  }

  window.CartelGame = { mount: mount };
})();
