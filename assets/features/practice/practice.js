/* ============================================================================
 * EC224 Practice section: one tab bar shared by the four practice pages of a week
 *
 *   Worked Problems     practice-problems.html?w=N   (assets/features/drills/)
 *   Graph Questions     draw-it.html?w=N             (assets/features/draw/)
 *   Flashcards          weekN-flashcards.html        (the existing flashcard pages, unchanged)
 *   Textbook Questions  practice-textbook.html?w=N   (assets/features/practice/)
 *
 * Optional feature "practice" (assets/features/features.js), which loads this file
 * on those pages and replaces the week hub's separate practice cards with a single
 * "Practice" card. Turn the feature off and every page is exactly as before.
 * ==========================================================================*/
(function () {
  'use strict';
  if (window.__ec224PracticeNav) return;
  window.__ec224PracticeNav = true;

  var GRAPH_WEEKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var path = location.pathname.split('/').pop() || '';
  var fm = /^week(\d+)-flashcards\.html$/.exec(path);
  var qm = /[?&]w=(\d+)/.exec(location.search);
  var w = fm ? +fm[1] : qm ? +qm[1] : 1;
  if (!(w >= 1 && w <= 12)) w = 1;

  var tabs = [
    { id: 'problems', label: 'Worked Problems', href: 'practice-problems.html?w=' + w, file: 'practice-problems.html' },
    { id: 'graphs', label: 'Graph Questions', href: 'draw-it.html?w=' + w, file: 'draw-it.html', weeks: GRAPH_WEEKS },
    { id: 'cards', label: 'Flashcards', href: 'week' + w + '-flashcards.html', file: 'week' + w + '-flashcards.html' },
    { id: 'book', label: 'Textbook Questions', href: 'practice-textbook.html?w=' + w, file: 'practice-textbook.html' },
    // the course review, opened with weeks 1 to this week ticked (assets/features/review/)
    { id: 'review', label: 'Review so far', href: 'review.html?upto=' + w, file: 'review.html', on: 'review' }
  ].filter(function (t) { return (!t.weeks || t.weeks.indexOf(w) >= 0) && (!t.on || (window.EC224Features && window.EC224Features.on(t.on))); });

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function css() {
    if (document.getElementById('pr-nav-css')) return;
    var l = document.createElement('link');
    l.id = 'pr-nav-css'; l.rel = 'stylesheet'; l.href = 'assets/features/practice/practice.css';
    document.head.appendChild(l);
  }

  function mount() {
    if (document.querySelector('.pr-nav')) return;
    css();
    var nav = document.createElement('nav');
    nav.className = 'pr-nav';
    nav.setAttribute('aria-label', 'Week ' + w + ' practice');
    nav.innerHTML =
      '<div class="pr-inner">' +
        '<p class="pr-kicker"><a href="week' + w + '.html">Week ' + w + '</a><span aria-hidden="true">/</span>Practice</p>' +
        '<div class="pr-tabs">' + tabs.map(function (t) {
          var here = t.file === path;
          return '<a class="pr-tab' + (here ? ' is-here' : '') + '" href="' + esc(t.href) + '"' + (here ? ' aria-current="page"' : '') + '>' + esc(t.label) + '</a>';
        }).join('') + '</div>' +
      '</div>';
    var top = document.querySelector('.topbar');
    if (top && top.parentNode) top.parentNode.insertBefore(nav, top.nextSibling);
    else document.body.insertBefore(nav, document.body.firstChild);
    document.body.classList.add('has-pr-nav');
    // the top bar names the section, not the tool
    var here = document.querySelector('.topbar .crumb-here');
    var cur = tabs.filter(function (t) { return t.file === path; })[0];
    if (here && cur) here.textContent = 'Practice';
    var wk = document.querySelector('.topbar a[href^="week"], #dr-crumb-week, #di-crumb-week');
    if (wk) { wk.textContent = 'Week ' + w; wk.setAttribute('href', 'week' + w + '.html'); }
    var cur2 = nav.querySelector('.is-here');
    if (cur2 && cur2.scrollIntoView) { try { cur2.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
  }

  /* Flashcards: when a long answer pushes the rating buttons below the screen, a copy of them
   * sits at the bottom edge until the real ones scroll into view (pilot: students scrolled to
   * find them; position: sticky does not work inside the 3D card flip). */
  function ratingDock() {
    if (!fm) return;
    var dock = document.createElement('div');
    dock.className = 'pr-dock'; dock.hidden = true;
    dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', 'Rate this card');
    document.body.appendChild(dock);
    var row = null, io = null;
    function sync() {
      var r = document.querySelector('.fc-card-inner.flipped .fc-rate-row, .fc-flipped .fc-rate-row');
      if (!r) { var any = document.querySelector('.fc-rate-row'); if (any && any.getBoundingClientRect().height && getComputedStyle(any).visibility !== 'hidden' && document.querySelector('.flipped')) r = any; }
      if (r === row) return;
      row = r; dock.hidden = true;
      if (io) io.disconnect();
      if (!row) return;
      dock.innerHTML = '';
      Array.prototype.forEach.call(row.querySelectorAll('button'), function (b) {
        var c = document.createElement('button');
        c.type = 'button'; c.className = 'pr-dock-btn';
        var t = b.cloneNode(true); Array.prototype.forEach.call(t.querySelectorAll('.kh, .fc-kbd'), function (k) { k.remove(); });
        c.textContent = t.textContent.replace(/\s+/g, ' ').trim();
        c.style.color = b.style.color; c.style.borderColor = b.style.color;
        c.addEventListener('click', function () { dock.hidden = true; b.click(); });
        dock.appendChild(c);
      });
      io = new IntersectionObserver(function (es) {
        var e = es[0];
        dock.hidden = e.isIntersecting || e.boundingClientRect.top < 0;
      });
      io.observe(row);
    }
    var root = document.getElementById('fc-root') || document.body;
    new MutationObserver(function () { setTimeout(sync, 60); }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    sync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(); ratingDock(); }); else { mount(); ratingDock(); }
})();
