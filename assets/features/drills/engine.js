/* ============================================================================
 * EC224 Practice Problems: the checking engine and the page UI.
 *
 * Optional feature "drills" (see assets/features/features.js). Loaded only by
 * practice-problems.html. Each week's problem generators live in weekN.js and
 * register themselves with
 *
 *     Drills.add(week, { id, title, gen: function (g) { return problem; } })
 *
 * where g is a seeded random source (g.int, g.pick, g.chance) and a problem is
 *
 *     { text:  'statement HTML, math in \( \)',
 *       steps: [ step, ... ],
 *       solution: [ 'HTML paragraph', ... ],
 *       data: { raw parameters, used by the test script } }
 *
 * A numeric step:  Drills.num(id, prompt, answer, opts)
 *   opts.dp        decimals the student should round to (default 2)
 *   opts.pre/post  text shown before/after the box ('$', 'units', '%')
 *   opts.hint      HTML
 *   opts.mistakes  [[value, 'message'], ...]  known wrong answers
 *   opts.uses      ids of earlier steps this one is computed from
 *   opts.carry     function (v) -> the right value of this step given the
 *                  values v[id] of the earlier steps. v holds the student's
 *                  own answers where given, so an answer that is wrong but
 *                  follows from a wrong earlier answer is called that.
 * A choice step:   Drills.pick(id, prompt, [[value, label], ...], answer, opts)
 *   opts.mistakes  [[value, 'message'], ...] keyed by option value
 *
 * Works in node too (no DOM): the test script loads this file and the week
 * files and calls Drills.make(week, id, seed).
 * ==========================================================================*/
