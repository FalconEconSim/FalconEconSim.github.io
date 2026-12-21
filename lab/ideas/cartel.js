/* Hold the Line: a short illustrated explorable about cartels for EC224 (Weeks 9 and 10).
   Usage: CartelGame.mount(element, { start: sceneIndex }). Builds its own DOM and scoped CSS (cg- prefix).
   Payoffs are the course's OPEC example (Week 9 flashcards, card 15):
   both keep the quota $900 each, pump extra vs keep $1,200 / $300, both pump extra $600 each.
   Scenes: title, the deal, one night, the temptation, month after month, tournament, the market decides, wrap up. */
(function () {
  'use strict';

  var PAY = { KK: [900, 900], CK: [1200, 300], KC: [300, 1200], CC: [600, 600] };
  var STRATS = ['echo', 'gusher', 'grim', 'patience', 'sunny'];
  var RIVALS = ['echo', 'gusher', 'grim', 'patience'];
  var MONTHS = 5;
  var INK = '#14181b';

  var LOOK = {
    you:      { name: 'You',        body: '#7a1f5c', top: '#94356f', dark: '#5a1544', hat: 'hardhat' },
    stranger: { name: 'The stranger', body: '#5b6a72', top: '#71828b', dark: '#46545b', hat: 'fedora' },
    mystery:  { name: 'Mystery rival', body: '#a9b1ad', top: '#bcc3bf', dark: '#8e9893', hat: 'none' },
    echo:     { name: 'Echo',       body: '#3f6a8a', top: '#5482a3', dark: '#2f5470', hat: 'cap' },
    gusher:   { name: 'Gusher',     body: '#b3412c', top: '#c95a43', dark: '#8f3222', hat: 'cowboy' },
    grim:     { name: 'Grim',       body: '#2f363b', top: '#475057', dark: '#1d2225', hat: 'tophat' },
    patience: { name: 'Patience',   body: '#256647', top: '#35805b', dark: '#1a4c34', hat: 'boater' },
    sunny:    { name: 'Sunny',      body: '#d39a1f', top: '#e3b244', dark: '#a87914', hat: 'beanie' }
  };

  var INFO = {
    echo: { tag: 'Copies your last move',
      blurb: 'Echo keeps the quota in month 1, then copies whatever you did the month before. Cheat and it cheats right back. Return to the deal and so does Echo. Economists call this tit for tat.' },
    gusher: { tag: 'Always pumps extra',
      blurb: 'Gusher pumps flat out every month, deal or no deal. Keeping the quota against Gusher just hands it your customers.' },
    grim: { tag: 'Never forgives',
      blurb: 'Grim keeps the quota until the first time you cheat. After that it pumps extra every month, forever. Economists call this a grim trigger.' },
    patience: { tag: 'Forgives one slip',
      blurb: 'Patience shrugs off a single cheat. It only pumps extra after you cheat two months in a row, and goes back to the deal as soon as you do.' },
    sunny: { tag: 'Always keeps the quota',
      blurb: 'Sunny keeps the quota every month, whatever anyone does.' }
  };

  /* A strategy sees its own history, the rival's history, the month t (0 based),
     the match length N and whether everyone knows which month is last. */
  function decide(key, mine, theirs, t, N, known) {
    if (key === 'gusher') return 'C';
    if (key === 'sunny') return 'K';
    if (known && t === N - 1) return 'C';
    if (key === 'echo') return t === 0 ? 'K' : theirs[t - 1];
    if (key === 'grim') return theirs.indexOf('C') >= 0 ? 'C' : 'K';
    if (key === 'patience') return (t >= 2 && theirs[t - 1] === 'C' && theirs[t - 2] === 'C') ? 'C' : 'K';
    return 'K';
  }
  function match(a, b, N, known) {
    var ha = [], hb = [], sa = 0, sb = 0;
    for (var t = 0; t < N; t++) {
      var x = decide(a, ha, hb, t, N, known), y = decide(b, hb, ha, t, N, known);
      ha.push(x); hb.push(y);
      var p = PAY[x + y]; sa += p[0]; sb += p[1];
    }
    return [sa, sb];
  }

  /* ---------- CSS ---------- */
  var CSS = [
    '.cg{--cg-paper:#eff1ee;--cg-raised:#fbfbf9;--cg-ink:#14181b;--cg-soft:#4a5257;--cg-line:#d3d8d4;',
    '--cg-plum:#7a1f5c;--cg-plum-d:#5f1747;--cg-plum-w:#f3e6ee;--cg-green:#256647;--cg-green-w:#e2efe7;',
    '--cg-red:#b3412c;--cg-red-w:#f8e5df;--cg-amber:#c98a1b;--cg-amber-w:#f7ecd4;--cg-slate:#3f6a8a;',
    'font-family:"Libre Franklin",system-ui,sans-serif;color:var(--cg-ink);background:var(--cg-raised);',
    'border:1px solid var(--cg-line);border-radius:20px;max-width:940px;margin:0 auto;box-sizing:border-box;',
    'line-height:1.5;font-size:17px;overflow:hidden;text-align:left;box-shadow:0 1px 0 rgba(20,24,27,.04),0 12px 32px -18px rgba(20,24,27,.25)}',
    '.cg *,.cg *::before,.cg *::after{box-sizing:border-box}',
    '.cg p{max-width:62ch;margin:0 0 12px}',
    '.cg button{font-family:inherit}',
    '.cg-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    /* head */
    '.cg-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 22px;background:#fff;border-bottom:1px solid var(--cg-line)}',
    '.cg-brand{display:flex;align-items:center;gap:9px;font-weight:800;font-size:16px;letter-spacing:.01em}',
    '.cg-brand small{font-weight:600;color:var(--cg-soft);font-size:13px}',
    '.cg-nav{display:flex;gap:6px;align-items:center;list-style:none;margin:0;padding:0}',
    '.cg-dot{display:block;width:11px;height:11px;border-radius:6px;border:2px solid #bcc3bf;background:transparent;padding:0;cursor:pointer;transition:width .25s,background .2s,border-color .2s}',
    '.cg-dot.cg-seen{border-color:var(--cg-plum)}',
    '.cg-dot.cg-on{width:26px;background:var(--cg-plum);border-color:var(--cg-plum)}',
    '.cg-dot:disabled{cursor:default}',
    '.cg-dot:focus-visible{outline:3px solid var(--cg-plum);outline-offset:2px}',
    /* body */
    '.cg-body{padding:24px 28px 6px;min-height:560px}',
    '.cg-scene{animation:cg-in .45s ease both}',
    '@keyframes cg-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.cg-kick{font-size:12.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--cg-plum);margin:0 0 6px}',
    '.cg .cg-h{font-size:30px;line-height:1.14;font-weight:800;letter-spacing:-.015em;margin:0 0 10px;max-width:28ch;outline:none}',
    '.cg .cg-lead{font-size:18px;color:#2b3236}',
    '.cg .cg-soft{color:var(--cg-soft)}',
    '.cg-title{text-align:center;padding-top:6px}',
    '.cg-title .cg-h{font-size:52px;max-width:none;margin:8px 0 6px;letter-spacing:-.025em}',
    '.cg-title .cg-h span{color:var(--cg-plum)}',
    '.cg-title p{margin-left:auto;margin-right:auto}',
    '.cg-meta{font-size:14px;color:var(--cg-soft);font-weight:600}',
    /* stage */
    '.cg-stage{display:block;width:100%;height:auto;border-radius:16px;margin:8px 0 0;user-select:none;-webkit-user-select:none}',
    '.cg-ch .cg-bob{animation:cg-bob 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}',
    '.cg-ch.cg-still .cg-bob{animation:none}',
    '.cg-act{transform-box:fill-box;transform-origin:50% 100%}',
    '.cg-eyes{transform-box:fill-box;transform-origin:50% 50%;animation:cg-blink 5.5s infinite}',
    '@keyframes cg-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}',
    '@keyframes cg-blink{0%,95%,100%{transform:scaleY(1)}97%{transform:scaleY(.1)}}',
    '.cg-hop{animation:cg-hop .6s cubic-bezier(.3,.7,.4,1)}',
    '@keyframes cg-hop{0%{transform:none}18%{transform:scale(1.07,.9)}50%{transform:translateY(-20px) scale(.95,1.07)}82%{transform:scale(1.05,.95)}100%{transform:none}}',
    '.cg-shake{animation:cg-shake .55s ease}',
    '@keyframes cg-shake{0%,100%{transform:none}15%{transform:translateX(-6px) rotate(-3deg)}35%{transform:translateX(6px) rotate(3deg)}55%{transform:translateX(-4px) rotate(-2deg)}75%{transform:translateX(3px)}}',
    '.cg-popin{animation:cg-popin .45s cubic-bezier(.3,1.5,.5,1) both}',
    '@keyframes cg-popin{from{transform:scale(0)}to{transform:scale(1)}}',
    '.cg-exit{animation:cg-exit .45s ease-in forwards}',
    '@keyframes cg-exit{to{transform:translateY(14px) scale(.4);opacity:0}}',
    '.cg-sign{transform-box:fill-box;transform-origin:50% 100%;animation:cg-popin .35s cubic-bezier(.3,1.5,.5,1) both}',
    '.cg-board{transform-box:fill-box;transform-origin:50% 0}',
    '.cg-swing{animation:cg-swing .7s ease}',
    '@keyframes cg-swing{0%{transform:rotate(0)}25%{transform:rotate(-5deg)}60%{transform:rotate(3deg)}100%{transform:rotate(0)}}',
    '.cg-lit .cg-act{filter:drop-shadow(0 0 6px rgba(122,31,92,.55))}',
    /* name plates under duel stage */
    '.cg-plates{display:flex;justify-content:space-between;gap:10px;margin:8px 0 2px}',
    '.cg-plate{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--cg-line);border-radius:12px;padding:6px 14px 6px 8px;min-width:0}',
    '.cg-plate b{display:block;font-size:15px;line-height:1.2}',
    '.cg-plate span{display:block;font-size:13px;color:var(--cg-soft);line-height:1.2}',
    '.cg-plate .cg-amt{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums;margin-left:auto;padding-left:8px;color:var(--cg-ink)}',
    '.cg-plate.cg-r{flex-direction:row-reverse;padding:6px 8px 6px 14px;text-align:right}',
    '.cg-plate.cg-r .cg-amt{margin-left:0;margin-right:auto;padding-left:0;padding-right:8px}',
    '.cg-chip{display:inline-block;width:12px;height:12px;border-radius:50%;flex:0 0 auto}',
    /* buttons */
    '.cg-btn{font:inherit;font-weight:700;font-size:16px;border-radius:999px;padding:11px 22px;cursor:pointer;line-height:1.2;',
    'border:2px solid transparent;transition:background .15s,border-color .15s,color .15s,transform .1s,opacity .15s}',
    '.cg-btn:active{transform:translateY(1px)}',
    '.cg-btn:focus-visible,.cg input:focus-visible{outline:3px solid var(--cg-plum);outline-offset:3px}',
    '.cg-btn-main{background:var(--cg-plum);color:#fff}',
    '.cg-btn-main:hover{background:var(--cg-plum-d)}',
    '.cg-btn-ghost{background:transparent;color:var(--cg-soft);border-color:var(--cg-line)}',
    '.cg-btn-ghost:hover{border-color:var(--cg-soft);color:var(--cg-ink)}',
    '.cg-btn[disabled]{opacity:.4;cursor:default}',
    '.cg-btn[hidden]{display:none}',
    '.cg-choices{display:flex;gap:12px;justify-content:center;margin:14px 0 6px;flex-wrap:wrap}',
    '.cg-pick{font:inherit;cursor:pointer;display:flex;align-items:center;gap:12px;border-radius:16px;padding:10px 20px 10px 12px;',
    'border:2px solid;background:#fff;text-align:left;transition:transform .12s,box-shadow .15s,background .15s;min-width:230px;flex:0 1 auto}',
    '.cg-pick:hover{transform:translateY(-2px);box-shadow:0 6px 16px -8px rgba(20,24,27,.35)}',
    '.cg-pick:focus-visible{outline:3px solid var(--cg-plum);outline-offset:3px}',
    '.cg-pick b{display:block;font-size:17px;line-height:1.2}',
    '.cg-pick span{display:block;font-size:13.5px;color:var(--cg-soft);line-height:1.25}',
    '.cg-pick svg{flex:0 0 auto}',
    '.cg-pick-k{border-color:var(--cg-green)}.cg-pick-k b{color:var(--cg-green)}',
    '.cg-pick-c{border-color:var(--cg-red)}.cg-pick-c b{color:var(--cg-red)}',
    '.cg-pick-k.cg-sel{background:var(--cg-green-w)}.cg-pick-c.cg-sel{background:var(--cg-red-w)}',
    '.cg-pick[disabled]{opacity:.4;cursor:default;transform:none;box-shadow:none}','.cg-pick[disabled].cg-sel{opacity:1}',
    '.cg-say{text-align:center;font-size:17px;min-height:3.2em;margin:10px auto 0!important;max-width:58ch}',
    '.cg-say b.cg-k{color:var(--cg-green)}.cg-say b.cg-c{color:var(--cg-red)}',
    /* tabs on the deal scene */
    '.cg-tabs{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:14px 0 4px}',
    '.cg-tab{font:inherit;font-weight:700;font-size:15px;cursor:pointer;border-radius:999px;padding:9px 16px;background:#fff;border:2px solid var(--cg-line);color:var(--cg-ink);display:flex;align-items:center;gap:8px}',
    '.cg-tab:hover{border-color:var(--cg-soft)}',
    '.cg-tab[aria-pressed="true"]{border-color:var(--cg-plum);background:var(--cg-plum-w);color:var(--cg-plum)}',
    '.cg-tab:focus-visible{outline:3px solid var(--cg-plum);outline-offset:2px}',
    '.cg-tab i{display:inline-flex;gap:3px}',
    '.cg-tab i u{display:block;width:10px;height:10px;border-radius:3px;text-decoration:none}',
    /* temptation scene */
    '.cg-cases{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0 8px}',
    '.cg-case{background:#fff;border:1px solid var(--cg-line);border-radius:16px;padding:14px 16px 16px;transition:opacity .4s}',
    '.cg-case.cg-wait{opacity:.28}',
    '.cg-case-h{display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px;margin-bottom:10px;line-height:1.25}',
    '.cg-case-h em{font-style:normal;color:var(--cg-green)}.cg-case-h em.cg-c{color:var(--cg-red)}',
    '.cg-bar{display:grid;grid-template-columns:128px 1fr;gap:10px;align-items:center;margin:8px 0}',
    '.cg-bar>span{font-size:14px;font-weight:700;line-height:1.2}',
    '.cg-bar>span.cg-k{color:var(--cg-green)}.cg-bar>span.cg-c{color:var(--cg-red)}',
    '.cg-track{position:relative;height:30px}',
    '.cg-fill{position:absolute;left:0;top:0;bottom:0;border-radius:6px;width:0;transition:width .8s cubic-bezier(.3,.8,.3,1);',
    'background:repeating-linear-gradient(90deg,#2f7a54 0 14px,#3d8d64 14px 16px)}',
    '.cg-fill.cg-lose{background:repeating-linear-gradient(90deg,#9fb8aa 0 14px,#b0c7ba 14px 16px)}',
    '.cg-val{position:absolute;top:50%;transform:translateY(-50%);font-weight:800;font-variant-numeric:tabular-nums;font-size:15px;white-space:nowrap;padding-left:8px;transition:left .8s cubic-bezier(.3,.8,.3,1)}',
    '.cg-best{display:inline-block;margin-left:6px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;background:var(--cg-plum);color:#fff;border-radius:999px;padding:2px 7px;vertical-align:2px}',
    '.cg-verdict{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:center;margin-top:14px;animation:cg-in .5s ease both}',
    '.cg-mx{width:100%;border-collapse:separate;border-spacing:6px;table-layout:fixed}',
    '.cg-mx th{font-size:13px;font-weight:700;color:var(--cg-soft);padding:2px 4px;text-align:center;line-height:1.2}',
    '.cg-mx th.cg-rowh{text-align:right}',
    '.cg-mx td{background:#fff;border:2px solid var(--cg-line);border-radius:12px;padding:10px 4px;text-align:center;font-variant-numeric:tabular-nums;font-weight:800;font-size:16px;line-height:1.25;position:relative}',
    '.cg-mx td small{display:block;font-size:11.5px;font-weight:700;color:var(--cg-soft);letter-spacing:.02em}',
    '.cg-mx td.cg-here{border-color:var(--cg-red);background:var(--cg-red-w)}',
    '.cg-mx td.cg-could{border-color:var(--cg-green);border-style:dashed;background:var(--cg-green-w)}',
    '.cg-cap{font-size:13px;color:var(--cg-soft);margin:6px 0 0!important}',
    /* repeated play */
    '.cg-bar2{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:4px 0 0}',
    '.cg-pill{display:inline-block;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;background:var(--cg-plum-w);color:var(--cg-plum);border-radius:999px;padding:4px 11px}',
    '.cg-hist{display:grid;grid-template-columns:auto repeat(5,1fr);gap:5px 6px;align-items:center;margin:10px auto 0;max-width:460px}',
    '.cg-hist>b{font-size:12px;color:var(--cg-soft);text-transform:uppercase;letter-spacing:.05em;padding-right:4px}',
    '.cg-hc{height:24px;border-radius:7px;border:1.5px dashed #c3cac6;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;letter-spacing:.03em}',
    '.cg-hc.cg-k{background:var(--cg-green);border:0}.cg-hc.cg-c{background:var(--cg-red);border:0}',
    '.cg-hc.cg-now{border:2px solid var(--cg-plum)}',
    '.cg-reveal{display:flex;gap:16px;align-items:center;background:#fff;border:2px solid var(--cg-line);border-radius:18px;padding:14px 18px;margin:12px auto 0;max-width:640px;animation:cg-in .45s ease both}',
    '.cg-reveal h3{margin:0 0 2px;font-size:20px;font-weight:800;line-height:1.2}',
    '.cg-reveal h3 small{font-size:13px;font-weight:700;color:var(--cg-soft);margin-left:6px}',
    '.cg-reveal p{font-size:15.5px;margin:0 0 8px}',
    '.cg-reveal .cg-btn{margin-top:2px}',
    '.cg-sum{width:100%;max-width:520px;margin:10px auto 6px;border-collapse:collapse;font-variant-numeric:tabular-nums}',
    '.cg-sum th,.cg-sum td{padding:7px 8px;border-bottom:1px solid var(--cg-line);text-align:right;font-size:15px}',
    '.cg-sum th:first-child,.cg-sum td:first-child{text-align:left}',
    '.cg-sum th{font-size:12.5px;color:var(--cg-soft);font-weight:700}',
    '.cg-sum td:first-child{font-weight:700}','.cg-sum td:first-child svg{vertical-align:middle;margin-right:8px}',
    '.cg-sum tfoot td{font-weight:800;border-bottom:0}',
    /* tournament + market */
    '.cg-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:22px;margin-top:12px;align-items:start}',
    '.cg-box{background:#fff;border:1px solid var(--cg-line);border-radius:16px;padding:14px 16px}',
    '.cg-box h4{margin:0 0 8px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--cg-soft)}',
    '.cg-ctl{margin:0 0 12px}',
    '.cg-ctl label{display:flex;justify-content:space-between;font-weight:700;font-size:15px;margin-bottom:2px}',
    '.cg-ctl label output{font-variant-numeric:tabular-nums;color:var(--cg-plum)}',
    '.cg input[type=range]{width:100%;accent-color:var(--cg-plum);margin:4px 0}',
    '.cg-check{display:flex;gap:10px;align-items:flex-start;font-size:15px;font-weight:600;cursor:pointer;line-height:1.35}',
    '.cg-check input{width:18px;height:18px;accent-color:var(--cg-plum);margin:1px 0 0;flex:0 0 auto}',
    '.cg-row-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}',
    '.cg-note{font-size:15px;margin:10px 0 0!important;min-height:3em}',
    '.cg-now{font-size:16px;font-weight:700;color:var(--cg-ink);min-height:1.5em;text-align:center;margin:6px 0 0!important}',
    '.cg-board-l{position:relative}',
    '.cg-lb{position:absolute;left:0;right:0;height:46px;display:grid;grid-template-columns:22px 34px minmax(0,1fr);gap:8px;align-items:center;transition:top .6s cubic-bezier(.3,.8,.3,1)}',
    '.cg-lb .cg-rank{font-weight:800;color:var(--cg-soft);font-size:15px;text-align:right}',
    '.cg-lb .cg-nm{font-size:14px;font-weight:700;display:flex;justify-content:space-between;gap:8px;line-height:1.1;margin-bottom:4px}',
    '.cg-lb .cg-nm span{font-variant-numeric:tabular-nums}',
    '.cg-lb .cg-tr{height:9px;border-radius:5px;background:var(--cg-paper);overflow:hidden}',
    '.cg-lb .cg-tr i{display:block;height:100%;width:0;border-radius:5px;transition:width .35s ease}',
    '.cg-lb.cg-win .cg-rank{color:var(--cg-plum)}',
    '.cg-mix{display:grid;grid-template-columns:30px minmax(0,1fr);gap:2px 8px;align-items:center;margin-bottom:6px}',
    '.cg-mix label{display:flex;justify-content:space-between;font-size:14px;font-weight:700;margin:0}',
    '.cg-mix label output{color:var(--cg-soft);font-variant-numeric:tabular-nums}',
    '.cg-mix input[type=range]{margin:0}',
    '.cg-presets{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}',
    '.cg-presets button{font:inherit;font-size:13px;font-weight:700;border:1.5px solid var(--cg-line);background:#fff;border-radius:999px;padding:5px 11px;cursor:pointer;color:var(--cg-ink)}',
    '.cg-presets button:hover{border-color:var(--cg-soft)}',
    '.cg-presets button:focus-visible{outline:3px solid var(--cg-plum);outline-offset:2px}',
    '.cg-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13.5px;font-weight:700;margin:8px 0 2px;align-items:center}',
    '.cg-legend span{display:inline-flex;align-items:center;gap:6px}',
    '.cg-legend .cg-yr{margin-left:auto;font-size:15px;color:var(--cg-plum);font-weight:800}',
    '.cg-chart{display:block;width:100%;height:auto;margin-top:4px}',
    '.cg-evo{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:8px}',
    '.cg-evo .cg-box{margin-bottom:12px}','.cg-evo .cg-row-btns .cg-btn{padding:9px 16px;font-size:15px}',
    '.cg-banner{border-radius:14px;padding:10px 14px;font-weight:700;font-size:15.5px;margin:10px 0 0;background:var(--cg-paper);min-height:3.2em;display:flex;align-items:center;max-width:none!important}',
    '.cg-banner.cg-good{background:var(--cg-green-w);color:#1b4d35}',
    '.cg-banner.cg-bad{background:var(--cg-red-w);color:#7d2b1c}',
    /* wrap */
    '.cg-lessons{list-style:none;margin:14px 0 6px;padding:0;display:grid;gap:12px}',
    '.cg-lessons li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px;align-items:start;background:#fff;border:1px solid var(--cg-line);border-radius:16px;padding:14px 16px;font-size:17px;line-height:1.45}',
    '.cg-lessons li i{font-style:normal;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;font-weight:800;font-size:13px;color:#fff;line-height:1.05;text-align:center}',
    /* foot */
    '.cg-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 28px 20px}',
    '.cg-hint{font-size:13.5px;color:var(--cg-soft);text-align:center;flex:1}',
    '@media (max-width:760px){',
    '.cg-two,.cg-verdict,.cg-evo{grid-template-columns:minmax(0,1fr)}',
    '.cg-cases{grid-template-columns:minmax(0,1fr)}',
    '}',
    '@media (max-width:560px){',
    '.cg{border-radius:14px;font-size:16px}',
    '.cg-head{padding:10px 14px}',
    '.cg-brand small{display:none}',
    '.cg-body{padding:18px 14px 4px;min-height:0}',
    '.cg .cg-h{font-size:23px}',
    '.cg .cg-lead{font-size:16px}',
    '.cg-title .cg-h{font-size:38px}',
    '.cg-foot{padding:12px 14px 16px}',
    '.cg-hint{font-size:12.5px}',
    '.cg-pick{min-width:0;flex:1 1 100%;padding:8px 14px 8px 10px}',
    '.cg-choices{gap:8px}',
    '.cg-plate{padding:5px 10px 5px 6px;gap:6px}.cg-plate.cg-r{padding:5px 6px 5px 10px}',
    '.cg-plate b{font-size:13.5px;white-space:nowrap}.cg-plate div span{display:none}.cg-plate .cg-amt{font-size:17px}',
    '.cg-tab{font-size:13.5px;padding:7px 12px}',
    '.cg-bar{grid-template-columns:96px 1fr}',
    '.cg-reveal{flex-direction:column;text-align:center;padding:12px 14px}',
    '.cg-lessons li{grid-template-columns:36px minmax(0,1fr);font-size:15.5px;padding:12px}',
    '.cg-lessons li i{width:36px;height:36px;font-size:11px}',
    '.cg-say{font-size:15.5px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.cg *{animation:none!important;transition:none!important}}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('cg-style')) return;
    var s = document.createElement('style');
    s.id = 'cg-style'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- helpers ---------- */
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgFrag(str) {
    var g = document.createElementNS(SVGNS, 'g');
    g.innerHTML = str;
    return g.firstElementChild ? (g.childElementCount === 1 ? g.firstElementChild : g) : g;
  }
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---------- characters ---------- */
  function hat(kind, L) {
    switch (kind) {
      case 'hardhat':
        return '<path d="M-28 -96 Q-28 -126 0 -126 Q28 -126 28 -96 Z" fill="#f6f2e6"/>' +
          '<rect x="-4" y="-126" width="8" height="30" rx="3" fill="#e4ddc8"/>' +
          '<rect x="-38" y="-100" width="76" height="7" rx="3.5" fill="#f6f2e6"/>' +
          '<rect x="-38" y="-95" width="76" height="2" fill="#d9d1b9"/>';
      case 'fedora':
        return '<path d="M-22 -96 L-18 -120 Q0 -112 18 -120 L22 -96 Z" fill="#33393d"/>' +
          '<rect x="-22" y="-104" width="44" height="6" fill="#7a1f5c" opacity=".0"/>' +
          '<rect x="-21" y="-104" width="42" height="5" fill="#c9c2ac"/>' +
          '<path d="M-42 -96 Q0 -104 42 -96 Q40 -90 0 -92 Q-40 -90 -42 -96 Z" fill="#33393d"/>';
      case 'cap':
        return '<path d="M-27 -94 Q-27 -120 0 -120 Q27 -120 27 -94 Z" fill="#2a4357"/>' +
          '<path d="M10 -97 L46 -96 Q44 -89 30 -89 L10 -91 Z" fill="#22384a"/>' +
          '<circle cx="0" cy="-120" r="3.5" fill="#22384a"/>' +
          '<path d="M-14 -96 Q-14 -114 0 -118" stroke="#3d5b73" stroke-width="2" fill="none"/>';
      case 'cowboy':
        return '<path d="M-19 -97 L-15 -126 Q-8 -120 0 -124 Q8 -120 15 -126 L19 -97 Z" fill="#6e3b22"/>' +
          '<rect x="-19" y="-106" width="38" height="6" fill="#f0c75a"/>' +
          '<path d="M-46 -106 Q-38 -94 0 -94 Q38 -94 46 -106 Q48 -96 30 -90 L-30 -90 Q-48 -96 -46 -106 Z" fill="#7d4528"/>';
      case 'tophat':
        return '<rect x="-19" y="-140" width="38" height="44" rx="2" fill="#14181b"/>' +
          '<rect x="-19" y="-108" width="38" height="7" fill="#9aa3a0"/>' +
          '<rect x="-30" y="-100" width="60" height="6" rx="3" fill="#14181b"/>' +
          '<rect x="-15" y="-136" width="4" height="24" rx="2" fill="#2e3439"/>';
      case 'boater':
        return '<rect x="-23" y="-114" width="46" height="18" rx="3" fill="#ead9a2"/>' +
          '<rect x="-23" y="-106" width="46" height="6" fill="#1a4c34"/>' +
          '<ellipse cx="0" cy="-97" rx="42" ry="6" fill="#ead9a2"/>' +
          '<ellipse cx="0" cy="-98.5" rx="42" ry="2.5" fill="#f3e6bd"/>' +
          '<circle cx="16" cy="-106" r="4.5" fill="#f3f0e6"/><circle cx="16" cy="-106" r="1.8" fill="#d39a1f"/>';
      case 'beanie':
        return '<path d="M-28 -94 Q-28 -128 0 -128 Q28 -128 28 -94 Z" fill="#f0c75a"/>' +
          '<rect x="-30" y="-102" width="60" height="9" rx="4" fill="#e3b244"/>' +
          '<path d="M-12 -104 L-12 -122 M0 -104 L0 -127 M12 -104 L12 -122" stroke="#e3b244" stroke-width="2.4" stroke-linecap="round"/>' +
          '<circle cx="0" cy="-131" r="7" fill="#fff4cf"/>';
      default:
        return '';
    }
  }

  var MOUTH = {
    neutral: ['M-7 -47 Q0 -45.5 7 -47', 'none'],
    happy: ['M-9 -49.5 Q0 -40 9 -49.5', 'none'],
    grin: ['M-10 -50 Q0 -50.5 10 -50 Q8 -38 0 -38 Q-8 -38 -10 -50 Z', INK],
    sad: ['M-8 -43 Q0 -50.5 8 -43', 'none'],
    shock: ['M-4 -46 Q-4 -52 0 -52 Q4 -52 4 -46 Q4 -40 0 -40 Q-4 -40 -4 -46 Z', INK],
    smirk: ['M-8 -46 Q1 -43.5 9 -50', 'none'],
    angry: ['M-8 -44 Q0 -48.5 8 -44', 'none']
  };
  var BROW = {
    neutral: ['M-16 -72 L-5 -71.5', 'M5 -71.5 L16 -72'],
    happy: ['M-16 -72 Q-10.5 -76.5 -5 -73', 'M5 -73 Q10.5 -76.5 16 -72'],
    grin: ['M-16 -73 Q-10.5 -78 -5 -74', 'M5 -74 Q10.5 -78 16 -73'],
    sad: ['M-16 -69.5 L-5 -73.5', 'M5 -73.5 L16 -69.5'],
    shock: ['M-16 -75 Q-10.5 -79 -5 -76', 'M5 -76 Q10.5 -79 16 -75'],
    smirk: ['M-16 -72 L-5 -71', 'M5 -73.5 L16 -75.5'],
    angry: ['M-16 -74.5 L-5 -69.5', 'M5 -69.5 L16 -74.5']
  };

  /* One producer: an oil storage tank on stubby legs, a cream face plate, a valve arm and a hat. */
  function charSVG(key, o) {
    var L = LOOK[key];
    o = o || {};
    var x = o.x || 0, y = o.y || 0, s = o.s || 1, fl = o.flip ? -1 : 1;
    var delay = (o.delay != null ? o.delay : -Math.random() * 2.6).toFixed(2);
    var m = MOUTH.neutral, b = BROW.neutral;
    var parts = [
      '<g class="cg-ch' + (o.still ? ' cg-still' : '') + '" data-key="' + key + '" transform="translate(' + x + ' ' + y + ') scale(' + (s * fl) + ' ' + s + ')">',
      '<ellipse cx="0" cy="1" rx="42" ry="6" fill="#14181b" opacity=".13"/>',
      '<g class="cg-bob" style="animation-delay:' + delay + 's"><g class="cg-act">',
      '<rect x="-27" y="-12" width="9" height="12" rx="2" fill="' + L.dark + '"/><rect x="18" y="-12" width="9" height="12" rx="2" fill="' + L.dark + '"/>',
      '<rect x="36" y="-54" width="10" height="7" fill="' + L.dark + '"/>',
      '<circle cx="50" cy="-50.5" r="6.5" fill="none" stroke="' + L.dark + '" stroke-width="3"/>',
      '<path d="M50 -57 V-44 M43.5 -50.5 H56.5" stroke="' + L.dark + '" stroke-width="2"/>',
      '<rect x="-36" y="-94" width="72" height="84" rx="5" fill="' + L.body + '"/>',
      '<rect x="-36" y="-30" width="72" height="7" fill="' + L.dark + '"/>',
      '<circle cx="-27" cy="-26.5" r="1.7" fill="' + L.top + '"/><circle cx="-13" cy="-26.5" r="1.7" fill="' + L.top + '"/><circle cx="1" cy="-26.5" r="1.7" fill="' + L.top + '"/><circle cx="15" cy="-26.5" r="1.7" fill="' + L.top + '"/><circle cx="29" cy="-26.5" r="1.7" fill="' + L.top + '"/>',
      '<rect x="-31" y="-88" width="6" height="54" rx="3" fill="#fff" opacity=".13"/>',
      '<ellipse cx="0" cy="-94" rx="36" ry="7.5" fill="' + L.top + '"/>',
      '<rect x="-24" y="-82" width="48" height="46" rx="9" fill="#f7f3e8"/>',
      '<circle class="cg-cheek" cx="-15.5" cy="-51" r="3.6" fill="#e7a39b" opacity=".55"/><circle class="cg-cheek" cx="15.5" cy="-51" r="3.6" fill="#e7a39b" opacity=".55"/>',
      key === 'stranger'
        ? '<g class="cg-eyes"><rect x="-19" y="-68" width="16" height="10" rx="3" fill="' + INK + '"/><rect x="3" y="-68" width="16" height="10" rx="3" fill="' + INK + '"/><path d="M-3 -65 H3" stroke="' + INK + '" stroke-width="2"/><rect x="-16" y="-66" width="5" height="2.4" rx="1" fill="#fff" opacity=".5"/><rect x="6" y="-66" width="5" height="2.4" rx="1" fill="#fff" opacity=".5"/></g>'
        : '<g class="cg-eyes"><ellipse cx="-9.5" cy="-62" rx="3.7" ry="4.7" fill="' + INK + '"/><ellipse cx="10.5" cy="-62" rx="3.7" ry="4.7" fill="' + INK + '"/><circle cx="-8.3" cy="-63.6" r="1.2" fill="#fff"/><circle cx="11.7" cy="-63.6" r="1.2" fill="#fff"/></g>',
      '<path class="cg-brow" d="' + b[0] + '" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round" fill="none"/>',
      '<path class="cg-brow" d="' + b[1] + '" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round" fill="none"/>',
      '<path class="cg-mouth" d="' + m[0] + '" fill="' + m[1] + '" stroke="' + INK + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
      hat(L.hat, L),
      key === 'mystery' ? '<text x="0" y="-104" text-anchor="middle" font-size="34" font-weight="800" fill="#8e9893" transform="scale(' + fl + ' 1)">?</text>' : '',
      '</g></g></g>'
    ];
    return parts.join('');
  }

  function mood(ch, md) {
    if (!ch) return;
    var m = MOUTH[md] || MOUTH.neutral, b = BROW[md] || BROW.neutral;
    var mouth = ch.querySelector('.cg-mouth');
    if (mouth) { mouth.setAttribute('d', m[0]); mouth.setAttribute('fill', m[1]); }
    var br = ch.querySelectorAll('.cg-brow');
    if (br.length === 2) { br[0].setAttribute('d', b[0]); br[1].setAttribute('d', b[1]); }
    var ck = ch.querySelectorAll('.cg-cheek');
    for (var i = 0; i < ck.length; i++) ck[i].setAttribute('opacity', (md === 'happy' || md === 'grin') ? '.85' : '.45');
  }
  function react(ch, cls) {
    if (!ch || reduced()) return;
    var a = ch.querySelector('.cg-act');
    a.classList.remove('cg-hop', 'cg-shake'); void a.getBoundingClientRect();
    a.classList.add(cls);
    setTimeout(function () { a.classList.remove(cls); }, 700);
  }
  function miniSVG(key, size) {
    size = size || 34;
    return '<svg viewBox="-52 -142 104 146" width="' + Math.round(size * 104 / 146) + '" height="' + size + '" aria-hidden="true" focusable="false">' + charSVG(key, { still: true }) + '</svg>';
  }

  /* ---------- props ---------- */
  function barrelSVG() {
    return '<g><rect x="-8" y="-20" width="16" height="20" rx="3" fill="#2f363b"/>' +
      '<rect x="-8" y="-15.5" width="16" height="2.2" fill="#6d777d"/><rect x="-8" y="-6.5" width="16" height="2.2" fill="#6d777d"/>' +
      '<ellipse cx="0" cy="-20" rx="8" ry="2.3" fill="#4b545a"/><rect x="-5" y="-18" width="2.5" height="15" rx="1" fill="#fff" opacity=".12"/></g>';
  }
  function billSVG() {
    return '<g><rect x="-10" y="-5.5" width="20" height="11" rx="1.8" fill="#2f7a54"/>' +
      '<rect x="-7.5" y="-3.5" width="15" height="7" rx="1" fill="none" stroke="#a9d6bb" stroke-width="1"/>' +
      '<circle r="2.2" fill="#a9d6bb"/></g>';
  }
  function derrick(x, gy, s, col) {
    var t = 'translate(' + x + ' ' + gy + ') scale(' + s + ')';
    return '<g transform="' + t + '" stroke="' + col + '" stroke-width="2.2" fill="none" stroke-linejoin="round">' +
      '<path d="M-14 0 L0 -60 L14 0 M-10 -16 H10 M-6.5 -32 H6.5 M-3.5 -46 H3.5 M-10 -16 L6.5 -32 M10 -16 L-6.5 -32"/>' +
      '<path d="M-4 -60 H4" stroke-width="3"/></g>';
  }
  function backdrop(W, H, G, opt) {
    opt = opt || {};
    return [
      '<rect width="' + W + '" height="' + H + '" fill="#e6ece8"/>',
      '<circle cx="' + (W - 92) + '" cy="58" r="30" fill="#f2d58a"/><circle cx="' + (W - 92) + '" cy="58" r="42" fill="#f2d58a" opacity=".25"/>',
      '<path d="M0 ' + (G - 52) + ' Q' + W * 0.18 + ' ' + (G - 86) + ' ' + W * 0.38 + ' ' + (G - 58) + ' T' + W * 0.75 + ' ' + (G - 62) + ' T' + W + ' ' + (G - 70) + ' V' + H + ' H0 Z" fill="#dfe3d6"/>',
      opt.derricks === false ? '' : derrick(W * 0.07, G - 46, 0.9, '#c2cbc4') + derrick(W * 0.13, G - 50, 0.65, '#ccd3cd') + derrick(W * 0.9, G - 56, 0.75, '#c2cbc4') + derrick(W * 0.58, G - 58, 0.5, '#ccd3cd'),
      '<path d="M0 ' + (G - 20) + ' Q' + W * 0.3 + ' ' + (G - 34) + ' ' + W * 0.55 + ' ' + (G - 22) + ' T' + W + ' ' + (G - 24) + ' V' + H + ' H0 Z" fill="#e3d8bd"/>',
      '<rect x="0" y="' + G + '" width="' + W + '" height="' + (H - G) + '" fill="#d9cba6"/>',
      '<rect x="0" y="' + G + '" width="' + W + '" height="2" fill="#c8b88f"/>'
    ].join('');
  }
  function makeSVG(W, H, label) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    s.setAttribute('class', 'cg-stage');
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', label);
    return s;
  }

  /* ---------- mount ---------- */
  function mount(el, opts) {
    opts = opts || {};
    injectCSS();
    el.innerHTML = '';

    var ep = 0;               /* bumps on each scene change so old animations stop */
    var timers = [];
    function alive(e) { return e === ep; }
    function wait(ms) {
      return new Promise(function (res) {
        var t = setTimeout(res, reduced() ? Math.min(ms, 120) : ms); timers.push(t);
      });
    }
    function tween(dur, fn) {
      var my = ep;
      return new Promise(function (res) {
        if (reduced()) { fn(1); res(); return; }
        var t0 = null;
        function step(ts) {
          if (!alive(my)) { res(); return; }
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          fn(p);
          if (p < 1) requestAnimationFrame(step); else res();
        }
        requestAnimationFrame(step);
      });
    }
    function fly(node, x0, y0, x1, y1, dur, arc, s0, s1) {
      s0 = s0 == null ? 1 : s0; s1 = s1 == null ? 1 : s1;
      node.setAttribute('transform', 'translate(' + x0 + ' ' + y0 + ') scale(' + s0 + ')');
      return tween(dur, function (p) {
        var e = ease(p);
        var x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e - arc * 4 * e * (1 - e);
        node.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + (s0 + (s1 - s0) * e).toFixed(3) + ')');
      });
    }

    var state = {
      scene: 0, seen: 0, step3: 0,
      deal: null, oneShot: null,
      rep: null,
      tour: { N: 15, known: false },
      evo: { mix: { echo: 4, gusher: 5, grim: 3, patience: 3, sunny: 9 }, N: 10 }
    };

    var root = h('div', 'cg');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Hold the Line, a game about cartels');
    var head = h('div', 'cg-head');
    var brand = h('div', 'cg-brand', '<svg width="18" height="22" viewBox="-9 -21 18 22" aria-hidden="true">' + barrelSVG().replace('#2f363b', '#7a1f5c') + '</svg><span>Hold the Line</span><small>a cartel game</small>');
    var nav = h('ol', 'cg-nav');
    nav.setAttribute('aria-label', 'Scenes');
    head.appendChild(brand); head.appendChild(nav);
    var body = h('div', 'cg-body');
    var foot = h('div', 'cg-foot');
    var backBtn = h('button', 'cg-btn cg-btn-ghost', 'Back'); backBtn.type = 'button';
    var hint = h('div', 'cg-hint');
    var nextBtn = h('button', 'cg-btn cg-btn-main', 'Next'); nextBtn.type = 'button';
    foot.appendChild(backBtn); foot.appendChild(hint); foot.appendChild(nextBtn);
    root.appendChild(head); root.appendChild(body); root.appendChild(foot);
    el.appendChild(root);

    var SCENES = [
      { name: 'Title', render: sTitle },
      { name: 'The deal', render: sDeal },
      { name: 'One night only', render: sOneShot },
      { name: 'The temptation', render: sWhy },
      { name: 'Month after month', render: sRepeat },
      { name: 'The tournament', render: sTour },
      { name: 'The market decides', render: sEvo },
      { name: 'What it means', render: sWrap }
    ];
    var dots = SCENES.map(function (sc, i) {
      var li = h('li');
      var b = h('button', 'cg-dot'); b.type = 'button';
      b.setAttribute('aria-label', 'Scene ' + (i + 1) + ' of ' + SCENES.length + ': ' + sc.name);
      b.addEventListener('click', function () { if (i <= state.seen) go(i, true); });
      li.appendChild(b); nav.appendChild(li);
      return b;
    });
    var cur = null;  /* current scene controller: { next: fn returning true if it consumed the click } */

    function setNext(label, enabled, hintText) {
      nextBtn.innerHTML = label || 'Next';
      nextBtn.disabled = enabled === false;
      nextBtn.hidden = false;
      hint.textContent = hintText || '';
    }
    backBtn.addEventListener('click', function () { if (state.scene > 0) go(state.scene - 1, true); });
    nextBtn.addEventListener('click', function () {
      if (cur && cur.next && cur.next()) return;
      if (state.scene < SCENES.length - 1) go(state.scene + 1, true);
    });

    function go(i, focus) {
      ep++;
      timers.forEach(clearTimeout); timers = [];
      if (cur && cur.stop) cur.stop();
      state.scene = i; state.seen = Math.max(state.seen, i);
      dots.forEach(function (d, k) {
        d.classList.toggle('cg-on', k === i);
        d.classList.toggle('cg-seen', k <= state.seen);
        d.disabled = k > state.seen;
        if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
      });
      backBtn.style.visibility = i === 0 ? 'hidden' : 'visible';
      body.innerHTML = '';
      var sc = h('div', 'cg-scene');
      body.appendChild(sc);
      setNext('Next', true, '');
      cur = SCENES[i].render(sc) || {};
      if (focus) {
        var hd = sc.querySelector('.cg-h');
        if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
        var r = root.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.5) root.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function intro(sc, kick, title, lead) {
      sc.appendChild(h('p', 'cg-kick', kick));
      sc.appendChild(h('h2', 'cg-h', title));
      if (lead) sc.appendChild(h('p', 'cg-lead', lead));
    }

    /* idle life: random characters hop and smile now and then */
    function idle(chars, every) {
      var my = ep;
      (function loop() {
        if (!alive(my)) return;
        var t = setTimeout(function () {
          if (!alive(my)) return;
          var c = chars[Math.floor(Math.random() * chars.length)];
          if (c && c.isConnected) { mood(c, 'happy'); react(c, 'cg-hop'); setTimeout(function () { if (c.isConnected) mood(c, 'neutral'); }, 900); }
          loop();
        }, every || 1700);
        timers.push(t);
      })();
    }

    /* ---------- duel stage (you on the left, a rival on the right, the market in the middle) ---------- */
    var DW = 640, DH = 272, DG = 238, LX = 132, RX = 508, MX = 320;
    var LSLOT = [[294, DG], [276, DG], [285, DG - 20]], RSLOT = [[346, DG], [364, DG], [355, DG - 20]];
    var LSTACK = 238, RSTACK = 402;
    function duel(host, rightKey, label) {
      var svg = makeSVG(DW, DH, label || 'You and your rival stand on either side of the oil market.');
      svg.innerHTML = backdrop(DW, DH, DG) +
        '<rect x="' + (MX - 3) + '" y="140" width="6" height="' + (DG - 140) + '" fill="#8b7a55"/>' +
        '<g class="cg-board"><rect x="' + (MX - 62) + '" y="92" width="124" height="58" rx="10" fill="#fbfaf5" stroke="' + INK + '" stroke-width="2.5"/>' +
        '<text x="' + MX + '" y="112" text-anchor="middle" font-size="11.5" font-weight="800" letter-spacing="1.6" fill="#4a5257">OIL PRICE</text>' +
        '<text class="cg-price" x="' + MX + '" y="140" text-anchor="middle" font-size="25" font-weight="800" fill="#a9b1ad">?</text></g>' +
        '<g class="cg-items"></g><g class="cg-chars"></g><g class="cg-fx"></g>';
      host.appendChild(svg);
      var chars = svg.querySelector('.cg-chars');
      chars.appendChild(svgFrag(charSVG('you', { x: LX, y: DG })));
      chars.appendChild(svgFrag(charSVG(rightKey, { x: RX, y: DG, flip: true })));
      var D = {
        svg: svg, items: svg.querySelector('.cg-items'), fx: svg.querySelector('.cg-fx'),
        price: svg.querySelector('.cg-price'), board: svg.querySelector('.cg-board'),
        L: chars.children[0], R: chars.children[1], rightKey: rightKey,
        setRight: function (key) {
          var n = svgFrag(charSVG(key, { x: RX, y: DG, flip: true }));
          chars.replaceChild(n, D.R); D.R = n; D.rightKey = key;
          if (!reduced()) { var a = n.querySelector('.cg-act'); a.classList.add('cg-popin'); }
          return n;
        }
      };
      return D;
    }
    function clearDuel(D) {
      D.items.innerHTML = ''; D.fx.innerHTML = '';
      D.price.textContent = '?'; D.price.setAttribute('fill', '#a9b1ad');
      mood(D.L, 'neutral'); mood(D.R, 'neutral');
    }
    function sign(D, side, mv) {
      var x = side === 'L' ? LX : RX;
      var col = mv === 'K' ? '#256647' : '#b3412c';
      var txt = mv === 'K' ? 'QUOTA' : 'PUMP!';
      var g = svgFrag('<g transform="translate(' + x + ' ' + (DG - 150) + ')"><g class="cg-sign">' +
        '<rect x="-2" y="-6" width="4" height="22" fill="#8b7a55"/>' +
        '<rect x="-50" y="-44" width="100" height="40" rx="9" fill="' + col + '"/>' +
        '<text x="0" y="-17" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" letter-spacing=".5">' + txt + '</text></g></g>');
      D.fx.appendChild(g);
      return g;
    }
    /* Play one month in the duel stage: signs, barrels to market, price, money, faces. */
    async function playMonth(D, a, b, opt) {
      var my = ep; opt = opt || {};
      clearDuel(D);
      sign(D, 'L', a); await wait(140); sign(D, 'R', b);
      if (a === 'C') mood(D.L, 'smirk');
      if (b === 'C') mood(D.R, 'smirk');
      await wait(420); if (!alive(my)) return;
      var nL = a === 'K' ? 2 : 3, nR = b === 'K' ? 2 : 3, jobs = [];
      function sendBarrels(n, fromX, slots, delay0) {
        for (var i = 0; i < n; i++) (function (i) {
          var bar = svgFrag(barrelSVG()); D.items.appendChild(bar);
          bar.setAttribute('transform', 'translate(' + fromX + ' ' + (DG - 52) + ') scale(0)');
          jobs.push(wait(delay0 + i * 150).then(function () {
            return fly(bar, fromX, DG - 52, slots[i][0], slots[i][1], 520, 70, 0.4, 1);
          }));
        })(i);
      }
      sendBarrels(nL, LX + 50, LSLOT, 0);
      sendBarrels(nR, RX - 50, RSLOT, 60);
      await Promise.all(jobs); if (!alive(my)) return;
      var tot = nL + nR;
      D.price.textContent = tot === 4 ? '$ $ $' : tot === 5 ? '$ $' : '$';
      D.price.setAttribute('fill', tot === 4 ? '#256647' : tot === 5 ? '#c98a1b' : '#b3412c');
      if (!reduced()) { D.board.classList.remove('cg-swing'); void D.board.getBoundingClientRect(); D.board.classList.add('cg-swing'); }
      await wait(380); if (!alive(my)) return;
      var p = PAY[a + b];
      var bills = [];
      function sendBills(amt, sx, delay0) {
        var n = amt / 100;
        for (var i = 0; i < n; i++) (function (i) {
          var bl = svgFrag(billSVG()); D.items.appendChild(bl);
          bl.setAttribute('transform', 'translate(' + MX + ' 150) scale(0)');
          bills.push(wait(delay0 + i * 55).then(function () {
            return fly(bl, MX, 150, sx + rnd(-1.5, 1.5), DG - 6 - i * 3.6, 480, 40, 0.5, 1);
          }));
        })(i);
      }
      sendBills(p[0], LSTACK, 0); sendBills(p[1], RSTACK, 30);
      await Promise.all(bills); if (!alive(my)) return;
      function tag(x, amt) {
        var col = amt >= 900 ? '#256647' : amt >= 600 ? '#8a6312' : '#b3412c';
        D.fx.appendChild(svgFrag('<g transform="translate(' + x + ' ' + (DG - 22 - (amt / 100) * 3.6) + ')"><g class="cg-sign"><text x="0" y="0" text-anchor="middle" font-size="21" font-weight="800" fill="' + col + '" stroke="#fbfaf5" stroke-width="5" paint-order="stroke">+' + money(amt) + '</text></g></g>'));
      }
      tag(LSTACK, p[0]); tag(RSTACK, p[1]);
      var faces = { KK: ['happy', 'happy'], CK: ['grin', 'sad'], KC: ['sad', 'grin'], CC: ['sad', 'sad'] }[a + b];
      mood(D.L, faces[0]); mood(D.R, faces[1]);
      react(D.L, faces[0] === 'sad' ? 'cg-shake' : 'cg-hop');
      react(D.R, faces[1] === 'sad' ? 'cg-shake' : 'cg-hop');
      if (opt.collect) {
        await wait(900); if (!alive(my)) return p;
        var kids = Array.prototype.slice.call(D.items.querySelectorAll(':scope > g'));
        var col = [];
        kids.forEach(function (k, i) {
          var tr = k.getAttribute('transform') || '';
          var mm = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(tr);
          if (!mm) return;
          var x0 = +mm[1], y0 = +mm[2];
          var isBill = k.querySelector('circle');
          var tx = isBill ? (x0 < MX ? LX : RX) : MX, ty = isBill ? DG - 50 : DG + 30;
          col.push(fly(k, x0, y0, tx, ty, 380, isBill ? 20 : 0, 1, 0.2));
        });
        await Promise.all(col);
        D.items.innerHTML = '';
      }
      return p;
    }
    function plates(host, leftKey, rightKey, rightName, rightSub) {
      var row = h('div', 'cg-plates');
      var l = h('div', 'cg-plate', miniSVG(leftKey, 34) + '<div><b>You</b><span>Plum Petroleum</span></div><span class="cg-amt"></span>');
      var r = h('div', 'cg-plate cg-r', miniSVG(rightKey, 34) + '<div><b></b><span></span></div><span class="cg-amt"></span>');
      r.querySelector('b').textContent = rightName; r.querySelector('div span').textContent = rightSub || '';
      row.appendChild(l); row.appendChild(r); host.appendChild(row);
      return {
        row: row,
        set: function (a, b) { l.querySelector('.cg-amt').textContent = a == null ? '' : money(a); r.querySelector('.cg-amt').textContent = b == null ? '' : money(b); },
        rename: function (key, name, sub) {
          r.querySelector('svg').outerHTML = miniSVG(key, 34);
          r.querySelector('b').textContent = name; r.querySelector('div span').textContent = sub || '';
        }
      };
    }
    function pickButtons(host, onPick) {
      var row = h('div', 'cg-choices');
      var k = h('button', 'cg-pick cg-pick-k', '<svg width="34" height="30" viewBox="-20 -24 40 26" aria-hidden="true"><g transform="translate(-9 0)">' + barrelSVG() + '</g><g transform="translate(9 0)">' + barrelSVG() + '</g></svg><div><b>Keep the quota</b><span>Pump your agreed share</span></div>');
      var c = h('button', 'cg-pick cg-pick-c', '<svg width="44" height="30" viewBox="-28 -24 56 26" aria-hidden="true"><g transform="translate(-17 0)">' + barrelSVG() + '</g><g transform="translate(0 0)">' + barrelSVG() + '</g><g transform="translate(17 0)">' + barrelSVG().replace('#2f363b', '#b3412c') + '</g></svg><div><b>Pump extra</b><span>Sneak more oil to market</span></div>');
      k.type = c.type = 'button';
      k.addEventListener('click', function () { onPick('K'); });
      c.addEventListener('click', function () { onPick('C'); });
      row.appendChild(k); row.appendChild(c); host.appendChild(row);
      return {
        row: row,
        lock: function (on, mv) {
          k.disabled = c.disabled = on;
          k.classList.toggle('cg-sel', mv === 'K'); c.classList.toggle('cg-sel', mv === 'C');
        }
      };
    }

    /* ================= Scene 0: title ================= */
    function sTitle(sc) {
      sc.classList.add('cg-title');
      var W = 640, H = 250, G = 222;
      var svg = makeSVG(W, H, 'Six oil producers, each drawn as a little oil tank with a face and a hat, bob in the desert sun.');
      svg.innerHTML = backdrop(W, H, G, { derricks: false });
      var keys = ['gusher', 'echo', 'you', 'grim', 'patience', 'sunny'];
      var xs = [78, 175, 280, 375, 470, 565];
      var chars = keys.map(function (k, i) {
        var n = svgFrag(charSVG(k, { x: xs[i] + (i === 2 ? 0 : 0), y: G + (i % 2 ? 4 : 0), s: i === 2 ? 0.98 : 0.84, flip: i > 2 }));
        svg.appendChild(n); return n;
      });
      sc.appendChild(svg);
      sc.appendChild(h('p', 'cg-kick', 'EC224 · Weeks 9 and 10'));
      sc.appendChild(h('h2', 'cg-h', 'Hold the <span>Line</span>'));
      sc.appendChild(h('p', 'cg-lead', 'Six oil producers. One promise to keep the price high. Find out why the promise breaks, and what makes it hold.'));
      sc.appendChild(h('p', 'cg-meta', 'About 6 minutes · Play, then watch'));
      setNext('Start', true, '');
      idle(chars, 1300);
      return {};
    }

    /* ================= Scene 1: the deal ================= */
    function sDeal(sc) {
      intro(sc, '1 · The deal', 'You and a rival pump oil from the same desert.',
        'Last night you shook hands on a quota: each of you pumps only a little, so oil stays scarce and the price stays high. But nobody can watch the other\'s wells. Tap each case.');
      var D = duel(sc, 'stranger', 'You, in a plum tank with a hard hat, and your rival, in grey with a fedora and sunglasses. A price board stands between you.');
      var pl = plates(sc, 'you', 'stranger', 'Your rival', 'Gray Crude Co.');
      var tabs = h('div', 'cg-tabs');
      tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Cases');
      var say = h('p', 'cg-say'); say.setAttribute('role', 'status');
      var CASES = [
        ['KK', 'Both keep the quota', 'Both keep the quota. Little oil reaches the market, the price stays high, and you each earn <b class="cg-k">$900</b>.'],
        ['CK', 'You pump extra', 'You sneak out extra barrels. The price dips, but you steal your rival\'s customers: <b class="cg-k">$1,200</b> for you, <b class="cg-c">$300</b> for your rival, who kept the deal.'],
        ['CC', 'Both pump extra', 'You both pump extra. Oil floods the market, the price falls, and you each earn just <b class="cg-c">$600</b>.']
      ];
      var seen = {};
      var running = false;
      var btns = CASES.map(function (cs) {
        var b = h('button', 'cg-tab', '<i>' + cs[0].split('').map(function (m) { return '<u style="background:' + (m === 'K' ? '#256647' : '#b3412c') + '"></u>'; }).join('') + '</i>' + cs[1]);
        b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { show(cs); });
        tabs.appendChild(b); return b;
      });
      sc.appendChild(tabs); sc.appendChild(say);
      async function show(cs) {
        if (running) return;
        running = true;
        btns.forEach(function (b, i) { b.setAttribute('aria-pressed', CASES[i] === cs ? 'true' : 'false'); });
        say.innerHTML = '&nbsp;';
        pl.set(null, null);
        var my = ep;
        var p = await playMonth(D, cs[0][0], cs[0][1]);
        running = false;
        if (!alive(my)) return;
        pl.set(p[0], p[1]);
        say.innerHTML = cs[2];
        seen[cs[0]] = 1;
        var left = CASES.filter(function (c) { return !seen[c[0]]; }).length;
        hint.textContent = left ? 'Try the other case' + (left > 1 ? 's' : '') + ' too.' : '';
      }
      var t = setTimeout(function () { show(CASES[0]); }, reduced() ? 50 : 650); timers.push(t);
      return {};
    }

    /* ================= Scene 2: one night only ================= */
    function sOneShot(sc) {
      intro(sc, '2 · One night only', 'Tonight you meet a stranger you will never see again.',
        'One sale, no next month, no reputation to protect. The stranger chooses at the same moment you do. What do you do?');
      var D = duel(sc, 'stranger', 'You face the stranger across the market.');
      var pl = plates(sc, 'you', 'stranger', 'The stranger', 'Never seen again');
      var say = h('p', 'cg-say'); say.setAttribute('role', 'status');
      var pick = pickButtons(sc, async function (mv) {
        pick.lock(true, mv);
        var my = ep;
        var p = await playMonth(D, mv, 'C');
        if (!alive(my)) return;
        state.oneShot = mv;
        pl.set(p[0], p[1]);
        say.innerHTML = mv === 'K'
          ? 'Ouch. The stranger <b class="cg-c">pumped extra</b>. You kept your word and earned <b class="cg-c">$300</b>; the stranger walked off with <b class="cg-k">$1,200</b>.'
          : 'The stranger <b class="cg-c">pumped extra</b> too. The price fell and you each earned <b class="cg-c">$600</b>, less than the $900 the deal promised.';
        setNext('Why did that happen?', true, '');
      });
      sc.appendChild(say);
      if (state.oneShot) {
        pick.lock(true, state.oneShot);
        say.textContent = 'You already played this one. Whatever you chose, the stranger pumped extra.';
        setNext('Why did that happen?', true, '');
      } else setNext('Next', false, 'Make your choice to continue.');
      return {};
    }

    /* ================= Scene 3: the temptation ================= */
    function sWhy(sc) {
      intro(sc, '3 · The temptation', 'Was the stranger just greedy?',
        'Put yourself in the stranger\'s boots. You cannot control what the other side does, so think through both cases.');
      var TW = 640, TH = 184, TG = 168;
      var tsvg = makeSVG(TW, TH, 'The stranger thinks it over.');
      tsvg.innerHTML = backdrop(TW, TH, TG, { derricks: false }) +
        '<circle cx="208" cy="62" r="6" fill="#fff" stroke="' + INK + '" stroke-width="2"/><circle cx="226" cy="46" r="9" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
        '<rect x="246" y="12" width="370" height="128" rx="44" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/><g class="cg-think"></g>';
      var thinker = svgFrag(charSVG('stranger', { x: 130, y: TG, s: 0.95 }));
      tsvg.appendChild(thinker);
      sc.appendChild(tsvg);
      var think = tsvg.querySelector('.cg-think');
      function bubble(st) {
        var m = '';
        function signAt(x, mv, amt, win) {
          var col = mv === 'K' ? '#256647' : '#b3412c';
          return '<g transform="translate(' + x + ' 0)"' + (win ? '' : ' opacity=".45"') + '><rect x="-50" y="56" width="100" height="34" rx="8" fill="' + col + '"/>' +
            '<text x="0" y="79" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">' + (mv === 'K' ? 'QUOTA' : 'PUMP!') + '</text>' +
            '<text x="0" y="118" text-anchor="middle" font-size="22" font-weight="800" fill="' + (win ? '#256647' : '#4a5257') + '">' + money(amt) + '</text></g>';
        }
        if (st === 1 || st === 2) {
          var th = st === 1 ? 'K' : 'C';
          m = '<text x="431" y="42" text-anchor="middle" font-size="20" font-weight="700" fill="#4a5257">If my rival ' + (th === 'K' ? 'keeps the quota' : 'pumps extra') + ', I get</text>' +
            signAt(360, 'K', PAY['K' + th][0], false) + '<text x="431" y="112" text-anchor="middle" font-size="26" font-weight="800" fill="' + INK + '">&lt;</text>' + signAt(502, 'C', PAY['C' + th][0], true);
        } else {
          m = '<text x="431" y="46" text-anchor="middle" font-size="21" font-weight="700" fill="#4a5257">Either way, pumping pays more.</text>' +
            '<rect x="366" y="60" width="130" height="46" rx="10" fill="#b3412c"/><text x="431" y="91" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">PUMP!</text>';
        }
        think.innerHTML = '<g class="cg-sign">' + m + '</g>';
        mood(thinker, st === 3 ? 'smirk' : 'neutral');
        if (st === 3) react(thinker, 'cg-hop');
      }
      var cases = h('div', 'cg-cases');
      function card(theirs, title) {
        var c = h('div', 'cg-case cg-wait');
        c.innerHTML = '<div class="cg-case-h">' + miniSVG('stranger', 40) + '<div>If your rival <em class="' + (theirs === 'C' ? 'cg-c' : '') + '">' + title + '</em></div></div>';
        var rows = ['K', 'C'].map(function (mine) {
          var amt = PAY[mine + theirs][0];
          var r = h('div', 'cg-bar', '<span class="' + (mine === 'K' ? 'cg-k' : 'cg-c') + '">You ' + (mine === 'K' ? 'keep the quota' : 'pump extra') + '</span><div class="cg-track"><div class="cg-fill"></div><span class="cg-val"></span></div>');
          c.appendChild(r);
          return { r: r, amt: amt, mine: mine };
        });
        c._fill = function () {
          c.classList.remove('cg-wait');
          rows.forEach(function (o) {
            var w = 'calc((100% - 136px) * ' + (o.amt / 1200).toFixed(3) + ')';
            var f = o.r.querySelector('.cg-fill'), v = o.r.querySelector('.cg-val');
            f.classList.toggle('cg-lose', o.mine === 'K');
            v.innerHTML = money(o.amt) + (o.mine === 'C' ? '<span class="cg-best">Better</span>' : '');
            requestAnimationFrame(function () { f.style.width = w; v.style.left = w; });
          });
        };
        cases.appendChild(c); return c;
      }
      var A = card('K', 'keeps the quota'), B = card('C', 'pumps extra');
      sc.appendChild(cases);
      var verdictHost = h('div');
      sc.appendChild(verdictHost);
      var step = 0;
      function render() {
        bubble(Math.min(step, 3));
        if (step >= 1) A._fill();
        if (step >= 2) B._fill();
        if (step >= 3 && !verdictHost.firstChild) {
          var v = h('div', 'cg-verdict');
          v.innerHTML = '<div><p style="font-size:18px;margin-bottom:10px"><b>Pumping extra pays more whatever your rival does.</b> That makes it a <b style="color:#7a1f5c">dominant strategy</b>.</p>' +
            '<p>Your rival reasons the same way, so you both pump and end up with <b style="color:#b3412c">$600</b> each, though <b style="color:#256647">$900</b> each was on the table. That is the prisoner\'s dilemma at the heart of every cartel.</p></div>' +
            '<div><table class="cg-mx"><caption class="cg-sr">Payoff matrix, your payoff first</caption><thead><tr><th class="cg-rowh"></th><th>Rival keeps</th><th>Rival pumps</th></tr></thead><tbody>' +
            '<tr><th class="cg-rowh" scope="row">You keep</th><td class="cg-could">$900, $900<small>where you could be</small></td><td>$300, $1,200</td></tr>' +
            '<tr><th class="cg-rowh" scope="row">You pump</th><td>$1,200, $300</td><td class="cg-here">$600, $600<small>where you end up</small></td></tr></tbody></table>' +
            '<p class="cg-cap">The same numbers as the Week 9 OPEC payoff matrix. Your payoff is listed first.</p></div>';
          verdictHost.appendChild(v);
        }
        var labels = ['Show the first case', 'And if they pump extra?', 'Put it together', 'Next'];
        setNext(labels[Math.min(step, 3)], true, '');
      }
      step = state.step3 || 0;
      if (step === 0) { step = 1; }
      render();
      return {
        next: function () {
          if (step >= 3) return false;
          step++; state.step3 = step; render(); return true;
        }
      };
    }

    /* ================= Scene 4: month after month ================= */
    function sRepeat(sc) {
      intro(sc, '4 · Month after month', 'Real cartels meet again next month.',
        'Play five months against each of four rival producers. Each one has a personality. Watch what they do and try to guess it.');
      if (!state.rep) state.rep = { idx: 0, you: [], them: [], scores: [], done: false };
      var R = state.rep;
      var meta = h('div', 'cg-bar2');
      var pillRival = h('span', 'cg-pill'), pillMonth = h('span', 'cg-pill');
      meta.appendChild(pillRival); meta.appendChild(pillMonth);
      sc.appendChild(meta);
      var D = duel(sc, 'mystery', 'You face a mystery rival, a grey tank with a question mark over its head.');
      var pl = plates(sc, 'you', 'mystery', 'Mystery rival', 'Personality unknown');
      var hist = h('div', 'cg-hist');
      sc.appendChild(hist);
      var ctl = h('div');
      sc.appendChild(ctl);
      var say = h('p', 'cg-say'); say.setAttribute('role', 'status');
      sc.appendChild(say);
      var tot = [0, 0];

      function drawHist() {
        var t = R.you.length;
        var html = '<b>You</b>';
        for (var i = 0; i < MONTHS; i++) html += cell(R.you[i], i === t);
        html += '<b>' + (R.done || t === MONTHS ? LOOK[RIVALS[R.idx]].name : 'Rival') + '</b>';
        for (var j = 0; j < MONTHS; j++) html += cell(R.them[j], j === t);
        hist.innerHTML = html;
        function cell(m, now) {
          return '<span class="cg-hc' + (m ? (m === 'K' ? ' cg-k' : ' cg-c') : '') + (now && !m ? ' cg-now' : '') + '">' + (m ? (m === 'K' ? 'QUOTA' : 'PUMP') : '') + '</span>';
        }
      }
      function setPills() {
        pillRival.textContent = 'Rival ' + Math.min(R.idx + 1, RIVALS.length) + ' of ' + RIVALS.length;
        pillMonth.textContent = 'Month ' + Math.min(R.you.length + 1, MONTHS) + ' of ' + MONTHS;
      }
      function startRival() {
        R.you = []; R.them = []; tot = [0, 0];
        clearDuel(D);
        if (D.rightKey !== 'mystery') D.setRight('mystery');
        pl.rename('mystery', 'Mystery rival', 'Personality unknown');
        pl.set(0, 0);
        setPills(); drawHist();
        ctl.innerHTML = '';
        var pick = pickButtons(ctl, async function (mv) {
          pick.lock(true, mv);
          var key = RIVALS[R.idx];
          var t = R.you.length;
          var their = decide(key, R.them, R.you, t, MONTHS, false);
          var my = ep;
          var p = await playMonth(D, mv, their, { collect: true });
          if (!alive(my)) return;
          R.you.push(mv); R.them.push(their);
          tot[0] += p[0]; tot[1] += p[1];
          pl.set(tot[0], tot[1]);
          drawHist(); setPills();
          say.innerHTML = 'Month ' + (t + 1) + ': you ' + (mv === 'K' ? '<b class="cg-k">kept the quota</b>' : '<b class="cg-c">pumped extra</b>') +
            ', your rival ' + (their === 'K' ? '<b class="cg-k">kept the quota</b>' : '<b class="cg-c">pumped extra</b>') + '. ' +
            '+' + money(p[0]) + ' for you, +' + money(p[1]) + ' for them.';
          /* a hint of personality: brows go angry if the rival plans to pump next month */
          var nextMove = decide(key, R.them, R.you, R.you.length, MONTHS, false);
          mood(D.R, nextMove === 'C' ? 'angry' : 'neutral');
          mood(D.L, 'neutral');
          if (R.you.length === MONTHS) { reveal(); return; }
          pick.lock(false);
        });
        say.innerHTML = R.idx === 0 ? 'Month 1. Your rival is waiting. Keep the quota or pump extra?' : 'A new rival arrives. Month 1.';
      }
      async function reveal() {
        var key = RIVALS[R.idx];
        R.scores[R.idx] = tot.slice();
        var my = ep;
        await wait(500); if (!alive(my)) return;
        clearDuel(D);
        var n = D.setRight(key);
        mood(n, 'happy');
        pl.rename(key, LOOK[key].name, INFO[key].tag);
        drawHist();
        ctl.innerHTML = '';
        var last = R.idx === RIVALS.length - 1;
        var box = h('div', 'cg-reveal', miniSVG(key, 76) + '<div><h3></h3><p></p><p class="cg-soft" style="font-size:14px;margin:0 0 8px"></p></div>');
        box.querySelector('h3').innerHTML = 'It was ' + LOOK[key].name + '<small>' + INFO[key].tag + '</small>';
        box.querySelector('p').textContent = INFO[key].blurb;
        box.querySelector('.cg-soft').textContent = 'This match: you ' + money(tot[0]) + ', ' + LOOK[key].name + ' ' + money(tot[1]) + '.';
        var b = h('button', 'cg-btn cg-btn-main', last ? 'See your results' : 'Meet the next rival'); b.type = 'button';
        b.addEventListener('click', function () {
          if (last) { R.done = true; summary(); } else { R.idx++; startRival(); }
        });
        box.querySelector('div').appendChild(b);
        ctl.appendChild(box);
        say.innerHTML = '';
        b.focus({ preventScroll: true });
      }
      function summary() {
        ctl.innerHTML = '';
        hist.innerHTML = '';
        pillMonth.textContent = 'All done';
        pillRival.textContent = 'Four rivals';
        clearDuel(D);
        D.svg.style.display = 'none'; pl.row.style.display = 'none';
        var LW = 640, LH = 200, LG = 182;
        var ls = makeSVG(LW, LH, 'You stand with the four rivals, now revealed: Echo, Gusher, Grim and Patience.');
        ls.innerHTML = backdrop(LW, LH, LG, { derricks: false });
        ['echo', 'gusher', 'you', 'grim', 'patience'].forEach(function (k, i) {
          var n = svgFrag(charSVG(k, { x: 80 + i * 120, y: LG, s: k === 'you' ? 0.9 : 0.8, flip: i > 2 }));
          ls.appendChild(n); mood(n, k === 'gusher' ? 'smirk' : 'happy');
        });
        D.svg.parentNode.insertBefore(ls, D.svg);
        var you = 0, them = 0;
        var rows = RIVALS.map(function (k, i) {
          var s = R.scores[i] || [0, 0]; you += s[0]; them += s[1];
          return '<tr><td>' + miniSVG(k, 26) + LOOK[k].name + '</td><td>' + money(s[0]) + '</td><td>' + money(s[1]) + '</td></tr>';
        }).join('');
        var t = h('table', 'cg-sum', '<thead><tr><th>Rival</th><th>You earned</th><th>They earned</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>Total</td><td>' + money(you) + '</td><td>' + money(them) + '</td></tr></tfoot>');
        ctl.appendChild(t);
        say.innerHTML = 'Keeping the quota every month with a cooperative rival earns ' + money(4500) + ' in a match. Against Echo and Grim, cheating got punished. Against Gusher, nothing you did could save the deal.';
        setNext('Next', true, '');
      }
      if (R.done) { summary(); } else startRival();
      if (!R.done) setNext('Skip ahead', true, '');
      return {};
    }

    /* ================= Scene 5: tournament ================= */
    function sTour(sc) {
      intro(sc, '5 · The tournament', 'Now let the rivals play each other.',
        'Every producer meets every other one for a run of months. Who ends up with the most money? Change the rules and run it again.');
      var W = 640, H = 196, G = 178;
      var svg = makeSVG(W, H, 'The five rival producers stand in a row: Echo, Gusher, Grim, Patience and Sunny.');
      svg.innerHTML = backdrop(W, H, G, { derricks: false });
      var xs = [80, 200, 320, 440, 560];
      var chars = {};
      STRATS.forEach(function (k, i) {
        var n = svgFrag(charSVG(k, { x: xs[i], y: G, s: 0.82, flip: i > 2 }));
        svg.appendChild(n); chars[k] = n;
      });
      sc.appendChild(svg);
      var now = h('p', 'cg-now'); now.setAttribute('aria-live', 'polite');
      sc.appendChild(now);
      var two = h('div', 'cg-two');
      var left = h('div', 'cg-box');
      left.innerHTML = '<h4>Rules</h4>' +
        '<div class="cg-ctl"><label for="cg-tn">Months per match <output>' + state.tour.N + '</output></label><input id="cg-tn" type="range" min="1" max="20" step="1" value="' + state.tour.N + '"></div>' +
        '<label class="cg-check"><input type="checkbox"' + (state.tour.known ? ' checked' : '') + '> Everyone knows which month is the last one</label>' +
        '<div class="cg-row-btns" style="margin-top:12px"></div><p class="cg-note" role="status"></p>';
      var rng = left.querySelector('input[type=range]'), out = left.querySelector('output'), chk = left.querySelector('input[type=checkbox]');
      var note = left.querySelector('.cg-note');
      var run = h('button', 'cg-btn cg-btn-main', 'Run the tournament'); run.type = 'button';
      left.querySelector('.cg-row-btns').appendChild(run);
      var right = h('div', 'cg-box');
      right.innerHTML = '<h4>Total profit</h4>';
      var lb = h('div', 'cg-board-l'); lb.style.height = (STRATS.length * 46) + 'px';
      right.appendChild(lb);
      two.appendChild(left); two.appendChild(right); sc.appendChild(two);
      var rows = {};
      STRATS.forEach(function (k, i) {
        var r = h('div', 'cg-lb', '<span class="cg-rank">' + (i + 1) + '</span>' + miniSVG(k, 40) + '<div><div class="cg-nm">' + LOOK[k].name + '<span>$0</span></div><div class="cg-tr"><i style="background:' + LOOK[k].body + '"></i></div></div>');
        r.style.top = (i * 46) + 'px';
        lb.appendChild(r); rows[k] = r;
      });
      rng.addEventListener('input', function () { state.tour.N = +rng.value; out.textContent = rng.value; });
      chk.addEventListener('change', function () { state.tour.known = chk.checked; });
      var busy = false;
      run.addEventListener('click', go2);
      async function go2() {
        if (busy) return;
        busy = true; run.disabled = true;
        var my = ep, N = state.tour.N, known = state.tour.known;
        var totals = {}; STRATS.forEach(function (k) { totals[k] = 0; });
        var maxPossible = N * 900 * 4 * 1.15;
        STRATS.forEach(function (k, i) {
          rows[k].style.top = (i * 46) + 'px'; rows[k].classList.remove('cg-win');
          rows[k].querySelector('.cg-rank').textContent = i + 1;
          rows[k].querySelector('i').style.width = '0';
          rows[k].querySelector('.cg-nm span').textContent = '$0';
          mood(chars[k], 'neutral');
        });
        note.textContent = '';
        var pairs = [];
        for (var i = 0; i < STRATS.length; i++) for (var j = i + 1; j < STRATS.length; j++) pairs.push([STRATS[i], STRATS[j]]);
        for (var q = 0; q < pairs.length; q++) {
          var a = pairs[q][0], b = pairs[q][1];
          var r = match(a, b, N, known);
          chars[a].classList.add('cg-lit'); chars[b].classList.add('cg-lit');
          mood(chars[a], r[0] > r[1] ? 'grin' : r[0] < r[1] ? 'sad' : 'happy');
          mood(chars[b], r[1] > r[0] ? 'grin' : r[1] < r[0] ? 'sad' : 'happy');
          react(chars[a], r[0] < r[1] ? 'cg-shake' : 'cg-hop'); react(chars[b], r[1] < r[0] ? 'cg-shake' : 'cg-hop');
          now.textContent = LOOK[a].name + ' vs ' + LOOK[b].name + ':  ' + money(r[0]) + ' to ' + money(r[1]);
          totals[a] += r[0]; totals[b] += r[1];
          [a, b].forEach(function (k) {
            rows[k].querySelector('.cg-nm span').textContent = money(totals[k]);
            rows[k].querySelector('i').style.width = Math.min(100, totals[k] / maxPossible * 100) + '%';
          });
          await wait(620); if (!alive(my)) return;
          chars[a].classList.remove('cg-lit'); chars[b].classList.remove('cg-lit');
          mood(chars[a], 'neutral'); mood(chars[b], 'neutral');
        }
        var order = STRATS.slice().sort(function (x, y) { return totals[y] - totals[x]; });
        var top = totals[order[0]];
        order.forEach(function (k, i) {
          var rank = 1 + order.filter(function (o) { return totals[o] > totals[k]; }).length;
          rows[k].style.top = (i * 46) + 'px';
          rows[k].querySelector('.cg-rank').textContent = rank;
          rows[k].classList.toggle('cg-win', totals[k] === top);
          mood(chars[k], totals[k] === top ? 'grin' : i >= 3 ? 'sad' : 'neutral');
          if (totals[k] === top) react(chars[k], 'cg-hop');
        });
        var winners = order.filter(function (k) { return totals[k] === top; }).map(function (k) { return LOOK[k].name; });
        var wtxt = winners.length > 1 ? winners.slice(0, -1).join(', ') + ' and ' + winners[winners.length - 1] + ' tie for first' : winners[0] + ' wins';
        now.textContent = wtxt + '.';
        var msg;
        if (order[0] === 'gusher' && winners.length === 1) {
          msg = 'With only ' + N + ' month' + (N > 1 ? 's' : '') + ' per match there is not enough future to protect. Grabbing customers pays, and Gusher wins. Try more months.';
        } else {
          msg = 'With ' + N + ' months per match, punishers come out ahead. Echo and Grim lose a little to Gusher once, then earn $900 a month with every cooperative rival. Gusher feasts on Sunny, but against anyone who punishes it is stuck at $600 a month.';
        }
        if (known) msg += ' Knowing the end, Echo, Grim and Patience pump extra in the final month, since no punishment can follow. Apply that logic to the month before, and the one before that, and the deal unravels from the end.';
        else if (N >= 4) msg += ' Now tick the box so everyone knows which month is last.';
        note.textContent = msg;
        busy = false; run.disabled = false; run.textContent = 'Run it again';
      }
      setNext('Next', true, '');
      return {};
    }

    /* ================= Scene 6: the market decides ================= */
    function sEvo(sc) {
      intro(sc, '6 · The market decides', 'Unprofitable producers leave. Profitable ones get copied.',
        'Each year every producer plays every other. The three least profitable go bust and exit the market, and three newcomers enter, copying the three most profitable firms.');
      var E = state.evo;
      var W = 640, H = 262;
      var svg = makeSVG(W, H, 'A field of small oil tank producers, colored by strategy.');
      svg.innerHTML = backdrop(W, H, 64, { derricks: false }) + '<g class="cg-field"></g>';
      var field = svg.querySelector('.cg-field');
      var grid = h('div', 'cg-evo'), colL = h('div'), colR = h('div');
      grid.appendChild(colL); grid.appendChild(colR); sc.appendChild(grid);
      colL.appendChild(svg);
      var legend = h('div', 'cg-legend');
      colL.appendChild(legend);
      var chart = document.createElementNS(SVGNS, 'svg');
      chart.setAttribute('viewBox', '0 0 640 100'); chart.setAttribute('class', 'cg-chart');
      chart.setAttribute('role', 'img'); chart.setAttribute('aria-label', 'Share of producers by strategy over the years');
      colL.appendChild(chart);
      var btnsHost = h('div'); colL.appendChild(btnsHost);
      var banner = h('p', 'cg-banner'); banner.setAttribute('role', 'status');
      colL.appendChild(banner);

      var left = h('div', 'cg-box'); left.innerHTML = '<h4>Producers at the start</h4>';
      var presets = h('div', 'cg-presets');
      var PRE = [
        ['A trusting market', { echo: 3, gusher: 4, grim: 2, patience: 2, sunny: 13 }],
        ['An even mix', { echo: 5, gusher: 5, grim: 5, patience: 4, sunny: 5 }],
        ['Cheaters move in', { echo: 3, gusher: 12, grim: 2, patience: 3, sunny: 4 }]
      ];
      left.appendChild(presets);
      var mixInputs = {};
      STRATS.forEach(function (k) {
        var row = h('div', 'cg-mix');
        var id = 'cg-mix-' + k + '-' + Math.random().toString(36).slice(2, 6);
        row.innerHTML = miniSVG(k, 36) + '<div><label for="' + id + '">' + LOOK[k].name + ' <output>' + E.mix[k] + '</output></label><input id="' + id + '" type="range" min="0" max="15" step="1" value="' + E.mix[k] + '"></div>';
        var inp = row.querySelector('input');
        inp.addEventListener('input', function () { E.mix[k] = +inp.value; row.querySelector('output').textContent = inp.value; reset(); });
        mixInputs[k] = inp;
        left.appendChild(row);
      });
      PRE.forEach(function (p) {
        var b = h('button', null, p[0]); b.type = 'button';
        b.addEventListener('click', function () {
          STRATS.forEach(function (k) { E.mix[k] = p[1][k]; mixInputs[k].value = p[1][k]; mixInputs[k].parentNode.querySelector('output').textContent = p[1][k]; });
          reset();
        });
        presets.appendChild(b);
      });
      var right = h('div', 'cg-box');
      right.innerHTML = '<h4>Market rules</h4><div class="cg-ctl"><label for="cg-en">Months each pair deals <output>' + E.N + '</output></label><input id="cg-en" type="range" min="1" max="20" step="1" value="' + E.N + '"></div>' +
        '<p class="cg-soft" style="font-size:14.5px;margin:-4px 0 12px">Short relationships leave little future to protect. Try 2 months, then 10.</p>';
      var nIn = right.querySelector('input');
      nIn.addEventListener('input', function () { E.N = +nIn.value; right.querySelector('output').textContent = nIn.value; reset(); });
      var btns = h('div', 'cg-row-btns');
      var playB = h('button', 'cg-btn cg-btn-main', 'Play'); playB.type = 'button';
      var stepB = h('button', 'cg-btn cg-btn-ghost', 'One year'); stepB.type = 'button';
      var resetB = h('button', 'cg-btn cg-btn-ghost', 'Reset'); resetB.type = 'button';
      btns.appendChild(playB); btns.appendChild(stepB); btns.appendChild(resetB);
      btns.style.margin = '10px 0 0';
      colR.appendChild(right); colR.appendChild(left);
      btnsHost.appendChild(btns);

      var pop = [], slots = [], year = 0, histA = [], playing = false, busy = false, over = false, gen = 0;
      function layout(n) {
        var rowsN = 3, cols = Math.ceil(n / rowsN);
        var ys = [126, 190, 254], sc0 = [0.44, 0.5, 0.56];
        var pos = [];
        for (var r = 0; r < rowsN; r++) {
          var cnt = Math.min(cols, n - r * cols);
          if (cnt <= 0) break;
          var spanW = 540 - (2 - r) * 34;
          var gap = cols > 1 ? spanW / (cols - 1) : 0;
          var x0 = 320 - gap * (cnt - 1) / 2 + (r % 2 ? gap * 0.25 : -gap * 0.25) * (cnt === cols ? 1 : 0);
          var s = Math.min(sc0[r], gap ? gap / 92 : sc0[r]);
          for (var c = 0; c < cnt; c++) pos.push({ x: x0 + c * gap, y: ys[r], s: s });
        }
        return pos;
      }
      function counts() { var c = {}; STRATS.forEach(function (k) { c[k] = 0; }); pop.forEach(function (k) { c[k]++; }); return c; }
      function drawField() {
        field.innerHTML = '';
        slots = layout(pop.length);
        slots.forEach(function (p, i) {
          var n = svgFrag(charSVG(pop[i], { x: p.x.toFixed(1), y: p.y, s: p.s.toFixed(3), flip: i % 2 === 1 }));
          field.appendChild(n); p.el = n;
        });
      }
      function drawLegend() {
        var c = counts();
        legend.innerHTML = STRATS.map(function (k) {
          return '<span><i class="cg-chip" style="background:' + LOOK[k].body + '"></i>' + LOOK[k].name + ' ' + c[k] + '</span>';
        }).join('') + '<span class="cg-yr">Year ' + year + '</span>';
      }
      function drawChart() {
        var n = pop.length || 1, maxY = Math.max(12, histA.length - 1);
        var x = function (i) { return 42 + i / maxY * 592; };
        var y = function (v) { return 6 + (1 - v / n) * 78; };
        var html = '<rect x="42" y="6" width="592" height="78" fill="#eef1ee" rx="4"/>';
        var base = histA.map(function () { return 0; });
        ['gusher', 'sunny', 'patience', 'grim', 'echo'].forEach(function (k) {
          var top = histA.map(function (hh, i) { return base[i] + hh[k]; });
          if (histA.length === 1) { top.push(top[0]); }
          var pts = [], bpts = [];
          var len = Math.max(histA.length, 2);
          for (var i = 0; i < len; i++) {
            var hi = Math.min(i, histA.length - 1);
            var xi = histA.length === 1 ? (i === 0 ? x(0) : x(0.35)) : x(i);
            pts.push(xi.toFixed(1) + ' ' + y(base[hi] + histA[hi][k]).toFixed(1));
            bpts.unshift(xi.toFixed(1) + ' ' + y(base[hi]).toFixed(1));
          }
          html += '<path d="M' + pts.join(' L') + ' L' + bpts.join(' L') + ' Z" fill="' + LOOK[k].body + '"/>';
          histA.forEach(function (hh, i) { base[i] += hh[k]; });
        });
        html += '<text x="37" y="15" text-anchor="end" font-size="11" fill="#4a5257">100%</text><text x="37" y="86" text-anchor="end" font-size="11" fill="#4a5257">0</text>';
        html += '<text x="42" y="98" font-size="11" fill="#4a5257">Year 0</text><text x="634" y="98" text-anchor="end" font-size="11" fill="#4a5257">Year ' + maxY + '</text><text x="334" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#4a5257">Share of producers by strategy</text>';
        chart.innerHTML = html;
      }
      function narrate(prev) {
        var c = counts(), n = pop.length;
        banner.className = 'cg-banner';
        if (year === 0) { banner.textContent = 'Press Play to watch the market sort itself out, one year at a time.'; return; }
        if (c.gusher === n) {
          banner.className = 'cg-banner cg-bad';
          banner.textContent = 'Year ' + year + '. Every producer now pumps flat out. The cartel has collapsed into a price war: $600 a month each, the one-shot outcome from Week 9.';
          over = true; return;
        }
        if (c.gusher === 0) {
          banner.className = 'cg-banner cg-good';
          banner.textContent = 'Year ' + year + '. The cheaters are gone. Every producer keeps the quota and earns $900 a month. The cartel holds because cheating gets punished.';
          over = true; return;
        }
        if (year >= 60) { banner.textContent = 'Year ' + year + '. The market has settled into a mix.'; over = true; return; }
        if (prev && c.gusher > prev.gusher) {
          banner.className = 'cg-banner cg-bad';
          banner.textContent = 'Year ' + year + '. Gushers are spreading. ' + (c.sunny > 0 ? 'They feed on producers who never punish cheating.' : 'Deals are too short for punishment to bite.');
        } else if (prev && c.gusher < prev.gusher) {
          banner.className = 'cg-banner cg-good';
          banner.textContent = 'Year ' + year + '. Gushers are shrinking. Rivals who punish cheating make it unprofitable.';
        } else banner.textContent = 'Year ' + year + '. The market is shifting.';
      }
      function reset() {
        ep++; /* stop any running animation */
        timers.forEach(clearTimeout); timers = [];
        playing = false; busy = false; over = false; year = 0;
        pop = [];
        STRATS.forEach(function (k) { for (var i = 0; i < E.mix[k]; i++) pop.push(k); });
        for (var i = pop.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pop[i]; pop[i] = pop[j]; pop[j] = t; }
        histA = [counts()];
        drawField(); drawLegend(); drawChart();
        if (pop.length < 4) { banner.className = 'cg-banner'; banner.textContent = 'Add a few more producers: a market needs at least 4.'; }
        else narrate(null);
        updBtns();
      }
      function updBtns() {
        var ok = pop.length >= 4 && !over;
        playB.textContent = playing ? 'Pause' : (year > 0 && !over ? 'Keep playing' : 'Play');
        playB.disabled = !ok && !playing;
        stepB.disabled = !ok || playing || busy;
      }
      async function yearStep() {
        if (busy || over || pop.length < 4) return;
        busy = true; updBtns();
        var my = ep, N = E.N, n = pop.length;
        var score = pop.map(function () { return 0; });
        for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
          var r = match(pop[i], pop[j], N, false); score[i] += r[0]; score[j] += r[1];
        }
        var jitter = pop.map(function () { return Math.random(); });
        var idx = pop.map(function (_, i) { return i; }).sort(function (a, b) { return score[a] - score[b] || jitter[a] - jitter[b]; });
        var k = n >= 12 ? 3 : n >= 6 ? 2 : 1;
        var losers = idx.slice(0, k), winners = idx.slice(-k).reverse();
        var prev = counts();
        winners.forEach(function (i) { mood(slots[i].el, 'grin'); react(slots[i].el, 'cg-hop'); });
        losers.forEach(function (i) { mood(slots[i].el, 'sad'); react(slots[i].el, 'cg-shake'); });
        await wait(620); if (!alive(my)) return;
        losers.forEach(function (i) { var a = slots[i].el.querySelector('.cg-act'); if (!reduced()) a.classList.add('cg-exit'); });
        await wait(440); if (!alive(my)) return;
        losers.forEach(function (i, q) {
          pop[i] = pop[winners[q]];
          var p = slots[i];
          var nEl = svgFrag(charSVG(pop[i], { x: p.x.toFixed(1), y: p.y, s: p.s.toFixed(3), flip: i % 2 === 1 }));
          field.replaceChild(nEl, p.el); p.el = nEl;
          mood(nEl, 'happy');
          if (!reduced()) nEl.querySelector('.cg-act').classList.add('cg-popin');
        });
        year++;
        histA.push(counts());
        drawLegend(); drawChart(); narrate(prev);
        await wait(420); if (!alive(my)) return;
        slots.forEach(function (p) { mood(p.el, 'neutral'); });
        busy = false;
        if (over) playing = false;
        updBtns();
      }
      async function loop() {
        var my = ep;
        while (playing && alive(my) && !over) {
          await yearStep();
          if (!alive(my)) return;
          await wait(260);
        }
        playing = false; updBtns();
      }
      playB.addEventListener('click', function () {
        if (playing) { playing = false; updBtns(); return; }
        if (over) return;
        playing = true; updBtns(); loop();
      });
      stepB.addEventListener('click', function () { yearStep(); });
      resetB.addEventListener('click', reset);
      reset();
      setNext('Wrap up', true, '');
      return { stop: function () { playing = false; } };
    }

    /* ================= Scene 7: wrap ================= */
    function sWrap(sc) {
      intro(sc, '7 · What it means', 'Why cartels crack, and what holds them together.');
      var W = 640, H = 190, G = 168;
      var svg = makeSVG(W, H, 'All six producers stand together, smiling.');
      svg.innerHTML = backdrop(W, H, G, { derricks: false });
      var keys = ['echo', 'grim', 'patience', 'you', 'sunny', 'gusher'];
      var xs = [80, 180, 280, 370, 470, 570];
      var chars = keys.map(function (k, i) {
        var n = svgFrag(charSVG(k, { x: xs[i], y: G, s: 0.72, flip: i > 2 }));
        svg.appendChild(n); mood(n, k === 'gusher' ? 'smirk' : 'happy'); return n;
      });
      sc.appendChild(svg);
      var ul = h('ul', 'cg-lessons');
      ul.innerHTML =
        '<li><i style="background:#b3412c">WK 9</i><span>In a single deal, pumping extra is a <b>dominant strategy</b>, so every member is tempted to cheat and the cartel ends up at the low-profit outcome.</span></li>' +
        '<li><i style="background:#256647">WK 10</i><span>When the same firms meet <b>again and again</b>, the threat of punishment, like Echo\'s tit for tat or Grim\'s trigger, can make keeping the quota the profitable choice.</span></li>' +
        '<li><i style="background:#7a1f5c">WK 10</i><span>That glue weakens when everyone <b>knows the last round</b> is coming, when deals are short, or when <b>many firms</b> make cheating harder to spot and punish.</span></li>';
      sc.appendChild(ul);
      setNext('Play again', true, '');
      idle(chars, 1500);
      return {
        next: function () {
          state.oneShot = null; state.rep = null; state.step3 = 0;
          go(0, true); return true;
        }
      };
    }

    go(Math.max(0, Math.min(SCENES.length - 1, opts.start | 0)), false);
  }

  window.CartelGame = { mount: mount };
})();
