/* ============================================================================
 * EC224 optional features: one switch per feature, so any of them can be turned
 * off or removed without touching the rest of the site.
 *
 * Loaded by assets/ask-widget.js (which already runs on every student page), so
 * no page links this file. It
 *  - decides whether each feature is on for this visitor (EC224Features.on(name));
 *  - adds a card for each feature that is on to the week hub pages (weekN.html);
 *  - shows a small "Preview" strip while preview mode is on, with a way out.
 *
 * Each feature's STATE below is one of
 *    true       on for everyone
 *    'preview'  on only in browsers that opened a link with ?preview=on
 *               (for Naveen and the course team; ?preview=off turns it back off)
 *    false      off for everyone: hub cards and the chatbot toggle disappear and the
 *               feature's own page says it is not available
 *
 * To REMOVE a feature completely: set it to false, then delete its files (listed
 * under `files`) and its entry here. Nothing else on the site refers to them.
 * ==========================================================================*/
(function () {
  'use strict';
  if (window.EC224Features) return;

  var FEATURES = {
    // One "Practice" card on each week hub instead of the separate practice and flashcard
    // cards, and a tab bar across the week's practice pages (assets/features/practice/).
    practice: {
      state: 'preview',
      title: 'Practice this week',
      desc: 'Everything for practicing this week in one place: worked problems with new numbers every time, checked step by step; graph questions; flashcards; and the textbook’s practice questions, with an AI tutor if you get stuck.',
      href: 'practice-problems.html?w={w}',
      weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      replaces: /^week\d+-(practice|flashcards)\.html$/,   // hub cards this one stands in for
      files: ['practice-textbook.html', 'assets/features/practice/']
    },
    drills: {
      state: 'preview',
      title: 'Practice Problems',
      desc: 'Exam-style problems with new numbers every time. Work them step by step and each step is checked, so you see exactly where an answer went wrong.',
      // reached through the Practice card (tab "Worked Problems")
      weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],   // one generator file per week in assets/features/drills/
      files: ['practice-problems.html', 'assets/features/drills/']
    },
    draw: {
      state: 'preview',
      title: 'Draw It',
      desc: 'Exam-style graph questions: shift the curve, place the new equilibrium, tap the deadweight loss. Each answer is graded on the graph, with new numbers every time.',
      // reached through the Practice card (tab "Graph Questions")
      weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      files: ['draw-it.html', 'assets/features/draw/']
    },
    // Course review (review.html): one page for the whole course, opened from each week with
    // weeks 1 to N ticked. Design chosen by a 48-student survey (pilot, Nov 30).
    review: {
      state: 'preview',
      title: 'Review so far',
      desc: 'Mixed problems from weeks 1 to {w}, weighted toward what you get wrong; your weak spots; the problems and flashcards you missed; and a checklist of each week’s key ideas. Midterm and Final buttons pick the exam’s weeks.',
      href: 'review.html?upto={w}',
      after: 'practice',   // placed right after the Practice card
      weeks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      files: ['review.html', 'assets/features/review/', 'tools/review/build-cards.js', 'fcMark() in each weekN-flashcards.html']
    },
    tutor: {
      state: 'preview',
      // no hub card: it is a "Tutor mode" switch inside the course AI (assets/chatbot.js)
      files: ['tutor mode in assets/chatbot.js (search EC224Features)', 'mode:"tutor" in rag-chatbot/worker/worker.js']
    }
  };

  var KEY = 'ec224-preview';
  function store(v) {
    try { if (v == null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch (e) {}
  }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  // ?preview=on / ?preview=off on any page
  var m = /[?&]preview=(on|off)\b/.exec(location.search);
  if (m) store(m[1] === 'on' ? '1' : null);
  var preview = stored() === '1';

  function on(name) {
    var f = FEATURES[name];
    if (!f) return false;
    return f.state === true || (f.state === 'preview' && preview);
  }
  function weekOf(name, w) { var f = FEATURES[name]; return !!f && on(name) && (f.weeks || []).indexOf(w) >= 0; }

  window.EC224Features = { on: on, inWeek: weekOf, preview: preview, list: FEATURES };
  // this file loads asynchronously; anything that mounted first (the course AI) listens for this
  try { document.dispatchEvent(new CustomEvent('ec224:features')); } catch (e) {}

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function css() {
    if (document.getElementById('ec224-features-css')) return;
    var st = document.createElement('style');
    st.id = 'ec224-features-css';
    st.textContent =
      '.feat-tag{display:inline-block;margin-left:.5em;padding:.05em .5em;border-radius:999px;font-size:.72em;font-weight:600;letter-spacing:.02em;vertical-align:.15em;background:var(--unit-tint,#f3e8ef);color:var(--unit-ink,#7a1f5c);border:1px solid currentColor}' +
      '.feat-strip{display:flex;justify-content:center;flex-wrap:wrap;gap:.3em .8em;align-items:center;padding:.35em 1em;font:600 12px/1.3 system-ui,sans-serif;background:#7a1f5c;color:#fff;text-align:center}' +
      '.feat-strip a{color:#fff;text-decoration:underline;font-weight:500}' +
      '.hub-note{margin:.25rem 0 .5rem;padding:.6rem .9rem;border-radius:var(--radius,8px);background:var(--paper-raised);font-size:var(--t-body-sm);line-height:1.5;color:var(--ink-soft)}' +
      '.hub-help{margin:-.25rem 0 .75rem;font-size:var(--t-body-sm);line-height:1.55;color:var(--ink-soft)}' +
      '.hub-help a,.hub-help button{color:var(--unit-ink);text-decoration:underline;text-underline-offset:3px;font:inherit;background:none;border:0;padding:0;cursor:pointer}' +
      '@media print{.feat-strip{display:none}}';
    document.head.appendChild(st);
  }

  function card(k, f, w) {
    var tag = f.state === 'preview' ? 'Preview' : 'New';
    return '<a class="hub-item" data-feature="' + k + '" href="' + esc(f.href.replace('{w}', w)) + '">' +
      '<div><div class="hub-title">' + esc(f.title) + '<span class="feat-tag">' + tag + '</span></div>' +
      '<div class="hub-desc">' + esc(f.desc.replace('weeks 1 to {w}', w === 1 ? 'week 1' : 'weeks 1 to {w}').replace('{w}', w)) + '</div></div>' +
      '<span class="hub-go" aria-hidden="true">&rsaquo;</span></a>';
  }

  // the practice pages of a week share a tab bar (assets/features/practice/practice.js)
  function practiceNav() {
    if (!on('practice')) return;
    var p = location.pathname.split('/').pop() || '';
    // the old per-week practice pages (weeks 2-4) are replaced by Worked Problems; the week menu,
    // bookmarks and course AI citations still point at them (pilot S09, S19)
    var old = /^week(\d+)-practice\.html$/.exec(p);
    if (old) { location.replace('practice-problems.html?w=' + old[1]); return; }
    if (!/^(practice-problems|draw-it|practice-textbook)\.html$|^week\d+-flashcards\.html$/.test(p)) return;
    var s = document.createElement('script');
    s.src = 'assets/features/practice/practice.js';
    document.head.appendChild(s);
  }

  // week hubs: one card per feature that is on and covers this week
  function hubCards() {
    var wm = /(?:^|\/)week(\d+)\.html$/.exec(location.pathname);
    var list = document.querySelector('.hub-list');
    if (!wm || !list) return;
    var w = +wm[1], cards = '';
    Object.keys(FEATURES).forEach(function (k) {
      var f = FEATURES[k];
      if (!f.href || !weekOf(k, w)) return;
      if (f.replaces) {
        // stand in for the hub's own cards: put this card where the first of them was
        var old = Array.prototype.filter.call(list.querySelectorAll('a.hub-item'), function (a) { return f.replaces.test(a.getAttribute('href') || ''); });
        var html = card(k, f, w);
        if (old.length) { old[0].insertAdjacentHTML('beforebegin', html); old.forEach(function (a) { a.remove(); }); }
        else list.insertAdjacentHTML('beforeend', html);
        css();
        return;
      }
      var prev = f.after && list.querySelector('a.hub-item[data-feature="' + f.after + '"]');
      if (prev) { prev.insertAdjacentHTML('afterend', card(k, f, w)); css(); return; }
      cards += card(k, f, w);
    });
    homeworkHelp(list, w);
    noSlidesNote(list, w);
    if (!cards) return;
    css();
    list.insertAdjacentHTML('beforeend', '<div class="hub-group">Try It Yourself</div>' + cards);
  }

  // under the Graded Homework card: where to get help (pilot: students stuck on homework did not find it)
  function homeworkHelp(list, w) {
    if (!on('practice')) return;
    var hw = Array.prototype.filter.call(list.querySelectorAll('a.hub-item'), function (a) { return /Graded Homework/.test(a.textContent); })[0];
    if (!hw || list.querySelector('.hub-help')) return;
    css();
    hw.insertAdjacentHTML('afterend', '<p class="hub-help">Stuck on a part? This week’s <a href="practice-problems.html?w=' + w + '">Worked Problems</a> are the same kinds of questions, checked step by step, or <button type="button" class="hub-help-ask" data-ask-open>ask the course AI to walk you through it</button>.</p>');
    var b = list.querySelector('.hub-help-ask');
    b.addEventListener('click', function () { if (window.EC224Ask) window.EC224Ask.open({ tutor: true, opener: b }); });
  }

  // weeks without a slides card (1, 8 to 12 so far): say so, instead of leaving students to hunt (pilot)
  function noSlidesNote(list, w) {
    if (!on('practice') || list.querySelector('a.hub-item[href$="-slides.html"]') || list.querySelector('.hub-note')) return;
    var grp = list.querySelector('.hub-group');
    if (!grp) return;
    css();
    grp.insertAdjacentHTML('afterend', '<p class="hub-note">Slides and lecture videos for week ' + w + ' are not on this site yet. The textbook chapter below covers the lecture material.</p>');
  }

  function strip() {
    if (!preview) return;
    css();
    var d = document.createElement('div');
    d.className = 'feat-strip';
    var off = location.pathname + (location.search.replace(/[?&]preview=(on|off)\b/, '').replace(/^&/, '?') || '');
    off += (off.indexOf('?') >= 0 ? '&' : '?') + 'preview=off';
    d.innerHTML = '<span>Preview features are on in this browser (the Practice section, course review and tutor mode). Students do not see them yet.</span><a href="' + esc(off) + '">Turn off</a>';
    document.body.insertBefore(d, document.body.firstChild);
  }

  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  ready(function () { hubCards(); strip(); practiceNav(); });
})();