(function (root) {
  'use strict';
  var D = root.Drills = root.Drills || {};
  var registry = D.registry = D.registry || {};

  D.weekTitles = {
    1: 'Mathematical Review, Utility, Preferences, and Indifference Curves',
    2: 'Indifference Curves, Budget Constraints, and the Consumer Optimum',
    3: 'Demand Theory: Price Changes and Income Effects',
    4: 'Elasticity, Revenue, and Consumer Surplus',
    5: 'Production Theory',
    6: 'Production Costs',
    7: 'Profit Maximization and the Competitive Firm',
    8: 'Welfare, Monopoly, and Price Discrimination',
    9: 'Non-Linear Pricing, Natural Monopoly, and Game Theory',
    10: 'Oligopoly Models and Spatial Competition',
    11: 'Public Goods and Externalities',
    12: 'Adverse Selection and Moral Hazard'
  };

  D.add = function (week, type) {
    type.week = week;
    (registry[week] = registry[week] || []).push(type);
    return type;
  };
  D.weeks = function () {
    return Object.keys(registry).map(Number).filter(function (w) { return registry[w].length; }).sort(function (a, b) { return a - b; });
  };
  D.types = function (week) { return registry[week] || []; };
  D.type = function (week, id) {
    var l = registry[week] || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  };

  /* ---------- random numbers (seeded, so the tests can replay a problem) ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rng(seed) {
    var f = mulberry32(seed >>> 0);
    return {
      f: f,
      int: function (a, b) { return a + Math.floor(f() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(f() * arr.length)]; },
      chance: function (p) { return f() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(f() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
      }
    };
  }
  D.rng = rng;

  /* ---------- formatting helpers for the generators ---------- */
  function round(x, dp) {
    var m = Math.pow(10, dp);
    return Math.round(x * m + (x >= 0 ? 1e-9 : -1e-9)) / m;
  }
  // a number for display: rounded to dp places, trailing zeros dropped, no "-0"
  function n(x, dp) {
    if (dp == null) dp = 2;
    var r = round(x, dp);
    if (r === 0) r = 0;
    var s = r.toFixed(dp);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  // same, with thousands separators for prose (1,600)
  function nc(x, dp) {
    var s = n(x, dp), neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var p = s.split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '−' : '') + p.join('.');
  }
  // money in prose: $1,600 or $12.50 (two decimals when there are cents)
  function usd(x) {
    var r = round(x, 2);
    var s = Math.abs(r - Math.round(r)) < 1e-9 ? nc(r, 0) : nc(r, 2).replace(/\.(\d)$/, '.$10');
    if (s.charAt(0) === '−') return '−$' + s.slice(1);
    return '$' + s;
  }
  // a linear or polynomial expression for math: poly(120, [-4, 'P']) -> "120 - 4P"
  function poly() {
    var parts = [], first = true;
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i], c, v;
      if (Array.isArray(a)) { c = a[0]; v = a[1]; } else { c = a; v = ''; }
      if (Math.abs(c) < 1e-12) continue;
      var mag = Math.abs(c), body;
      if (v && Math.abs(mag - 1) < 1e-12) body = v;
      else body = n(mag, 4) + v;
      if (first) parts.push((c < 0 ? '-' : '') + body);
      else parts.push((c < 0 ? ' - ' : ' + ') + body);
      first = false;
    }
    return parts.length ? parts.join('') : '0';
  }
  // a fraction in TeX if it is not a whole number: 1/3 -> \tfrac{1}{3}
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function frac(p, q) {
    var g0 = gcd(p, q) || 1; p /= g0; q /= g0;
    if (q < 0) { p = -p; q = -q; }
    if (q === 1) return String(p);
    return (p < 0 ? '-' : '') + '\\tfrac{' + Math.abs(p) + '}{' + q + '}';
  }
  D.util = { round: round, n: n, nc: nc, usd: usd, poly: poly, frac: frac, gcd: gcd };

  /* ---------- step constructors ---------- */
  D.num = function (id, prompt, ans, o) {
    o = o || {};
    return { kind: 'num', id: id, prompt: prompt, ans: ans, dp: o.dp == null ? 2 : o.dp,
      pre: o.pre || '', post: o.post || '', hint: o.hint || '', mistakes: o.mistakes || [],
      uses: o.uses || [], carry: o.carry || null, tol: o.tol, note: o.note };
  };
  D.pick = function (id, prompt, options, ans, o) {
    o = o || {};
    return { kind: 'pick', id: id, prompt: prompt, options: options, ans: ans,
      hint: o.hint || '', mistakes: o.mistakes || [], uses: o.uses || [], carry: o.carry || null };
  };

  /* ---------- parsing and checking ---------- */
  // Accepts -2, −2, 2.5, .5, 1/2, -3/4, $12, 1,600, 12%, "q = 12"
  function parseNum(s) {
    if (s == null) return NaN;
    s = String(s).trim();
    s = s.replace(/[−‒–—﹣－]/g, '-');
    s = s.replace(/^[A-Za-z_*Δ ]{1,12}=\s*/, '').replace(/^=\s*/, '');
    s = s.replace(/\s+/g, '').replace(/\$/g, '').replace(/%$/, '');
    // a comma followed by exactly three digits is a thousands separator, any other comma a decimal point
    s = s.replace(/,(?=\d{3}(\D|$))/g, '').replace(/,/g, '.');
    s = s.replace(/^\+/, '');
    var num = /^-?(\d+\.?\d*|\.\d+)$/;
    if (num.test(s)) return parseFloat(s);
    var m = /^(-?)(\d+\.?\d*|\.\d+)\/(-?)(\d+\.?\d*|\.\d+)$/.exec(s);
    if (m) {
      var d = parseFloat(m[4]);
      if (d === 0) return NaN;
      var v = parseFloat(m[2]) / d;
      return (m[1] === '-') !== (m[3] === '-') ? -v : v;
    }
    m = /^-?\((-?(\d+\.?\d*|\.\d+))\/(\d+\.?\d*|\.\d+)\)$/.exec(s);
    if (m) { var w = parseFloat(m[1]) / parseFloat(m[3]); return s.charAt(0) === '-' ? -w : w; }
    return NaN;
  }
  D.parseNum = parseNum;

  function tolOf(step, ref) {
    if (step.tol != null) return step.tol;
    var r = ref == null ? step.ans : ref;
    return Math.max(0.5 * Math.pow(10, -step.dp) + 1e-9, 0.001 * Math.abs(r));
  }
  D.tolOf = tolOf;
  function close(step, a, b) { return Math.abs(a - b) <= tolOf(step, b); }

  // Drop any listed mistake that would equal the right answer for these numbers,
  // so a correct answer is never diagnosed as a mistake.
  function clean(p) {
    p.steps.forEach(function (s) {
      if (s.kind === 'num') {
        s.mistakesRaw = s.mistakes.slice();
        s.mistakes = s.mistakes.filter(function (m) {
          return isFinite(m[0]) && Math.abs(m[0] - s.ans) > 2.5 * tolOf(s);
        });
      } else {
        s.mistakesRaw = s.mistakes.slice();
        s.mistakes = s.mistakes.filter(function (m) { return m[0] !== s.ans; });
      }
    });
    return p;
  }

  D.make = function (week, id, seed) {
    var t = D.type(week, id);
    if (!t) throw new Error('no problem type ' + week + '/' + id);
    var p = t.gen(rng(seed));
    p.type = t; p.seed = seed;
    return clean(p);
  };

  function stepIndex(p, id) {
    for (var i = 0; i < p.steps.length; i++) if (p.steps[i].id === id) return i;
    return -1;
  }

  /* Check one answer.
   *   p        the problem
   *   i        step index
   *   raw      what the student typed (or the chosen option value)
   *   answers  { stepId: { v: parsedValue, ok: bool } } for steps already checked
   * Returns { ok, kind: 'ok'|'mistake'|'carry'|'sign'|'close'|'pct'|'wrong'|'empty'|'bad', msg } */
  D.check = function (p, i, raw, answers) {
    var s = p.steps[i];
    answers = answers || {};
    if (s.kind === 'pick') {
      if (raw == null || raw === '') return { ok: false, kind: 'empty', msg: 'Choose one of the options first.' };
      if (raw === s.ans) return { ok: true, kind: 'ok', msg: 'Correct.' };
      for (var k = 0; k < s.mistakes.length; k++) if (s.mistakes[k][0] === raw) return { ok: false, kind: 'mistake', msg: s.mistakes[k][1] };
      var cf = carryCheck(p, s, raw, answers);
      if (cf) return cf;
      return { ok: false, kind: 'wrong', msg: 'Open the hint for this step: it shows the idea to use.' };
    }
    if (raw == null || String(raw).trim() === '') return { ok: false, kind: 'empty', msg: 'Type an answer first.' };
    var v = parseNum(raw);
    if (!isFinite(v)) return { ok: false, kind: 'bad', msg: 'Enter a number, for example 12, −2.5 or 3/4.' };
    if (close(s, v, s.ans)) return { ok: true, kind: 'ok', msg: 'Correct.', v: v };
    // the right number in the wrong box: it is another step's answer (pilot S32 typed K* where L* was asked)
    var other = -1;
    for (var q = 0; q < p.steps.length; q++) {
      var t = p.steps[q];
      if (q !== i && t.kind === 'num' && Math.abs(t.ans - s.ans) > 1e-9 && close(s, v, t.ans)) { other = q; break; }
    }
    var otherNote = other < 0 ? '' : ' It is also the answer to step ' + (other + 1) + ', so check which quantity this step asks for.';
    for (var j = 0; j < s.mistakes.length; j++) {
      if (close(s, v, s.mistakes[j][0])) return { ok: false, kind: 'mistake', msg: s.mistakes[j][1] + otherNote, v: v };
    }
    var c = carryCheck(p, s, v, answers);
    if (c) { c.v = v; return c; }
    if (other >= 0) return { ok: false, kind: 'other', msg: 'That is the answer to step ' + (other + 1) + '. This step asks for a different quantity: reread what it asks for.', v: v };
    if (Math.abs(s.ans) > 1e-9 && close(s, -v, s.ans)) return { ok: false, kind: 'sign', msg: 'The size is right but the sign is wrong.', v: v };
    if (s.post === '%' && Math.abs(s.ans) > 1e-9 && close(s, v * 100, s.ans)) return { ok: false, kind: 'pct', msg: 'Enter this one as a percent: ' + n(v * 100, s.dp) + ' rather than ' + n(v, 4) + '.', v: v };
    if (Math.abs(v - s.ans) <= 6 * tolOf(s)) return { ok: false, kind: 'close', msg: 'Very close. Check your rounding: ' + roundText(s.dp).toLowerCase(), v: v };
    // Generic diagnoses for the slips every type shares, so a wrong answer says more than "not quite"
    // (pilot: 10 of 18 C/D/F students vs 0 of 11 A students asked for this)
    if (Math.abs(s.ans) > 1e-9 && Math.abs(v) > 1e-9) {
      if (close(s, 1 / v, s.ans) || close(s, -1 / v, s.ans)) return { ok: false, kind: 'recip', msg: 'That is the answer turned upside down: check which quantity goes on top of the ratio.', v: v };
      if (close(s, v / 2, s.ans)) return { ok: false, kind: 'x2', msg: 'That is exactly twice the answer. Check for a missing ½ (a triangle’s area, a midpoint) or a term counted twice.', v: v };
      if (close(s, v * 2, s.ans)) return { ok: false, kind: 'half', msg: 'That is exactly half the answer. Check whether you halved something that should not be halved, or left out a second, equal part.', v: v };
      if (close(s, v / 100, s.ans) || close(s, v * 100, s.ans) || close(s, v / 10, s.ans) || close(s, v * 10, s.ans)) return { ok: false, kind: 'scale', msg: 'The digits look right but the size is off by a factor of 10 or 100: check decimals and percents.', v: v };
      var rel = (v - s.ans) / Math.abs(s.ans);
      if (Math.abs(rel) <= 0.6 && (v > 0) === (s.ans > 0)) {
        var how = Math.abs(rel) < 0.1 ? 'a little' : Math.abs(rel) < 0.3 ? 'noticeably' : 'well';
        return { ok: false, kind: 'wrong', msg: 'Not yet: your answer is ' + how + ' too ' + (v > s.ans ? 'high' : 'low') + '. Open the hint for this step: it shows the idea to use.', v: v };
      }
    }
    return { ok: false, kind: 'wrong', msg: 'Open the hint for this step: it shows the idea to use.', v: v };
  };

  // Error carried forward: right given the student's own earlier answers?
  function carryCheck(p, s, v, answers) {
    if (!s.carry || !s.uses.length) return null;
    var vals = {}, wrong = [];
    p.steps.forEach(function (t) {
      var a = answers[t.id];
      if (a && a.v != null) { vals[t.id] = a.v; } else vals[t.id] = t.ans;
    });
    s.uses.forEach(function (id) { var a = answers[id]; if (a && a.v != null && !a.ok) wrong.push(id); });
    if (!wrong.length) return null;
    var expect;
    try { expect = s.carry(vals); } catch (e) { return null; }
    var match = s.kind === 'pick' ? expect === v : (isFinite(expect) && Math.abs(v - expect) <= Math.max(tolOf(s, expect), 0.003 * Math.abs(expect)));
    if (!match) return null;
    var names = wrong.map(function (id) { return 'step ' + (stepIndex(p, id) + 1); });
    var list = names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return { ok: false, kind: 'carry', msg: 'This follows correctly from your answer to ' + list + ', but ' + list + (names.length === 1 ? ' is' : ' are') + ' not right yet. Fix ' + list + ' first, then redo this step.' };
  }

  function roundText(dp) {
    if (dp === 0) return 'Enter a whole number.';
    if (dp === 1) return 'Round to 1 decimal place.';
    return 'Round to ' + dp + ' decimal places.';
  }
  D.roundText = roundText;

  /* ======================================================================
   * Page UI (browser only)
   * ====================================================================*/
  if (typeof document === 'undefined') return;

  var TALLY_KEY = 'ec224-drills-tally-v1';
  function readTally() {
    try { var t = JSON.parse(localStorage.getItem(TALLY_KEY) || '{}'); return t && typeof t === 'object' ? t : {}; } catch (e) { return {}; }
  }
  function writeTally(t) { try { localStorage.setItem(TALLY_KEY, JSON.stringify(t)); } catch (e) {} }
  function bump(week, field) {
    var t = readTally(), k = String(week);
    t[k] = t[k] || { a: 0, s: 0 };
    t[k][field] = (t[k][field] || 0) + 1;
    writeTally(t);
  }

  /* Per problem type, for the course review page (review.html): attempts, solved on their own,
   * wrong checks. And the problems a student got a step wrong on, so they can retry the same numbers. */
  var TYPES_KEY = 'ec224-drills-types-v1', MISSED_KEY = 'ec224-drills-missed-v1';
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function bumpType(field) {
    if (!st || !st.p) return;
    var all = readJSON(TYPES_KEY, {}), k = st.week + '/' + st.p.type.id;
    all[k] = all[k] || { a: 0, s: 0, x: 0 };
    all[k][field] = (all[k][field] || 0) + 1;
    writeJSON(TYPES_KEY, all);
  }
  function noteMissed(add) {
    if (!st || !st.p) return;
    var list = readJSON(MISSED_KEY, []), w = st.week, id = st.p.type.id, seed = st.p.seed;
    list = list.filter(function (m) { return !(m.w === w && m.t === id && m.seed === seed); });
    if (add) list.unshift({ w: w, t: id, seed: seed, title: st.p.type.title, at: Date.now() });
    writeJSON(MISSED_KEY, list.slice(0, 40));
  }
  D.typeStats = function () { return readJSON(TYPES_KEY, {}); };
  D.missed = function () { return readJSON(MISSED_KEY, []); };
  D.forgetMissed = function (w, id, seed) { writeJSON(MISSED_KEY, D.missed().filter(function (m) { return !(m.w === w && m.t === id && m.seed === seed); })); };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function typeset(el) {
    if (root.renderMathInElement) {
      try {
        root.renderMathInElement(el, {
          delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }],
          throwOnError: false
        });
      } catch (e) {}
    }
  }
  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function unitOf(w) { return w <= 4 ? 1 : w <= 7 ? 2 : w <= 10 ? 3 : 4; }

  var st = null;   // page state
  D.current = function () { return st && st.p; };   // the problem on screen (used by the browser test)

  D.boot = function () {
    var main = document.getElementById('main-content');
    if (!main || main.hasAttribute('data-review')) return;   // review.html calls D.review() itself
    var F = root.EC224Features;
    var wq = parseInt(qs('w'), 10), cr = document.getElementById('dr-crumb-week');
    if (cr && wq >= 1 && wq <= 12) { cr.textContent = 'Week ' + wq; cr.setAttribute('href', 'week' + wq + '.html'); }
    if (!F || !F.on('drills')) {
      main.innerHTML =
        '<header class="page-hd"><h1>Worked Problems</h1></header>' +
        '<p class="dr-off">This practice tool is not available right now. ' +
        '<a href="index.html">Back to the course home</a>.</p>';
      document.title = 'Worked Problems · EC224';
      return;
    }
    var weeks = D.weeks();
    if (!weeks.length) return;
    var w = parseInt(qs('w'), 10);
    if (weeks.indexOf(w) < 0) w = weeks[0];
    var types = D.types(w);
    var t = qs('t');
    var mode = (t && D.type(w, t)) ? t : (t === 'mixed' ? 'mixed' : types[0].id);
    st = { week: w, mode: mode, last: null };

    var u = unitOf(w);
    document.documentElement.style.setProperty('--unit', 'var(--u' + u + ')');
    document.documentElement.style.setProperty('--unit-ink', 'var(--u' + u + '-ink)');
    document.title = 'Week ' + w + ': Worked Problems · EC224';
    var crumb = document.getElementById('dr-crumb-week');
    if (crumb) { crumb.textContent = 'Week ' + w; crumb.setAttribute('href', 'week' + w + '.html'); }

    var opts = weeks.map(function (k) {
      return '<option value="' + k + '"' + (k === w ? ' selected' : '') + '>Week ' + k + ': ' + esc(D.weekTitles[k] || '') + '</option>';
    }).join('');
    var chips = types.map(function (ty) {
      return '<button type="button" class="type-tag dr-chip" data-type="' + esc(ty.id) + '" aria-pressed="false">' + esc(ty.title) + '</button>';
    }).join('') + '<button type="button" class="type-tag dr-chip" data-type="mixed" aria-pressed="false">Mixed</button>';

    main.innerHTML =
      '<header class="page-hd">' +
        '<span class="numeral" aria-hidden="true">' + (w < 10 ? '0' : '') + w + '</span>' +
        '<h1>Worked Problems</h1>' +
        '<p class="byline">Week ' + w + ': ' + esc(D.weekTitles[w] || '') + '</p>' +
      '</header>' +
      '<div class="dr-intro"><p>Exam-style problems with new numbers every time. Work each step and check it on its own: ' +
        'if a step is wrong, the feedback says which one and, for the usual slips, why.</p></div>' +
      '<div class="dr-controls">' +
        '<div class="dr-field"><label for="dr-week" class="dr-label">Week</label>' +
          '<select id="dr-week" class="sel dr-sel">' + opts + '</select></div>' +
        '<div class="dr-field"><span class="dr-label" id="dr-types-lbl">Problem type</span>' +
          '<div class="dr-chips" role="group" aria-labelledby="dr-types-lbl">' + chips + '</div></div>' +
      '</div>' +
      '<div id="dr-problem"></div>' +
      '<p class="dr-tally" id="dr-tally" aria-live="polite"></p>';

    document.getElementById('dr-week').addEventListener('change', function () {
      location.search = '?w=' + this.value;
    });
    Array.prototype.forEach.call(main.querySelectorAll('.dr-chip'), function (b) {
      b.addEventListener('click', function () {
        st.mode = b.getAttribute('data-type');
        syncChips();
        newProblem(true);
        try { history.replaceState(null, '', '?w=' + st.week + '&t=' + st.mode); } catch (e) {}
      });
    });
    syncChips();
    newProblem(false);
    showTally();
  };

  function syncChips() {
    Array.prototype.forEach.call(document.querySelectorAll('.dr-chip'), function (b) {
      var on = b.getAttribute('data-type') === st.mode;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function showTally() {
    var el = document.getElementById('dr-tally');
    if (!el) return;
    var t = readTally()[String(st.week)] || { a: 0, s: 0 };
    // problems finished with the solution open are counted on their own line, not as nothing (pilot S07, S10)
    el.innerHTML = 'Week ' + st.week + ' so far on this device: <strong>' + t.s + '</strong> solved without the full solution' + (t.h ? ', <strong>' + t.h + '</strong> with the solution open' : '') + ', of <strong>' + t.a +
      '</strong> attempted. <button type="button" class="dr-link" id="dr-reset">Reset</button>' +
      // what counts (four pilot students asked): wrong tries and hints are fine, the full solution is not
      '<br><span class="dr-tally-note">Wrong tries and hints are fine: a problem counts as solved if every step ends up right before you open the full solution.</span>';
    document.getElementById('dr-reset').addEventListener('click', function () {
      var all = readTally(); delete all[String(st.week)]; writeTally(all); showTally();
    });
  }

  /* Course review: problems drawn from several weeks, more often from the types this student
   * gets wrong (assets/features/review/review.js). */
  D.review = function (opts) {
    st = { review: true, box: opts.box, pool: opts.pool, onChange: opts.onChange || function () {}, week: 0, mode: 'mixed', last: null };
    newProblem(false);
  };
  D.retry = function (w, id, seed, focus) {
    if (!st || !st.review || !D.type(w, id)) return;
    st.week = w; st.forced = { w: w, id: id, seed: seed };
    newProblem(focus !== false);
  };
  D.nextReview = function (focus) { if (st && st.review) newProblem(focus !== false); };

  function pickType() {
    if (st.review) {
      var pool = st.pool();   // [[week, typeId, weight], ...]
      if (!pool.length) return null;
      var cand = pool.filter(function (x) { return (x[0] + '/' + x[1]) !== st.last; });
      if (!cand.length) cand = pool;
      var tot = cand.reduce(function (a, x) { return a + x[2]; }, 0), r = Math.random() * tot;
      for (var q = 0; q < cand.length; q++) { r -= cand[q][2]; if (r <= 0) break; }
      var pk = cand[Math.min(q, cand.length - 1)];
      st.week = pk[0];
      return D.type(pk[0], pk[1]);
    }
    var types = D.types(st.week);
    if (st.mode !== 'mixed') return D.type(st.week, st.mode) || types[0];
    var pool = types.filter(function (t) { return !st.last || t.id !== st.last; });
    if (!pool.length) pool = types;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function newProblem(focus) {
    var t, seed;
    if (st.forced) { t = D.type(st.forced.w, st.forced.id); seed = st.forced.seed; st.forced = null; }
    else { t = pickType(); seed = Math.floor(Math.random() * 4294967296); }
    if (!t) { var bx = st.box || document.getElementById('dr-problem'); if (bx) bx.innerHTML = '<p class="dr-off">Tick at least one week above to get problems.</p>'; return; }
    var p = D.make(st.week, t.id, seed);
    st.last = st.review ? st.week + '/' + t.id : t.id;
    st.p = p;
    st.answers = {};
    st.attempted = false;
    st.revealed = false;
    st.solved = false;
    st.missed = false;
    render(focus);
  }

  function render(focus) {
    var p = st.p, box = st.box || document.getElementById('dr-problem');
    var h = '<article class="dr-card" aria-labelledby="dr-ptitle">' +
      (st.review ? '<p class="dr-wk">Week ' + st.week + ': ' + esc(D.weekTitles[st.week] || '') + '</p>' : '') +
      '<h2 class="dr-ptitle" id="dr-ptitle">' + esc(p.type.title) + '</h2>' +
      '<div class="dr-text">' + p.text + '</div>' +
      '<ol class="dr-steps">';
    p.steps.forEach(function (s, i) {
      var n1 = i + 1;
      h += '<li class="dr-step" data-i="' + i + '">';
      h += '<p class="dr-step-n">Step ' + n1 + ' of ' + p.steps.length + '</p>';
      if (s.kind === 'num') {
        h += '<label class="dr-q" for="dr-in-' + i + '">' + s.prompt + '</label>';
        h += '<p class="dr-round" id="dr-rd-' + i + '">' + (s.note || roundText(s.dp)) + '</p>';
        h += '<div class="dr-row"><span class="dr-box">' +
          (s.pre ? '<span class="dr-pre" aria-hidden="true">' + esc(s.pre) + '</span>' : '') +
          '<input id="dr-in-' + i + '" class="ans-input dr-in" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="dr-rd-' + i + ' dr-fb-' + i + '">' +
          (s.post ? '<span class="dr-post" aria-hidden="true">' + esc(s.post) + '</span>' : '') +
          '</span>' +
          '<button type="button" class="pp-btn btn-check dr-check" data-i="' + i + '">Check<span class="dr-sr"> step ' + n1 + '</span></button>' +
          (s.hint ? '<button type="button" class="dr-link dr-hintbtn" data-i="' + i + '" aria-expanded="false" aria-controls="dr-h-' + i + '">Show a hint</button>' : '') +
          '</div>';
      } else {
        h += '<fieldset class="dr-fs"><legend class="dr-q">' + s.prompt + '</legend><div class="dr-opts">';
        s.options.forEach(function (o, k) {
          h += '<label class="dr-opt"><input type="radio" name="dr-r-' + i + '" value="' + esc(o[0]) + '" id="dr-r-' + i + '-' + k + '"> <span>' + o[1] + '</span></label>';
        });
        h += '</div></fieldset><div class="dr-row">' +
          '<button type="button" class="pp-btn btn-check dr-check" data-i="' + i + '">Check<span class="dr-sr"> step ' + n1 + '</span></button>' +
          (s.hint ? '<button type="button" class="dr-link dr-hintbtn" data-i="' + i + '" aria-expanded="false" aria-controls="dr-h-' + i + '">Show a hint</button>' : '') +
          '</div>';
      }
      h += '<p class="dr-fb" id="dr-fb-' + i + '" role="status" aria-live="polite"></p>';
      if (s.hint) h += '<div class="dr-hint" id="dr-h-' + i + '" hidden><p>' + s.hint + '</p></div>';
      h += '</li>';
    });
    h += '</ol>' +
      '<p class="dr-done" id="dr-done" role="status" aria-live="polite"></p>' +
      '<div class="dr-actions">' +
        '<button type="button" class="pp-btn dr-new" id="dr-new">' + (st.review ? 'Next problem' : 'New numbers') + '</button>' +
        '<button type="button" class="pp-btn dr-solbtn" id="dr-solbtn" aria-expanded="false" aria-controls="dr-sol">Show the full solution</button>' +
      '</div>' +
      '<section class="dr-sol" id="dr-sol" hidden aria-labelledby="dr-sol-h"><h3 id="dr-sol-h">Worked solution</h3>' +
        p.solution.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</section>' +
      '</article>';
    box.innerHTML = h;
    typeset(box);

    Array.prototype.forEach.call(box.querySelectorAll('.dr-check'), function (b) {
      b.addEventListener('click', function () { doCheck(+b.getAttribute('data-i')); });
    });
    Array.prototype.forEach.call(box.querySelectorAll('.dr-in'), function (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); doCheck(+inp.id.replace('dr-in-', '')); }
      });
      inp.addEventListener('input', function () { inp.classList.remove('correct', 'incorrect'); inp.removeAttribute('aria-invalid'); });
    });
    Array.prototype.forEach.call(box.querySelectorAll('.dr-fs input[type=radio]'), function (r) {
      r.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); doCheck(+r.name.replace('dr-r-', '')); }
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll('.dr-hintbtn'), function (b) {
      b.addEventListener('click', function () {
        var hd = document.getElementById('dr-h-' + b.getAttribute('data-i'));
        var open = hd.hidden;
        hd.hidden = !open;
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        b.textContent = open ? 'Hide the hint' : 'Show a hint';
      });
    });
    document.getElementById('dr-new').addEventListener('click', function () { newProblem(true); });
    document.getElementById('dr-solbtn').addEventListener('click', function () {
      var sol = document.getElementById('dr-sol'), b = this;
      var open = sol.hidden;
      sol.hidden = !open;
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'Hide the solution' : 'Show the full solution';
      if (open && !st.solved) st.revealed = true;
      if (open) { markAttempt(); sol.scrollIntoView({ block: 'nearest' }); }
    });
    if (focus) {
      // focus the new problem's title so a screen reader starts reading it
      var title = document.getElementById('dr-ptitle');
      if (title) { title.setAttribute('tabindex', '-1'); title.focus({ preventScroll: true }); }
      if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' });
    }
  }

  function markAttempt() {
    if (st.attempted) return;
    st.attempted = true;
    bump(st.week, 'a');
    bumpType('a');
    showTally();
    if (st.onChange) st.onChange();
  }

  function doCheck(i) {
    var p = st.p, s = p.steps[i];
    var fb = document.getElementById('dr-fb-' + i);
    var raw, inp = null;
    if (s.kind === 'num') { inp = document.getElementById('dr-in-' + i); raw = inp.value; }
    else {
      var r = document.querySelector('input[name="dr-r-' + i + '"]:checked');
      raw = r ? r.value : '';
    }
    var res = D.check(p, i, raw, st.answers);
    if (res.kind !== 'empty' && res.kind !== 'bad') {
      markAttempt();
      st.answers[s.id] = { v: s.kind === 'num' ? res.v : raw, ok: res.ok };
      if (!res.ok && res.kind !== 'close' && res.kind !== 'carry') { bumpType('x'); if (!st.missed) { st.missed = true; noteMissed(true); } if (st.onChange) st.onChange(); }
    }
    var cls = res.ok ? 'is-ok' : (res.kind === 'carry' ? 'is-carry' : (res.kind === 'empty' || res.kind === 'bad' || res.kind === 'close') ? 'is-info' : 'is-bad');
    fb.className = 'dr-fb ' + cls;
    fb.innerHTML = '<span class="dr-mark">' + (res.ok ? 'Right.' : res.kind === 'carry' ? 'Follows from an earlier step.' : (cls === 'is-info' ? 'Check.' : 'Not right.')) + '</span> ' +
      (res.ok ? (s.kind === 'num' ? 'The answer is ' + esc(n(s.ans, s.dp)) + '.' : '') : res.msg);
    typeset(fb);
    // the verdict must be visible without scrolling (five pilot students had to hunt for it)
    if (!res.ok) setTimeout(function () { var r = fb.getBoundingClientRect(); if (r.bottom > innerHeight - 80 || r.top < 60) fb.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
    var li = fb.closest('.dr-step');
    if (li) li.classList.toggle('done', !!res.ok);
    if (inp) {
      inp.classList.toggle('correct', !!res.ok);
      inp.classList.toggle('incorrect', !res.ok && cls !== 'is-info');
      if (!res.ok && cls !== 'is-info') inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
    }
    if (res.ok) {
      var allOk = p.steps.every(function (t) { return st.answers[t.id] && st.answers[t.id].ok; });
      if (allOk && !st.solved) {
        st.solved = true;
        var done = document.getElementById('dr-done');
        if (!st.revealed) {
          bump(st.week, 's');
          bumpType('s');
          noteMissed(false);   // solved on their own: off the missed list
          done.textContent = 'Solved: every step is right. Press New numbers for another one.';
        } else {
          bump(st.week, 'h');
          done.textContent = 'Every step is right, with the solution open. Try New numbers to do one on your own.';
        }
        showTally();
        if (st.onChange) st.onChange();
        document.getElementById('dr-new').focus({ preventScroll: true });
      } else if (!allOk) {
        // move on to the next step that is not yet right
        for (var k = i + 1; k < p.steps.length; k++) {
          var a = st.answers[p.steps[k].id];
          if (!(a && a.ok)) {
            var nx = document.getElementById('dr-in-' + k) || document.querySelector('input[name="dr-r-' + k + '"]');
            if (nx) nx.focus({ preventScroll: false });
            break;
          }
        }
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () { D.boot(); });
})(typeof window !== 'undefined' ? window : globalThis);
