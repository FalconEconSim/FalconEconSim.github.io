/* ============================================================================
 * EC224 Course Review (review.html): optional feature "review" in assets/features/features.js
 *
 * One page for the whole course; each week hub opens it with weeks 1 to N ticked
 * (review.html?upto=N), and the Midterm / Final buttons tick weeks 1 to 6 / 1 to 12.
 * Chosen by a 48-student survey (Nov 30): exam-prep students wanted one page for
 * everything, students mid-semester wanted it reachable from the week they are in.
 * Sections, in the order the students ranked them:
 *   1. Mixed problems   the Worked Problems engine, drawing from every ticked week,
 *                       more often from the problem types this student gets wrong
 *   2. Weak spots       problem types with the most wrong steps, per this browser
 *   3. Missed           problems with a wrong step (retry the same numbers) and
 *                       flashcards rated hard on the week flashcard pages
 *   4. Key ideas        each week's definition and graph flashcards as a checklist
 * Everything is stored in this browser only (localStorage), like the rest of the site.
 * ==========================================================================*/
(function () {
  'use strict';
  var D = window.Drills, C = window.EC224Cards || {}, F = window.EC224Features;
  var main = document.getElementById('main-content');
  if (!main || !main.hasAttribute('data-review')) return;

  var IDEAS_KEY = 'ec224-review-ideas-v1', HARD_KEY = 'ec224-fc-hard-v1';
  function readJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function qs(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search); return m ? decodeURIComponent(m[1]) : null; }
  function typeset(el) {
    if (window.renderMathInElement) {
      try { window.renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }, { left: '$$', right: '$$', display: true }], throwOnError: false }); } catch (e) {}
    }
  }
  // flashcard text: plain text with blank-line paragraphs and "- " bullets
  function cardHTML(t) {
    return String(t).split(/\n\s*\n/).map(function (para) {
      var lines = para.split('\n');
      if (lines.every(function (l) { return /^\s*[-•]\s/.test(l); })) return '<ul>' + lines.map(function (l) { return '<li>' + esc(l.replace(/^\s*[-•]\s/, '')) + '</li>'; }).join('') + '</ul>';
      return '<p>' + lines.map(esc).join('<br>') + '</p>';
    }).join('');
  }

  if (!F || !F.on('review') || !D) {
    main.innerHTML = '<header class="page-hd"><h1>Course Review</h1></header>' +
      '<p class="dr-off">The course review is not available right now. <a href="index.html">Back to the course home</a>.</p>';
    return;
  }

  var ALL = D.weeks();   // weeks that have worked problems (all 12)
  var sel = (function () {
    var w = qs('weeks'), up = parseInt(qs('upto'), 10);
    if (w) { var l = w.split(',').map(Number).filter(function (k) { return ALL.indexOf(k) >= 0; }); if (l.length) return l; }
    if (up >= 1 && up <= 12) return ALL.filter(function (k) { return k <= up; });
    return ALL.slice();
  })();
  function isSel(w) { return sel.indexOf(w) >= 0; }
  function range() {
    var s = sel.slice().sort(function (a, b) { return a - b; });
    if (!s.length) return 'no weeks';
    var contiguous = s[s.length - 1] - s[0] === s.length - 1;
    if (s.length === 1) return 'week ' + s[0];
    return contiguous ? 'weeks ' + s[0] + ' to ' + s[s.length - 1] : 'weeks ' + s.slice(0, -1).join(', ') + ' and ' + s[s.length - 1];
  }
  var upto = parseInt(qs('upto'), 10);

  main.innerHTML =
    '<header class="page-hd">' +
      '<h1>Course Review</h1>' +
      '<p class="byline" id="rv-range"></p>' +
    '</header>' +
    '<div class="dr-intro"><p>Mixed problems from the weeks you tick, the topics you miss most, and a checklist of each week’s key ideas. ' +
      'Your progress is saved in this browser only.</p></div>' +
    '<fieldset class="rv-weeks"><legend class="dr-label">Weeks to review</legend>' +
      '<div class="rv-presets">' +
        (upto >= 1 && upto <= 12 ? '<button type="button" class="dr-link" data-p="upto">Weeks 1 to ' + upto + '</button>' : '') +
        '<button type="button" class="dr-link" data-p="mid">Midterm (weeks 1 to 6)</button>' +
        '<button type="button" class="dr-link" data-p="all">Final (weeks 1 to 12)</button>' +
        '<button type="button" class="dr-link" data-p="none">Clear</button>' +
      '</div>' +
      '<div class="dr-chips rv-chips">' + ALL.map(function (w) {
        return '<label class="type-tag rv-chip" title="' + esc(D.weekTitles[w] || '') + '"><input type="checkbox" value="' + w + '"> Week ' + w + '</label>';
      }).join('') + '</div>' +
    '</fieldset>' +
    '<section class="rv-sec" aria-labelledby="rv-h-prob"><h2 id="rv-h-prob" class="rv-h">Mixed problems</h2>' +
      '<p class="rv-note">One problem at a time from the ticked weeks, more often from the kinds you get wrong. Each step is checked on its own.</p>' +
      '<div id="rv-problem"></div></section>' +
    '<section class="rv-sec" aria-labelledby="rv-h-weak"><h2 id="rv-h-weak" class="rv-h">Your weak spots</h2><div id="rv-weak"></div></section>' +
    '<section class="rv-sec" aria-labelledby="rv-h-miss"><h2 id="rv-h-miss" class="rv-h">Problems and cards you missed</h2><div id="rv-missed"></div></section>' +
    '<section class="rv-sec" aria-labelledby="rv-h-ideas"><h2 id="rv-h-ideas" class="rv-h">Key ideas, week by week</h2>' +
      '<p class="rv-note">The definitions and graphs from each week’s flashcards. Tick the ones you could explain to a friend without notes; open one to check yourself.</p>' +
      '<div id="rv-ideas"></div></section>';

  var chips = main.querySelectorAll('.rv-chip input');
  function syncChips() {
    Array.prototype.forEach.call(chips, function (c) { c.checked = isSel(+c.value); c.parentNode.classList.toggle('active', c.checked); });
    document.getElementById('rv-range').textContent = sel.length ? 'Reviewing ' + range() : 'Tick at least one week';
    try { history.replaceState(null, '', '?weeks=' + sel.slice().sort(function (a, b) { return a - b; }).join(',') + (upto ? '&upto=' + upto : '')); } catch (e) {}
  }
  function changed(newProblem) { syncChips(); weak(); missed(); ideas(); if (newProblem) D.nextReview(false); }
  Array.prototype.forEach.call(chips, function (c) {
    c.addEventListener('change', function () {
      var w = +c.value;
      sel = c.checked ? sel.concat([w]) : sel.filter(function (k) { return k !== w; });
      changed(true);
    });
  });
  Array.prototype.forEach.call(main.querySelectorAll('.rv-presets button'), function (b) {
    b.addEventListener('click', function () {
      var p = b.getAttribute('data-p');
      sel = p === 'mid' ? ALL.filter(function (k) { return k <= 6; }) : p === 'all' ? ALL.slice() : p === 'upto' ? ALL.filter(function (k) { return k <= upto; }) : [];
      changed(true);
    });
  });

  /* ---- weak spots: per problem type, share of steps checked wrong ---- */
  function typeRows() {
    var stats = D.typeStats(), rows = [];
    Object.keys(stats).forEach(function (k) {
      var parts = k.split('/'), w = +parts[0], t = D.type(w, parts[1]), r = stats[k];
      if (!t || !isSel(w) || !r.a) return;
      rows.push({ w: w, id: t.id, title: t.title, a: r.a, s: r.s || 0, x: r.x || 0, score: ((r.x || 0) + (r.a - (r.s || 0))) / r.a });
    });
    return rows.sort(function (p, q) { return q.score - p.score || q.x - p.x; });
  }
  function pool() {
    var stats = D.typeStats(), out = [];
    sel.forEach(function (w) {
      D.types(w).forEach(function (t) {
        var r = stats[w + '/' + t.id], wt = 1;
        if (r && r.a) wt = 1 + 3 * Math.min(1, ((r.x || 0) + (r.a - (r.s || 0))) / r.a / 2);   // 1 (always right) to 4 (often wrong)
        out.push([w, t.id, wt]);
      });
    });
    return out;
  }
  function weak() {
    var el = document.getElementById('rv-weak');
    var rows = typeRows().filter(function (r) { return r.score > 0; }).slice(0, 6);
    var hard = readJSON(HARD_KEY, {}), hardRows = sel.filter(function (w) { return (hard[w] || []).length; });
    if (!rows.length && !hardRows.length) {
      el.innerHTML = '<p class="rv-empty">Nothing yet. As you do problems (here or on any week’s Worked Problems) and rate flashcards, the topics you miss most show up here.</p>';
      return;
    }
    el.innerHTML = (rows.length ? '<ol class="rv-list">' + rows.map(function (r) {
      return '<li class="rv-row"><div><span class="rv-wk">Week ' + r.w + '</span> <b>' + esc(r.title) + '</b>' +
        '<span class="rv-meta">' + r.s + ' of ' + r.a + ' solved on your own' + (r.x ? ', ' + r.x + ' wrong step' + (r.x === 1 ? '' : 's') : '') + '</span></div>' +
        '<button type="button" class="pp-btn rv-go" data-w="' + r.w + '" data-t="' + esc(r.id) + '">Practise this</button></li>';
    }).join('') + '</ol>' : '') +
      (hardRows.length ? '<p class="rv-meta rv-cards-line">Flashcards rated hard: ' + hardRows.map(function (w) {
        return '<a href="week' + w + '-flashcards.html">week ' + w + ' (' + hard[w].length + ')</a>';
      }).join(', ') + '. They are listed under “Problems and cards you missed”.</p>' : '');
    Array.prototype.forEach.call(el.querySelectorAll('.rv-go'), function (b) {
      b.addEventListener('click', function () { D.retry(+b.getAttribute('data-w'), b.getAttribute('data-t'), Math.floor(Math.random() * 4294967296)); goProblem(); });
    });
  }
  function goProblem() { var p = document.getElementById('rv-h-prob'); if (p) p.scrollIntoView({ block: 'start', behavior: 'smooth' }); }

  /* ---- missed problems and hard cards ---- */
  function missed() {
    var el = document.getElementById('rv-missed');
    var probs = D.missed().filter(function (m) { return isSel(m.w) && D.type(m.w, m.t); }).slice(0, 10);
    var hard = readJSON(HARD_KEY, {}), cards = [];
    sel.slice().sort(function (a, b) { return a - b; }).forEach(function (w) {
      var ids = hard[w] || [];
      (C[w] || []).forEach(function (c) { if (ids.indexOf(c.id) >= 0) cards.push({ w: w, c: c }); });
    });
    if (!probs.length && !cards.length) {
      el.innerHTML = '<p class="rv-empty">Nothing missed in ' + esc(range()) + ' yet. A problem lands here when a step is checked wrong, and leaves when you solve it on your own. A flashcard lands here when you rate it hard (or missed) on a week’s flashcard page.</p>';
      return;
    }
    var h = '';
    if (probs.length) {
      h += '<h3 class="rv-h3">Problems (' + probs.length + ')</h3><ol class="rv-list">' + probs.map(function (m) {
        return '<li class="rv-row"><div><span class="rv-wk">Week ' + m.w + '</span> <b>' + esc(m.title) + '</b><span class="rv-meta">the same numbers as before</span></div>' +
          '<span class="rv-acts"><button type="button" class="pp-btn rv-retry" data-w="' + m.w + '" data-t="' + esc(m.t) + '" data-s="' + m.seed + '">Try again</button>' +
          '<button type="button" class="dr-link rv-drop" data-w="' + m.w + '" data-t="' + esc(m.t) + '" data-s="' + m.seed + '">Remove</button></span></li>';
      }).join('') + '</ol>';
    }
    if (cards.length) {
      h += '<h3 class="rv-h3">Flashcards rated hard (' + cards.length + ')</h3><div class="rv-cards">' + cards.map(function (x) {
        return '<details class="rv-card"><summary><span class="rv-wk">Week ' + x.w + '</span> ' + esc(x.c.q) + '</summary><div class="rv-ans">' + cardHTML(x.c.a) + '</div></details>';
      }).join('') + '</div>';
    }
    el.innerHTML = h;
    typeset(el);
    Array.prototype.forEach.call(el.querySelectorAll('.rv-retry'), function (b) {
      b.addEventListener('click', function () { D.retry(+b.getAttribute('data-w'), b.getAttribute('data-t'), +b.getAttribute('data-s')); goProblem(); });
    });
    Array.prototype.forEach.call(el.querySelectorAll('.rv-drop'), function (b) {
      b.addEventListener('click', function () { D.forgetMissed(+b.getAttribute('data-w'), b.getAttribute('data-t'), +b.getAttribute('data-s')); missed(); });
    });
  }

  /* ---- key ideas checklist ---- */
  var IDEA_TYPES = /^(Def|Graph|Concept)$/;
  function ideas() {
    var el = document.getElementById('rv-ideas'), ticks = readJSON(IDEAS_KEY, {});
    var open = {};
    Array.prototype.forEach.call(el.querySelectorAll('details.rv-week[open]'), function (d) { open[d.getAttribute('data-w')] = 1; });
    var weeks = sel.slice().sort(function (a, b) { return a - b; });
    if (!weeks.length) { el.innerHTML = '<p class="rv-empty">Tick at least one week above.</p>'; return; }
    el.innerHTML = weeks.map(function (w) {
      var list = (C[w] || []).filter(function (c) { return IDEA_TYPES.test(c.type); });
      var done = list.filter(function (c) { return ticks[w + '/' + c.id]; }).length;
      return '<details class="rv-week" data-w="' + w + '"' + (open[w] ? ' open' : '') + '><summary><b>Week ' + w + ': ' + esc(D.weekTitles[w] || '') + '</b>' +
        '<span class="rv-meta">' + done + ' of ' + list.length + ' ticked</span></summary><ul class="rv-ideas">' +
        list.map(function (c) {
          var k = w + '/' + c.id, id = 'rv-i-' + w + '-' + c.id;
          return '<li><input type="checkbox" id="' + id + '" data-k="' + k + '"' + (ticks[k] ? ' checked' : '') + '>' +
            '<details class="rv-card"><summary><label for="' + id + '" class="rv-sr">I can explain this: </label>' + esc(c.q) + '</summary><div class="rv-ans">' + cardHTML(c.a) + '</div></details></li>';
        }).join('') + '</ul><p class="rv-meta"><a href="week' + w + '-flashcards.html">All week ' + w + ' flashcards</a></p></details>';
    }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('details.rv-week'), function (d) {
      d.addEventListener('toggle', function () { if (d.open && !d.__ts) { d.__ts = 1; typeset(d); } });
      if (d.open) { d.__ts = 1; typeset(d); }
    });
    Array.prototype.forEach.call(el.querySelectorAll('input[data-k]'), function (b) {
      b.addEventListener('change', function () {
        var t = readJSON(IDEAS_KEY, {}), k = b.getAttribute('data-k');
        if (b.checked) t[k] = 1; else delete t[k];
        writeJSON(IDEAS_KEY, t);
        var d = b.closest('details.rv-week'), all = d.querySelectorAll('input[data-k]'), n = d.querySelectorAll('input[data-k]:checked').length;
        d.querySelector('summary .rv-meta').textContent = n + ' of ' + all.length + ' ticked';
      });
    });
  }

  syncChips();
  D.review({
    box: document.getElementById('rv-problem'),
    pool: pool,
    onChange: function () { weak(); missed(); }
  });
  weak(); missed(); ideas();
})();
