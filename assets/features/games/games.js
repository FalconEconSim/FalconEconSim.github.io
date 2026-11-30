/* EC224 classroom games: shared code for host.html (projector) and play.html (phones).
 * Optional feature "games" (assets/features/features.js). The rooms run on a small
 * Cloudflare worker, C:\MicroSite\games-worker (outside this repo).
 *
 * window.EC224Games = { SERVER, GAMES, connect(url, onMsg), hist(...), trend(...), money, esc }
 */
(function () {
  'use strict';

  var SERVER = 'https://ec224-games.zachtwinship.workers.dev';
  // testing: ?server=http://127.0.0.1:8790 (local addresses only)
  var sm = /[?&]server=(http:\/\/(?:127\.0\.0\.1|localhost):\d+)/.exec(location.search);
  if (sm) SERVER = sm[1];

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(v) {
    var r = Math.round(v * 100) / 100;
    return '$' + (Math.abs(r - Math.round(r)) < 1e-9 ? Math.round(r).toLocaleString('en-US') : r.toFixed(2));
  }

  /* ---------- the games (numbers match the course textbook) ---------- */
  var GAMES = {
    pd: {
      week: 9, title: 'Restrict or overproduce?', short: 'Prisoner\u2019s dilemma',
      ref: 'Chapter 9, Section 9.4.3 (OPEC as a prisoner\u2019s dilemma)',
      pitch: 'Each student is an OPEC country, paired at random with another. Restrict output or overproduce.',
      intro: 'You are an OPEC country, paired at random with another country in the room. You both decide at the same time. Daily profit, $ millions (you first):',
      kind: 'choice',
      options: [['R', 'Restrict'], ['O', 'Overproduce']],
      table: [['', 'They restrict', 'They overproduce'], ['You restrict', '900, 900', '300, 1,200'], ['You overproduce', '1,200, 300', '600, 600']],
      unit: function (v) { return money(v) + 'M'; },
      label: function (v) { return v === 'R' ? 'Restrict' : 'Overproduce'; },
      summary: function (vals) { var n = vals.length, r = vals.filter(function (v) { return v === 'R'; }).length; return n ? Math.round(100 * r / n) + '% restricted' : 'no choices'; },
      stat: function (vals) { return vals.length ? 100 * vals.filter(function (v) { return v === 'R'; }).length / vals.length : null; },
      statName: '% who restricted', statMax: 100, refs: [{ v: 0, name: 'Nash: nobody restricts' }],
      theory: 'Overproduce is a dominant strategy: it pays more whatever the other country does (1,200 &gt; 900 and 600 &gt; 300). So the Nash equilibrium is both overproducing, at 600 each, even though both restricting would give each of them 900. Promises to restrict do not help, because each country still gains by breaking them.'
    },
    cournot: {
      week: 10, title: 'Cournot duopoly', short: 'Cournot',
      ref: 'Chapter 10, Section 10.2 (P = 120 \u2212 Q, MC = 0)',
      pitch: 'Each student is a firm, paired at random with a rival. Both choose output at the same time.',
      intro: 'You run a firm, paired at random with a rival firm in the room. You both choose output at the same time. The market price is P = 120 \u2212 (your output + rival\u2019s output), and production is free (MC = 0). Your profit = P \u00d7 your output.',
      kind: 'number', min: 0, max: 60, step: 1, start: 30, noun: 'units',
      unit: function (v) { return money(v); },
      label: function (v) { return v + ' units'; },
      summary: function (vals) { if (!vals.length) return 'no choices'; var a = vals.reduce(function (s, v) { return s + v; }, 0) / vals.length; return 'average output ' + a.toFixed(1); },
      stat: function (vals) { return vals.length ? vals.reduce(function (s, v) { return s + v; }, 0) / vals.length : null; },
      statName: 'average output', statMax: 60, refs: [{ v: 40, name: 'Cournot-Nash 40' }, { v: 30, name: 'Collusion 30' }],
      bins: { from: 0, to: 60, width: 5 },
      theory: 'Firm A\u2019s best response is q<sub>A</sub> = 60 \u2212 q<sub>B</sub>/2. Both firms on their best responses gives the Cournot-Nash equilibrium: 40 each, P = $40, profit $1,600 each. Splitting the monopoly output (30 each) would pay $1,800 each, but it is not stable: if your rival makes 30, your best response is 45, which earns $2,025.'
    },
    pg: {
      week: 11, title: 'Fund the public good', short: 'Public goods',
      ref: 'Chapter 11, Section 11.3 (free riding as a game)',
      pitch: 'Students are grouped at random (about 4 per group). Each decides how many of 10 tokens to put in a shared pot.',
      intro: 'You are in a group of about 4 people chosen at random. You have 10 tokens. Every token you keep earns you $1. Every token anyone puts in the pot earns $0.50 for EACH member of the group, you included.',
      kind: 'number', min: 0, max: 10, step: 1, start: 5, noun: 'tokens',
      unit: function (v) { return money(v); },
      label: function (v) { return v + (v === 1 ? ' token' : ' tokens'); },
      summary: function (vals) { if (!vals.length) return 'no choices'; var a = vals.reduce(function (s, v) { return s + v; }, 0) / vals.length; return 'average contribution ' + a.toFixed(1) + ' of 10'; },
      stat: function (vals) { return vals.length ? vals.reduce(function (s, v) { return s + v; }, 0) / vals.length : null; },
      statName: 'average contribution', statMax: 10, refs: [{ v: 0, name: 'Nash: give 0' }, { v: 10, name: 'Efficient: give 10' }],
      bins: { from: 0, to: 10, width: 1 },
      theory: 'A token in the pot costs you $1 and pays you back only $0.50, so giving nothing is a dominant strategy and the Nash equilibrium is no contributions ($10 each). But each token returns $2 to a group of four, so everyone giving all 10 is efficient ($20 each). Each member counts only their own benefit: that is free riding. Contributions usually fall as rounds go on.'
    }
  };

  /* ---------- a socket that reconnects ---------- */
  function connect(url, onMsg, onState) {
    var ws = null, closedByUs = false, tries = 0, timer = null;
    function open() {
      try { ws = new WebSocket(url); } catch (e) { retry(); return; }
      ws.onopen = function () { tries = 0; onState && onState('live'); };
      ws.onmessage = function (e) { try { onMsg(JSON.parse(e.data)); } catch (x) {} };
      ws.onclose = function (e) {
        if (closedByUs) return;
        if (e.code === 1000 && /expired/.test(e.reason || '')) { onState && onState('expired'); return; }
        retry();
      };
    }
    function retry() {
      onState && onState(tries > 1 ? 'lost' : 'reconnecting');
      clearTimeout(timer);
      timer = setTimeout(open, Math.min(8000, 500 * Math.pow(2, tries++)));
    }
    open();
    return {
      send: function (o) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; },
      close: function () { closedByUs = true; clearTimeout(timer); try { ws.close(); } catch (e) {} }
    };
  }

  /* ---------- charts (SVG strings, styled by games.css) ---------- */
  // hist(game, values, mine): bar chart of this round's choices; `mine` highlights the viewer's bar
  function hist(g, vals, mine) {
    var cats;
    if (g.kind === 'choice') {
      cats = g.options.map(function (o) { return { key: o[0], label: o[1], n: vals.filter(function (v) { return v === o[0]; }).length, has: mine === o[0] }; });
    } else {
      cats = [];
      for (var x = g.bins.from; x <= g.bins.to; x += g.bins.width) {
        var hi = x + g.bins.width - 1;            // integer choices: bins are [x, x + width - 1]
        if (hi > g.bins.to) hi = g.bins.to;
        var lo = x;
        cats.push({ lo: lo, hi: hi, label: hi > lo ? lo + '\u2013' + hi : String(lo),
          n: vals.filter(function (v) { return v >= lo && v <= hi; }).length, has: mine != null && mine >= lo && mine <= hi });
        if (hi === g.bins.to) break;
      }
    }
    var W = 440, H = 250, L = 34, R = 8, T = 20, B = 46, pw = W - L - R, ph = H - T - B;
    var top = Math.max(1, Math.max.apply(null, cats.map(function (c) { return c.n; })));
    var tstep = Math.max(1, Math.ceil(top / 4)), max = tstep * Math.ceil(top / tstep);
    var bw = pw / cats.length, s = '';
    for (var gv = 0; gv <= max; gv += tstep) {
      var gy = T + ph - ph * gv / max;
      s += '<line class="gm-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text class="gm-tick" x="' + (L - 6) + '" y="' + (gy + 4) + '" text-anchor="end">' + gv + '</text>';
    }
    cats.forEach(function (c, i) {
      var h = ph * c.n / max, x = L + i * bw + bw * 0.12, w = bw * 0.76;
      s += '<rect class="gm-bar' + (c.has ? ' gm-mine' : '') + '" x="' + x + '" y="' + (T + ph - h) + '" width="' + w + '" height="' + Math.max(h, 0) + '" rx="2"/>';
      if (c.n) s += '<text class="gm-n" x="' + (x + w / 2) + '" y="' + (T + ph - h - 5) + '" text-anchor="middle">' + c.n + '</text>';
      if (g.kind === 'choice' || cats.length <= 12 || i % 2 === 0) s += '<text class="gm-tick" x="' + (x + w / 2) + '" y="' + (T + ph + 18) + '" text-anchor="middle">' + esc(c.label) + '</text>';
    });
    if (g.kind === 'number' && g.refs) {
      g.refs.forEach(function (r, j) {
        var idx = (r.v - g.bins.from) / g.bins.width, rx = L + (Math.floor(idx) + 0.5) * bw;
        s += '<line class="gm-ref gm-ref' + j + '" x1="' + rx + '" x2="' + rx + '" y1="' + T + '" y2="' + (T + ph) + '"/>';
      });
    }
    s += '<line class="gm-axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (T + ph) + '" y2="' + (T + ph) + '"/>';
    s += '<text class="gm-axlabel" x="' + (L + pw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + (g.kind === 'choice' ? 'choice' : g.noun + ' chosen') + '</text>';
    var legend = g.kind === 'number' && g.refs ? '<p class="gm-legend">' + g.refs.map(function (r, j) { return '<span class="gm-key gm-key' + j + '"></span>' + esc(r.name); }).join(' ') + (mine != null ? ' <span class="gm-key gm-key-mine"></span>your choice' : '') + '</p>' : (mine != null ? '<p class="gm-legend"><span class="gm-key gm-key-mine"></span>your choice</p>' : '');
    return '<svg class="gm-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('How many chose each option: ' + cats.map(function (c) { return c.label + ' ' + c.n; }).join(', ')) + '">' + s + '</svg>' + legend;
  }

  // trend(game, rounds): the class statistic round by round, with the theory lines
  function trend(g, rounds) {
    var pts = rounds.map(function (r) { return { r: r.round, v: g.stat(r.values) }; }).filter(function (p) { return p.v != null; });
    var W = 440, H = 240, L = 34, R = 140, T = 16, B = 40, pw = W - L - R, ph = H - T - B, max = g.statMax;
    var n = Math.max(5, pts.length), s = '';
    function X(i) { return L + (n === 1 ? pw / 2 : pw * i / (n - 1)); }
    function Y(v) { return T + ph - ph * v / max; }
    [0, 0.5, 1].forEach(function (f) {
      s += '<line class="gm-grid" x1="' + L + '" x2="' + (L + pw) + '" y1="' + Y(max * f) + '" y2="' + Y(max * f) + '"/><text class="gm-tick" x="' + (L - 6) + '" y="' + (Y(max * f) + 4) + '" text-anchor="end">' + Math.round(max * f) + '</text>';
    });
    (g.refs || []).forEach(function (r, j) {
      s += '<line class="gm-ref gm-ref' + j + '" x1="' + L + '" x2="' + (L + pw) + '" y1="' + Y(r.v) + '" y2="' + Y(r.v) + '"/><text class="gm-reftext gm-reftext' + j + '" x="' + (L + pw + 8) + '" y="' + (Y(r.v) + 4) + '">' + esc(r.name) + '</text>';
    });
    if (pts.length) {
      s += '<polyline class="gm-line" points="' + pts.map(function (p, i) { return X(i) + ',' + Y(p.v); }).join(' ') + '"/>';
      pts.forEach(function (p, i) { s += '<circle class="gm-dot" cx="' + X(i) + '" cy="' + Y(p.v) + '" r="5"/>'; });
    }
    for (var i = 0; i < n; i++) s += '<text class="gm-tick" x="' + X(i) + '" y="' + (T + ph + 18) + '" text-anchor="middle">' + (i + 1) + '</text>';
    s += '<text class="gm-axlabel" x="' + (L + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle">round</text>';
    return '<svg class="gm-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(g.statName + ' by round: ' + pts.map(function (p) { return 'round ' + p.r + ' ' + p.v.toFixed(1); }).join(', ')) + '">' + s + '</svg>';
  }

  window.EC224Games = { SERVER: SERVER, GAMES: GAMES, connect: connect, hist: hist, trend: trend, money: money, esc: esc };
})();
