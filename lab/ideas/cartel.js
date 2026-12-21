/* Hold the Line: a short illustrated game about cartels for EC224 (Weeks 9 and 10).
   Usage: CartelGame.mount(element, { start: sceneIndex }). Builds its own DOM and scoped CSS (cg- prefix).
   Characters: Open Peeps by Pablo Stanley (CC0), loaded from game-assets/peeps.js. See game-assets/CREDITS.md.
   Payoffs are the course's OPEC example (Week 9 flashcards, card 15):
   both keep the quota $900 each, pump extra vs keep $1,200 / $300, both pump extra $600 each.
   Scenes: start, the deal, one night, month after month, the market, what you saw. */
(function () {
  'use strict';

  var BASE = (function () {
    var s = document.currentScript;
    if (s && s.src) return s.src.replace(/[^\/]*$/, '');
    return '';
  })();

  var PAY = { KK: [900, 900], CK: [1200, 300], KC: [300, 1200], CC: [600, 600] };
  var RIVALS = [{ key: 'echo', months: 5 }, { key: 'gusher', months: 6 }, { key: 'grim', months: 5 }];
  var ORDER = ['echo', 'grim', 'sunny', 'gusher'];

  var LOOK = {
    you:      { name: 'You',          col: '#7a1f5c', wash: '#efdce7' },
    stranger: { name: 'The stranger', col: '#4a5257', wash: '#dfe3e0' },
    echo:     { name: 'Echo',   col: '#2f5f86', wash: '#d9e5ef', habit: 'Copies your last move',
                blurb: 'Keeps the quota in month one, then does whatever you did the month before.' },
    gusher:   { name: 'Gusher', col: '#b3412c', wash: '#f4dcd4', habit: 'Always pumps extra',
                blurb: 'Pumps flat out every month, whatever you do.' },
    grim:     { name: 'Grim',   col: '#3b4247', wash: '#d3d8d5', habit: 'Never forgives',
                blurb: 'Keeps the quota until you cheat once. Then pumps extra for good.' },
    sunny:    { name: 'Sunny',  col: '#97680e', wash: '#f3e4c2', habit: 'Always keeps the quota',
                blurb: 'Keeps the quota every month, no matter what anyone does.' }
  };
  var MOVE = { K: 'Keeps the quota', C: 'Pumps extra' };
  var MOVE_SHORT = { K: 'Keep', C: 'Pump' };

  function decide(key, theirs, t, known) {
    if (key === 'gusher') return 'C';
    if (key === 'sunny') return 'K';
    if (known) return 'C';                       /* backward induction: a known end unravels the deal */
    if (key === 'echo') return t === 0 ? 'K' : theirs[t - 1];
    if (key === 'grim') return theirs.indexOf('C') >= 0 ? 'C' : 'K';
    return 'K';
  }
  function faceFor(amount) { return amount >= 1200 ? 'SmileBig' : amount >= 900 ? 'Smile' : amount >= 600 ? 'Tired' : 'Angry'; }

  /* ---------- CSS ---------- */
  var CSS = [
    '.cg{--cg-paper:#eff1ee;--cg-ink:#14181b;--cg-soft:#4f575c;--cg-faint:#7d8589;--cg-line:#dde1de;',
    '--cg-plum:#7a1f5c;--cg-plum-d:#5f1747;--cg-green:#256647;--cg-green-w:#e1eee6;--cg-red:#b3412c;--cg-red-w:#f6e1da;',
    'position:relative;font-family:"Libre Franklin",system-ui,sans-serif;color:var(--cg-ink);background:#fff;',
    'border:1px solid var(--cg-line);border-radius:18px;max-width:940px;margin:0 auto;box-sizing:border-box;',
    'line-height:1.5;font-size:17px;overflow:hidden;text-align:left;font-variant-numeric:tabular-nums}',
    '.cg *,.cg *::before,.cg *::after{box-sizing:border-box}',
    '.cg button{font-family:inherit;color:inherit}',
    '.cg p{margin:0}',
    '.cg-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.cg-defs{position:absolute;width:0;height:0;overflow:hidden}',
    '.cg-loading{padding:60px 20px;text-align:center;color:var(--cg-soft)}',
    /* head */
    '.cg-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 28px 0}',
    '.cg-brand{font-weight:800;font-size:15px;letter-spacing:-.005em}',
    '.cg-brand span{font-weight:500;color:var(--cg-faint);margin-left:8px}',
    '.cg-prog{display:flex;gap:4px;list-style:none;margin:0;padding:0}',
    '.cg-prog button{display:block;width:28px;height:20px;border:0;background:none;padding:8px 0;cursor:pointer}',
    '.cg-prog button::before{content:"";display:block;height:4px;border-radius:2px;background:#d9ddda;transition:background .3s}',
    '.cg-prog button.cg-seen::before{background:#c7a5ba}',
    '.cg-prog button.cg-on::before{background:var(--cg-plum)}',
    '.cg-prog button:disabled{cursor:default}',
    /* body */
    '.cg-body{padding:22px 28px 8px}',
    '.cg-kick{font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--cg-plum);margin-bottom:6px!important}',
    '.cg-h{font-size:clamp(25px,3.3vw,34px);line-height:1.12;font-weight:800;letter-spacing:-.02em;margin:0 0 8px;outline:none;max-width:24ch}',
    '.cg-lead{color:var(--cg-soft);font-size:17px;max-width:56ch;margin-bottom:18px!important}',
    /* stage */
    '.cg-stage{position:relative;height:390px;border-radius:16px;background:var(--cg-paper);overflow:hidden}',
    '.cg-fig{position:absolute;bottom:0;height:calc(100% - 74px);display:block}',
    '.cg-fig svg{display:block;height:100%;width:auto;overflow:visible;transform-origin:50% 100%}',
    '.cg-fig.cg-l{left:4%}.cg-fig.cg-r{right:4%}',
    '.cg-who{position:absolute;top:16px;z-index:2;line-height:1.15;display:grid;grid-template-columns:auto auto;align-items:baseline;column-gap:12px}',
    '.cg-who.cg-l{left:22px}.cg-who.cg-r{right:22px;text-align:right}',
    '.cg-who .cg-nm{grid-column:1/-1}',
    '.cg-who.cg-r .cg-amt{order:2}',
    '.cg-who b{font-size:14px;font-weight:700}',
    '.cg-who small{font-size:13px;color:var(--cg-soft);margin-left:6px}',
    '.cg-amt{display:block;font-size:30px;font-weight:800;letter-spacing:-.02em;margin-top:2px;min-height:36px}',
    '.cg-plus{font-size:15px;font-weight:700;color:var(--cg-green);opacity:0}',
        '.cg-mid{position:absolute;left:50%;top:58%;transform:translate(-50%,-50%);text-align:center;z-index:2}',
    '.cg-mid b{display:block;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--cg-faint)}',
    '.cg-mid span{display:block;font-size:44px;font-weight:800;letter-spacing:-.03em;line-height:1}',
    /* speech tags */
    '.cg-tag{position:absolute;top:36%;z-index:4;background:#fff;border-radius:12px;padding:8px 13px;font-size:15px;font-weight:700;',
    'box-shadow:0 1px 0 rgba(20,24,27,.06),0 6px 18px -8px rgba(20,24,27,.35);white-space:nowrap;pointer-events:none;opacity:0;transform:scale(.6)}',
    '.cg-tag::after{content:"";position:absolute;bottom:-6px;width:12px;height:12px;background:#fff;transform:rotate(45deg);border-radius:2px}',
    '.cg-tag.cg-l{left:31%}.cg-tag.cg-l::after{left:16px}',
    '.cg-tag.cg-r{right:31%}.cg-tag.cg-r::after{right:16px}',
    '.cg-tag i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:1px}',
    '.cg-tag.cg-K{color:var(--cg-green)}.cg-tag.cg-K i{background:var(--cg-green)}',
    '.cg-tag.cg-C{color:var(--cg-red)}.cg-tag.cg-C i{background:var(--cg-red)}',
    '.cg-tag.cg-Q{color:var(--cg-faint);letter-spacing:.18em}',
    /* say line and actions */
    '.cg-say{min-height:58px;padding:16px 2px 0;font-size:19px;font-weight:600;letter-spacing:-.005em;max-width:60ch}',
    '.cg-say em{font-style:normal;color:var(--cg-plum)}',
    '.cg-acts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;padding:14px 0 6px;min-height:76px}',
    '.cg-btn{appearance:none;border:0;border-radius:999px;padding:13px 24px;font-size:16px;font-weight:700;cursor:pointer;',
    'background:var(--cg-ink);color:#fff!important;transition:transform .15s,background .2s,opacity .2s}',
    '.cg-btn:hover{background:#2c3338}',
    '.cg-btn:active{transform:scale(.97)}',
    '.cg-btn:disabled{opacity:.35;cursor:default;transform:none}',
    '.cg-btn.cg-plumb{background:var(--cg-plum)}.cg-btn.cg-plumb:hover{background:var(--cg-plum-d)}',
    '.cg-btn.cg-ghost{background:transparent;color:var(--cg-ink)!important;box-shadow:inset 0 0 0 1.5px #c9cfcb}',
    '.cg-btn.cg-ghost:hover{background:#f3f5f3}',
    '.cg-pick{appearance:none;border:0;border-radius:14px;padding:14px 26px 14px 22px;min-width:200px;font-size:17px;font-weight:700;cursor:pointer;',
    'display:inline-flex;align-items:center;gap:12px;transition:transform .15s,background .2s,box-shadow .2s,opacity .2s}',
    '.cg-pick i{width:14px;height:14px;border-radius:50%;flex:none}',
    '.cg-pick.cg-K{background:var(--cg-green-w);color:var(--cg-green)!important;box-shadow:inset 0 0 0 1.5px #b7d3c3}',
    '.cg-pick.cg-K i{background:var(--cg-green)}',
    '.cg-pick.cg-C{background:var(--cg-red-w);color:var(--cg-red)!important;box-shadow:inset 0 0 0 1.5px #e7c0b4}',
    '.cg-pick.cg-C i{background:var(--cg-red)}',
    '.cg-pick:hover{transform:translateY(-2px)}',
    '.cg-pick.cg-K:hover{box-shadow:inset 0 0 0 2px var(--cg-green)}.cg-pick.cg-C:hover{box-shadow:inset 0 0 0 2px var(--cg-red)}',
    '.cg-pick:disabled{opacity:.4;cursor:default;transform:none}',
    '.cg-pick.cg-chosen:disabled{opacity:1}',
    '.cg .cg-btn:focus-visible,.cg .cg-pick:focus-visible,.cg-prog button:focus-visible,.cg-seg button:focus-visible{outline:3px solid #c99bb8;outline-offset:2px}',
    /* foot */
    '.cg-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 28px 22px}',
    '.cg-hint{font-size:14px;color:var(--cg-faint);text-align:center;flex:1}',
    /* deal outcome cards */
    '.cg-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px}',
    '.cg-card{border-radius:12px;padding:11px 14px;background:#fff;box-shadow:inset 0 0 0 1px var(--cg-line);opacity:0}',
    '.cg-card.cg-shown{opacity:1}',
    '.cg-card .cg-mv{display:flex;gap:10px;font-size:12.5px;font-weight:600;color:var(--cg-soft)}',
    '.cg-card .cg-mv span{display:inline-flex;align-items:center;gap:5px}',
    '.cg-card .cg-mv i{width:8px;height:8px;border-radius:50%}',
    '.cg-card .cg-pay{font-size:19px;font-weight:800;margin-top:4px;letter-spacing:-.01em}',
    '.cg-card .cg-pay span{color:var(--cg-faint);font-weight:500;margin:0 5px}',
    /* why table */
    '.cg-why{border-radius:16px;background:var(--cg-paper);padding:22px 24px}',
    '.cg-why h3{margin:0 0 14px;font-size:15px;font-weight:700;color:var(--cg-soft)}',
    '.cg-wrow{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;margin-top:10px}',
    '.cg-wrow>b{font-size:16px;font-weight:600}',
    '.cg-wcell{position:relative;background:#fff;border-radius:12px;padding:12px 14px;box-shadow:inset 0 0 0 1px var(--cg-line);transition:box-shadow .35s,background .35s}',
    '.cg-wcell small{display:block;font-size:12.5px;font-weight:600;color:var(--cg-soft)}',
    '.cg-wcell span{display:block;font-size:22px;font-weight:800;letter-spacing:-.01em}',
    '.cg-wcell.cg-best{background:var(--cg-red-w);box-shadow:inset 0 0 0 2px var(--cg-red)}',
    '.cg-wcell em{position:absolute;right:12px;top:50%;transform:translateY(-50%);font-style:normal;font-size:12.5px;font-weight:700;color:var(--cg-red);opacity:0;transition:opacity .3s}',
    '.cg-wcell.cg-best em{opacity:1}',
    /* history strip */
    '.cg-hist{display:flex;align-items:center;gap:6px;justify-content:center;min-height:34px;margin-top:12px}',
    '.cg-hist>b{font-size:12.5px;font-weight:600;color:var(--cg-faint);margin-right:6px}',
    '.cg-hcol{display:flex;flex-direction:column;gap:3px}',
    '.cg-hcol i{display:block;width:22px;height:12px;border-radius:3px}',
    '.cg-hcol i.cg-K{background:var(--cg-green)}.cg-hcol i.cg-C{background:var(--cg-red)}',
    /* reveal card */
    '.cg-cover{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(239,241,238,.72);backdrop-filter:blur(2px)}',
    '.cg-reveal{background:#fff;border-radius:16px;padding:20px 24px;max-width:420px;width:100%;box-shadow:0 18px 40px -18px rgba(20,24,27,.45);display:grid;grid-template-columns:84px 1fr;gap:4px 18px;align-items:center}',
    '.cg-reveal .cg-av{grid-row:span 3}',
    '.cg-reveal small{font-size:12.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--cg-faint)}',
    '.cg-reveal h3{margin:0;font-size:24px;font-weight:800;letter-spacing:-.015em;line-height:1.1}',
    '.cg-reveal p{font-size:15px;color:var(--cg-soft);line-height:1.4}',
    '.cg-reveal .cg-score{grid-column:1/-1;display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--cg-line);margin-top:12px;padding-top:12px;font-size:15px}',
    '.cg-reveal .cg-score b{font-size:20px;font-weight:800;display:block}',
    '.cg-reveal .cg-btn{grid-column:1/-1;justify-self:start;margin-top:12px}',
    /* avatars */
    '.cg-av{display:block;border-radius:50%;overflow:hidden;flex:none}',
    '.cg-av svg{display:block;width:100%;height:100%}',
    /* summary rows */
    '.cg-rows{display:grid;gap:10px}',
    '.cg-row{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:16px;align-items:center;background:var(--cg-paper);border-radius:14px;padding:12px 18px 12px 12px}',
    '.cg-row b{display:block;font-size:17px;margin-bottom:2px}',
    '.cg-row>.cg-av{width:100%!important;height:auto!important;aspect-ratio:1/1}',
    '.cg-row small{display:block;font-size:14px;color:var(--cg-soft)}',
    '.cg-row .cg-tot{text-align:right;font-size:20px;font-weight:800}',
    '.cg-row .cg-tot small{font-weight:500}',
    /* market */
    '.cg-mkt{position:relative;border-radius:16px;background:var(--cg-paper);padding:18px 18px 16px}',
    '.cg-mtop{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:12px}',
    '.cg-legend{display:flex;flex-wrap:wrap;gap:6px 16px}',
    '.cg-legend span{display:inline-flex;align-items:center;gap:7px;font-size:14px;font-weight:600}',
    '.cg-legend span .cg-av{width:30px;height:30px}',
    '.cg-legend span em{font-style:normal;font-weight:800;min-width:1.2em}',
    '.cg-legend span.cg-gone{opacity:.35}',
    '.cg-meter{text-align:right;line-height:1.1}',
    '.cg-meter small{display:block;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--cg-faint)}',
    '.cg-meter b{display:block;font-size:30px;font-weight:800;letter-spacing:-.02em;transition:color .4s}',
    '.cg-meter b span{font-size:15px;font-weight:600;color:var(--cg-soft);letter-spacing:0}',
    '.cg-grid{position:relative}',
    '.cg-tok{position:absolute;left:0;top:0;transition:transform .6s cubic-bezier(.3,.9,.3,1),opacity .4s}',
    '.cg-tok .cg-av{width:100%;height:100%}',
    '.cg-ctrl{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:16px}',
    '.cg-seg{display:inline-flex;background:var(--cg-paper);border-radius:999px;padding:4px;gap:2px}',
    '.cg-seg button{appearance:none;border:0;background:transparent;border-radius:999px;padding:9px 16px;font-size:15px;font-weight:600;color:var(--cg-soft)!important;cursor:pointer}',
    '.cg-seg button[aria-pressed="true"]{background:#fff;color:var(--cg-ink)!important;box-shadow:0 1px 3px rgba(20,24,27,.18)}',
    '.cg-seg-l{font-size:14px;font-weight:600;color:var(--cg-soft);margin-right:10px}',
    '.cg-note{font-size:15px;color:var(--cg-soft);margin-top:10px!important;max-width:64ch}',
    /* title */
    '.cg-title{text-align:center;padding-top:16px}',
    '.cg-title .cg-h{font-size:clamp(40px,6.4vw,64px);max-width:none;letter-spacing:-.035em;margin-bottom:10px}',
    '.cg-title .cg-lead{margin:0 auto 22px!important;font-size:18px}',
    '.cg-crowd{position:relative;height:330px;display:flex;justify-content:center;align-items:flex-end;border-radius:16px;background:var(--cg-paper);overflow:hidden}',
    '.cg-crowd .cg-cfig{height:96%;margin:0 -2.2%;position:relative}',
    '.cg-crowd .cg-cfig svg{height:100%;width:auto;display:block;overflow:visible;transform-origin:50% 100%}',
    /* wrap */
    '.cg-take{display:grid;gap:12px}',
    '.cg-take .cg-row{grid-template-columns:64px minmax(0,1fr);align-items:start;padding:16px 20px 16px 16px}',
    '.cg-take .cg-row b{font-size:18px}',
    '.cg-take .cg-row small{font-size:15.5px;line-height:1.45}',
    /* scene motion */
    '@keyframes cg-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}',
    '.cg-scene{animation:cg-in .45s cubic-bezier(.2,.8,.2,1) both}',
    /* phone */
    '@media (max-width:640px){',
    '.cg{border-radius:14px;font-size:16px}',
    '.cg-head{padding:12px 16px 0}.cg-brand span{display:none}',
    '.cg-prog button{width:20px}',
    '.cg-body{padding:16px 16px 4px}',
    '.cg-lead{font-size:16px;margin-bottom:14px!important}',
    '.cg-stage{height:290px;border-radius:12px}',
    '.cg-fig{height:calc(100% - 64px)}',
    '.cg-fig.cg-l{left:-6%}.cg-fig.cg-r{right:-6%}',
    '.cg-who{top:12px;column-gap:6px}.cg-who.cg-l{left:14px}.cg-who.cg-r{right:14px}',
    '.cg-who b{font-size:13px}.cg-who small{display:none}',
    '.cg-plus{font-size:13px}',
    '.cg-amt{font-size:22px;min-height:26px}',
            '.cg-tag{font-size:13px;padding:6px 10px;top:auto;bottom:14px}.cg-tag.cg-l{left:12px}.cg-tag.cg-r{right:12px}.cg-tag::after{display:none}',
    '.cg-mid{top:auto;bottom:12px;transform:translateX(-50%)}.cg-mid b{font-size:11px}.cg-mid span{font-size:26px}',
    '.cg-pick .cg-wide{display:none}',
    '.cg-crowd .cg-cfig:first-child,.cg-crowd .cg-cfig:last-child{display:none}.cg-crowd .cg-cfig{margin:0 -4%}',
    '.cg-say{font-size:17px;min-height:52px;padding-top:12px}',
    '.cg-acts{gap:8px}',
    '.cg-pick{min-width:0;flex:1 1 0;padding:13px 12px;font-size:15.5px;justify-content:center;gap:8px}',
    '.cg-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.cg-card{padding:9px 11px}.cg-card .cg-pay{font-size:17px}',
    '.cg-why{padding:16px 14px}',
    '.cg-wrow{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}',
    '.cg-wrow>b{grid-column:1/-1;font-size:15px;margin-top:6px}',
    '.cg-wcell span{font-size:19px}',
    '.cg-reveal{grid-template-columns:52px 1fr;padding:14px 16px;gap:2px 12px}',
    '.cg-reveal .cg-av{grid-row:span 2;width:52px!important;height:52px!important}',
    '.cg-reveal p{grid-column:1/-1;margin-top:6px!important;font-size:14.5px}',
    '.cg-reveal small{font-size:11px}',
    '.cg-reveal .cg-score{margin-top:8px;padding-top:8px}',
    '.cg-reveal .cg-btn{margin-top:10px}',
    '.cg-cover{padding:10px;align-items:flex-start}',
    '.cg-card .cg-mv{flex-direction:column;gap:1px}',
    '.cg-reveal h3{font-size:20px}',
    '.cg-row{grid-template-columns:44px minmax(0,1fr) auto;gap:12px;padding:10px 14px 10px 10px}',
    '.cg-take .cg-row{grid-template-columns:48px minmax(0,1fr)}',
    '.cg-take .cg-row b{font-size:16.5px}.cg-take .cg-row small{font-size:14.5px}',
    '.cg-row .cg-tot{font-size:17px}',
    '.cg-mkt{padding:14px 12px}',
    '.cg-mtop{flex-direction:column;align-items:stretch}',
    '.cg-meter{text-align:left}',
    '.cg-legend{gap:6px 12px}',
    '.cg-ctrl{flex-direction:column;align-items:stretch}',
    '.cg-seg{display:flex}.cg-seg button{flex:1;padding:9px 8px;font-size:14px}',
    '.cg-seg-l{display:block;margin:0 0 6px}',
    '.cg-crowd{height:230px}',
    '.cg-foot{padding:12px 16px 16px}',
    '.cg-hint{font-size:13px}',
    '.cg-btn{padding:12px 20px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.cg-scene{animation:none}.cg-tok{transition:none}.cg-pick,.cg-btn{transition:none}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('cg-css')) return;
    var s = document.createElement('style'); s.id = 'cg-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

  /* ---------- assets ---------- */
  var loading = null;
  function loadPeeps() {
    if (window.CartelPeeps) return Promise.resolve(window.CartelPeeps);
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = BASE + 'game-assets/peeps.js';
      s.onload = function () { window.CartelPeeps ? res(window.CartelPeeps) : rej(new Error('peeps')); };
      s.onerror = rej;
      document.head.appendChild(s);
    });
    return loading;
  }

  var uid = 0;
  /* Writes one hidden <defs> per game, so each person is drawn with cheap <use> references. */
  function buildDefs(root, D) {
    var pre = 'cg' + (++uid) + '-';
    var parts = [];
    function add(id, body) { parts.push('<g id="' + pre + id + '">' + body + '</g>'); }
    for (var p in D.pose) add('pose-' + p, D.pose[p]);
    for (var hr in D.hair) add('hair-' + hr, D.hair[hr]);
    for (var o in D.over) add('over-' + o, D.over[o]);
    for (var f in D.face) add('face-' + f, D.face[f]);
    var holder = h('div', 'cg-defs');
    holder.setAttribute('aria-hidden', 'true');
    holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>' + parts.join('') + '</defs></svg>';
    root.appendChild(holder);
    return pre;
  }

  /* crop: stand (full body), knee (head to knees), bust (head and shoulders) */
  var CROPS = {
    stand: [-300, -70, 1450, 3080],
    knee:  [-130, -40, 1110, 1700],
    bust:  [80, 10, 780, 780]
  };

  function mount(el, opts) {
    opts = opts || {};
    injectCSS();
    el.innerHTML = '';
    var root = h('div', 'cg');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Hold the Line, a cartel game');
    root.appendChild(h('div', 'cg-loading', 'Loading the game&hellip;'));
    el.appendChild(root);
    loadPeeps().then(function (D) { build(root, D, opts); }, function () {
      root.innerHTML = '<div class="cg-loading">The game could not load its illustrations.</div>';
    });
  }

  function build(root, D, opts) {
    root.innerHTML = '';
    var PRE = buildDefs(root, D);
    var RM = reduced();

    /* ---------- people ---------- */
    function person(key, o) {
      o = o || {};
      var c = D.people[key], cr = CROPS[o.crop || 'knee'];
      var svg = sv('svg', { viewBox: cr.join(' '), 'aria-hidden': 'true', focusable: 'false' });
      if (o.plate !== false) {
        var pl = o.crop === 'stand' ? { cx: 430, cy: 640, r: 470 } : o.crop === 'bust' ? { cx: 425, cy: 470, r: 465 } : { cx: 430, cy: 760, r: 540 };
        if (o.crop !== 'bust') svg.appendChild(sv('circle', { cx: pl.cx, cy: pl.cy, r: pl.r, fill: LOOK[key].wash }));
      }
      var g = sv('g', o.flip ? { transform: 'translate(850 0) scale(-1 1)' } : {});
      var pose = o.crop === 'bust' ? c.bust : c.stand;
      function use(id, extra) { var u = sv('use', extra || {}); u.setAttribute('href', '#' + PRE + id); g.appendChild(u); return u; }
      use('pose-' + pose);
      use('hair-' + c.hair);
      var face = use('face-' + (o.face || 'Calm'), { transform: 'translate(384 186)' });
      use('over-' + key);
      svg.appendChild(g);
      svg._face = face;
      svg._faceName = o.face || 'Calm';
      return svg;
    }
    function setFace(svg, name, bounce) {
      if (!svg || svg._faceName === name) return;
      svg._faceName = name;
      svg._face.setAttribute('href', '#' + PRE + 'face-' + name);
      if (bounce !== false && !RM && svg.animate) {
        svg.animate([{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(-3%) scaleY(1.01)' }, { transform: 'translateY(0) scaleY(1)' }],
          { duration: 380, easing: 'cubic-bezier(.3,.7,.4,1)' });
      }
    }
    function avatar(key, size, face) {
      var a = h('span', 'cg-av'); a.style.background = LOOK[key].wash;
      if (size) { a.style.width = size + 'px'; a.style.height = size + 'px'; }
      var s = person(key, { crop: 'bust', face: face || 'Calm' });
      a.appendChild(s); a._svg = s;
      return a;
    }

    /* ---------- timing (every scene change bumps the epoch so stale animations stop) ---------- */
    var ep = 0;
    function wait(ms) {
      var e = ep;
      return new Promise(function (res, rej) { setTimeout(function () { e === ep ? res() : rej('stale'); }, RM ? Math.min(ms, 60) : ms); });
    }
    function tween(dur, fn, easing) {
      var e = ep;
      easing = easing || function (p) { return 1 - Math.pow(1 - p, 3); };
      if (RM) { fn(1); return Promise.resolve(); }
      return new Promise(function (res, rej) {
        var t0 = null;
        function step(ts) {
          if (e !== ep) return rej('stale');
          if (t0 === null) t0 = ts;
          var p = Math.min(1, (ts - t0) / dur);
          fn(easing(p));
          if (p < 1) requestAnimationFrame(step); else res();
        }
        requestAnimationFrame(step);
      });
    }
    function countTo(node, from, to, dur) {
      return tween(dur || 650, function (p) { node.textContent = money(from + (to - from) * p); });
    }
    function anim(node, frames, o) {
      if (RM || !node.animate) { var last = frames[frames.length - 1]; for (var k in last) node.style[k] = last[k]; return Promise.resolve(); }
      var a = node.animate(frames, Object.assign({ fill: 'forwards' }, o));
      return a.finished.then(function () { var last = frames[frames.length - 1]; for (var k in last) node.style[k] = last[k]; try { a.cancel(); } catch (x) {} });
    }
    function swallow(err) { if (err !== 'stale') throw err; }

    /* ---------- shell ---------- */
    var SCENES = [
      { name: 'Start', render: sTitle },
      { name: 'The deal', render: sDeal },
      { name: 'One night', render: sOneNight },
      { name: 'Month after month', render: sMonths },
      { name: 'The market', render: sMarket },
      { name: 'What you saw', render: sWrap }
    ];
    var state = { scene: 0, seen: 0, months: null };

    var head = h('div', 'cg-head');
    head.appendChild(h('div', 'cg-brand', 'Hold the Line<span>a cartel game</span>'));
    var prog = h('ol', 'cg-prog');
    prog.setAttribute('aria-label', 'Scenes');
    var progBtns = SCENES.map(function (sc, i) {
      var li = h('li'), b = h('button');
      b.type = 'button';
      b.setAttribute('aria-label', (i + 1) + '. ' + sc.name);
      b.addEventListener('click', function () { if (i <= state.seen) go(i); });
      li.appendChild(b); prog.appendChild(li);
      return b;
    });
    head.appendChild(prog);
    root.appendChild(head);

    var body = h('div', 'cg-body');
    root.appendChild(body);
    var live = h('div', 'cg-sr'); live.setAttribute('aria-live', 'polite'); root.appendChild(live);
    function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }

    var foot = h('div', 'cg-foot');
    var backBtn = h('button', 'cg-btn cg-ghost', 'Back'); backBtn.type = 'button';
    var hint = h('div', 'cg-hint');
    var nextBtn = h('button', 'cg-btn cg-plumb', 'Next'); nextBtn.type = 'button';
    foot.appendChild(backBtn); foot.appendChild(hint); foot.appendChild(nextBtn);
    root.appendChild(foot);
    backBtn.addEventListener('click', function () { if (state.scene > 0) go(state.scene - 1); });
    nextBtn.addEventListener('click', function () {
      if (state.scene < SCENES.length - 1) go(state.scene + 1); else go(0);
    });
    function ready(on, label, hintText) {
      nextBtn.disabled = !on;
      nextBtn.textContent = label || 'Next';
      hint.textContent = on ? '' : (hintText || '');
      if (on && !RM && nextBtn.animate) nextBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
    }

    var timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function go(i, noFocus) {
      ep++;
      timers.forEach(clearTimeout); timers = [];
      state.scene = i; state.seen = Math.max(state.seen, i);
      progBtns.forEach(function (b, k) {
        b.className = k === i ? 'cg-on' : k <= state.seen ? 'cg-seen' : '';
        b.disabled = k > state.seen;
        if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      backBtn.style.visibility = i === 0 ? 'hidden' : 'visible';
      body.innerHTML = '';
      var sc = h('div', 'cg-scene');
      body.appendChild(sc);
      ready(false);
      SCENES[i].render(sc);
      if (!noFocus) { var hh = sc.querySelector('.cg-h'); if (hh) hh.focus({ preventScroll: true }); }
      if (!noFocus) {
        var r = root.getBoundingClientRect();
        if (r.top < 0 || r.top > window.innerHeight * 0.4) root.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      }
    }
    function heading(sc, kick, title, lead) {
      if (kick) sc.appendChild(h('p', 'cg-kick', kick));
      var t = h('h2', 'cg-h', title); t.tabIndex = -1; sc.appendChild(t);
      if (lead) sc.appendChild(h('p', 'cg-lead', lead));
    }

    /* ---------- a two person stage ---------- */
    function duel(host, rightKey, rightName, rightSub) {
      var st = h('div', 'cg-stage');
      var L = h('div', 'cg-fig cg-l'), R = h('div', 'cg-fig cg-r');
      var ls = person('you', { crop: 'knee', face: 'Calm' }), rs = person(rightKey, { crop: 'knee', face: 'Calm', flip: true });
      L.appendChild(ls); R.appendChild(rs);
      var wl = h('div', 'cg-who cg-l', '<span class="cg-nm"><b>You</b><small>Plum Petroleum</small></span><span class="cg-amt"></span><span class="cg-plus"></span>');
      var wr = h('div', 'cg-who cg-r', '<span class="cg-nm"><small></small><b></b></span><span class="cg-amt"></span><span class="cg-plus"></span>');
      var pl = wl.querySelector('.cg-plus'), pr = wr.querySelector('.cg-plus');
      var tl = h('div', 'cg-tag cg-l'), tr = h('div', 'cg-tag cg-r');
      var mid = h('div', 'cg-mid');
      [L, R, wl, wr, tl, tr, mid].forEach(function (n) { st.appendChild(n); });
      host.appendChild(st);
      var D2 = {
        st: st, mid: mid, svg: [ls, rs], amt: [wl.querySelector('.cg-amt'), wr.querySelector('.cg-amt')], val: [0, 0],
        fig: [L, R],
        name: function (n, sub) { wr.querySelector('b').textContent = n; wr.querySelector('small').textContent = sub || ''; wr.querySelector('small').style.marginRight = '6px'; wr.querySelector('small').style.marginLeft = '0'; },
        face: function (side, f) { setFace(D2.svg[side], f); },
        swap: function (key, face) {
          var ns = person(key, { crop: 'knee', face: face || 'Calm', flip: true });
          R.replaceChild(ns, D2.svg[1]); D2.svg[1] = ns;
          if (!RM) anim(R, [{ opacity: 0, transform: 'translateX(30px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
        },
        tag: function (side, mv) {
          var t = side ? tr : tl;
          if (!mv) { t.style.opacity = 0; t.style.transform = 'scale(.6)'; return Promise.resolve(); }
          t.className = 'cg-tag ' + (side ? 'cg-r' : 'cg-l') + ' cg-' + mv;
          t.innerHTML = mv === 'Q' ? '&middot;&middot;&middot;' : '<i></i>' + MOVE_SHORT[mv];
          return anim(t, [{ opacity: 0, transform: 'scale(.6) translateY(6px)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        },
        set: function (side, v) { D2.val[side] = v; D2.amt[side].textContent = v == null ? '' : money(v); },
        add: function (side, d) {
          var from = D2.val[side] || 0; D2.val[side] = from + d;
          var p = side ? pr : pl;
          p.textContent = '+' + money(d);
          p.style.color = d >= 900 ? 'var(--cg-green)' : d >= 600 ? 'var(--cg-soft)' : 'var(--cg-red)';
          anim(p, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)', offset: .2 }, { opacity: 1, transform: 'translateY(0)', offset: .8 }, { opacity: 0, transform: 'translateY(-4px)' }], { duration: 1500, easing: 'ease-out' });
          return countTo(D2.amt[side], from, from + d, 700);
        }
      };
      D2.name(rightName, rightSub);
      return D2;
    }
    function picks(host, onPick) {
      var row = host;
      var k = h('button', 'cg-pick cg-K', '<i></i><span>Keep <span class="cg-wide">the </span>quota</span>'), c = h('button', 'cg-pick cg-C', '<i></i>Pump extra');
      k.type = c.type = 'button';
      row.appendChild(k); row.appendChild(c);
      k.addEventListener('click', function () { onPick('K'); });
      c.addEventListener('click', function () { onPick('C'); });
      return {
        row: row,
        lock: function (on, mv) {
          k.disabled = c.disabled = on;
          k.classList.toggle('cg-chosen', on && mv === 'K');
          c.classList.toggle('cg-chosen', on && mv === 'C');
        },
        focus: function () { k.focus({ preventScroll: true }); }
      };
    }
    function actionBtn(host, label, fn) {
      host.innerHTML = '';
      var b = h('button', 'cg-btn', label); b.type = 'button';
      b.addEventListener('click', fn);
      host.appendChild(b);
      if (!RM) anim(b, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      return b;
    }
    function setSay(node, html) {
      node.innerHTML = html;
      if (!RM) anim(node, [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
      say(node.textContent);
    }

    /* ---------- 0. title ---------- */
    function sTitle(sc) {
      var wrap = h('div', 'cg-title');
      sc.appendChild(wrap);
      wrap.appendChild(h('p', 'cg-kick', 'EC224 &middot; Weeks 9 and 10'));
      var t = h('h2', 'cg-h', 'Hold the Line'); t.tabIndex = -1; wrap.appendChild(t);
      wrap.appendChild(h('p', 'cg-lead', 'Five oil producers agree to keep output low so prices stay high. A five minute game about why that deal is so hard to keep.'));
      var crowd = h('div', 'cg-crowd');
      var keys = ['echo', 'gusher', 'you', 'grim', 'sunny'];
      var faces = ['Smile', 'Cheeky', 'Calm', 'Serious', 'SmileBig'];
      var svgs = keys.map(function (k, i) {
        var f = h('div', 'cg-cfig');
        var s = person(k, { crop: 'stand', face: faces[i], flip: i > 2 });
        f.appendChild(s); crowd.appendChild(f);
        if (!RM) anim(f, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120 + i * 90, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return s;
      });
      sc.appendChild(crowd);
      ready(true, 'Start playing');
      if (RM) return;
      var moods = { echo: ['Smile', 'Calm', 'Cheeky'], gusher: ['Cheeky', 'SmileTeeth', 'Driven'], you: ['Calm', 'Smile', 'Suspicious'],
        grim: ['Serious', 'Suspicious', 'Contempt'], sunny: ['SmileBig', 'Smile', 'SmileTeeth'] };
      var n = 0;
      (function loop() {
        later(function () {
          var i = (n * 3 + 1) % keys.length, list = moods[keys[i]];
          setFace(svgs[i], list[(n++) % list.length]);
          loop();
        }, 1500);
      })();
    }

    /* ---------- 1. the deal ---------- */
    function sDeal(sc) {
      heading(sc, 'The deal', 'You and one rival sell all the oil.', 'You agree to a quota: each of you pumps a little, so oil stays scarce and the price stays high. But nobody can stop the other from pumping more.');
      var D2 = duel(sc, 'stranger', 'The rival', 'Shady Crude Co.');
      var sayN = h('p', 'cg-say'); sc.appendChild(sayN);
      var acts = h('div', 'cg-acts'); sc.appendChild(acts);
      var cards = h('div', 'cg-cards'); sc.appendChild(cards);
      var STEPS = [
        { m: 'KK', you: 'Smile', him: 'Smile', text: 'You both keep the quota. <em>$900 each.</em>', btn: 'What if you pump extra?' },
        { m: 'CK', you: 'SmileBig', him: 'Angry', text: 'You flood the market and take his buyers. <em>$1,200 for you, $300 for him.</em>', btn: 'What if he does it to you?' },
        { m: 'KC', you: 'Angry', him: 'Cheeky', text: 'Now he takes your buyers. <em>$300 for you.</em>', btn: 'What if you both pump?' },
        { m: 'CC', you: 'Tired', him: 'Tired', text: 'Too much oil and the price crashes. <em>$600 each.</em>', btn: null }
      ];
      var cardEls = STEPS.map(function (s) {
        var c = h('div', 'cg-card');
        var dot = function (mv) { return '<i style="background:' + (mv === 'K' ? 'var(--cg-green)' : 'var(--cg-red)') + '"></i>'; };
        c.innerHTML = '<div class="cg-mv"><span>' + dot(s.m[0]) + 'You ' + MOVE_SHORT[s.m[0]].toLowerCase() + '</span><span>' + dot(s.m[1]) + 'Rival ' + MOVE_SHORT[s.m[1]].toLowerCase() + '</span></div>' +
          '<div class="cg-pay">' + money(PAY[s.m][0]) + '<span>/</span>' + money(PAY[s.m][1]) + '</div>';
        cards.appendChild(c);
        return c;
      });
      async function show(i) {
        var s = STEPS[i];
        acts.innerHTML = '';
        D2.tag(0, null); D2.tag(1, null);
        await wait(i ? 180 : 500);
        D2.tag(0, s.m[0]); await wait(90); D2.tag(1, s.m[1]);
        await wait(380);
        D2.face(0, s.you); D2.face(1, s.him);
        countTo(D2.amt[0], D2.val[0] || 0, PAY[s.m][0], 600); D2.val[0] = PAY[s.m][0];
        countTo(D2.amt[1], D2.val[1] || 0, PAY[s.m][1], 600); D2.val[1] = PAY[s.m][1];
        setSay(sayN, s.text);
        cardEls[i].classList.add('cg-shown');
        anim(cardEls[i], [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' });
        await wait(350);
        if (s.btn) actionBtn(acts, s.btn, function () { show(i + 1).catch(swallow); }).focus({ preventScroll: true });
        else { acts.style.display = 'none'; ready(true); }
      }
      ready(false, 'Next', 'Watch the four ways it can go.');
      show(0).catch(swallow);
    }

    /* ---------- 2. one night ---------- */
    function sOneNight(sc) {
      heading(sc, 'One night only', 'What if you only deal once?', 'One sale, then you never meet again. You both choose at the same moment. What do you do?');
      var D2 = duel(sc, 'stranger', 'The rival', 'One sale only');
      D2.face(1, 'Suspicious');
      var whyHost = h('div'); 
      var sayN = h('p', 'cg-say'); sc.appendChild(sayN);
      var acts = h('div', 'cg-acts'); sc.appendChild(acts);
      sc.insertBefore(whyHost, sayN);
      var pk = picks(acts, async function (mv) {
        pk.lock(true, mv);
        hint.textContent = '';
        try {
          await D2.tag(0, mv);
          D2.face(0, 'Suspicious');
          D2.tag(1, 'Q');
          await wait(900);
          await D2.tag(1, 'C');
          await wait(250);
          var p = PAY[mv + 'C'];
          D2.face(0, faceFor(p[0])); D2.face(1, faceFor(p[1]) === 'SmileBig' ? 'Cheeky' : 'Tired');
          D2.add(0, p[0]); await D2.add(1, p[1]);
          setSay(sayN, mv === 'K' ? 'He pumped. <em>You got $300, he got $1,200.</em>' : 'You both pumped. <em>$600 each,</em> less than the $900 deal.');
          await wait(500);
                    actionBtn(acts, 'Why did he pump?', function () { acts.innerHTML = ''; acts.style.display = 'none'; why(mv).catch(swallow); }).focus({ preventScroll: true });
        } catch (e) { swallow(e); }
      });
      ready(false, 'Next', 'Make your choice.');
      async function why() {
        var box = h('div', 'cg-why');
        box.innerHTML = '<h3>Your rival&rsquo;s side of the table</h3>';
        var rows = [['If you keep the quota', 900, 1200], ['If you pump extra', 300, 600]].map(function (r) {
          var row = h('div', 'cg-wrow');
          row.innerHTML = '<b>' + r[0] + '</b>' +
            '<div class="cg-wcell"><small>He keeps</small><span>' + money(r[1]) + '</span></div>' +
            '<div class="cg-wcell"><small>He pumps</small><span>' + money(r[2]) + '</span><em>More</em></div>';
          box.appendChild(row);
          return row;
        });
        whyHost.appendChild(box);
        D2.st.style.display = 'none';
        sayN.innerHTML = '';
        anim(box, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease-out' });
        await wait(800);
        rows[0].querySelectorAll('.cg-wcell')[1].classList.add('cg-best');
        await wait(900);
        rows[1].querySelectorAll('.cg-wcell')[1].classList.add('cg-best');
        await wait(600);
        setSay(sayN, 'Pumping pays more <em>whatever you do</em>. That makes it a dominant strategy, for him and for you. So both pump, and both get $600 instead of $900.');
        sayN.style.minHeight = '0';
        ready(true);
      }
    }

    /* ---------- 3. month after month ---------- */
    function sMonths(sc) {
      heading(sc, 'Month after month', 'Now the deal runs month after month.', 'Nobody knows which month will be the last. You will face three rivals, one at a time. Each has a habit. Can you work it out?');
      var M = state.months = { r: 0, t: 0, you: [], them: [], totals: [] };
      var D2 = duel(sc, RIVALS[0].key, 'Rival 1 of 3', 'Habit unknown');
      D2.set(0, 0); D2.set(1, 0);
      D2.mid.innerHTML = '<b>Month</b><span>1</span>';
      var hist = h('div', 'cg-hist'); sc.appendChild(hist);
      var acts = h('div', 'cg-acts'); sc.appendChild(acts);
      var pk = picks(acts, play);
      ready(false, 'Next', 'Play out each rival.');
      drawHist();

      function drawHist() {
        var html = M.you.length ? '<b>You<br>Rival</b>' : '';
        for (var i = 0; i < M.you.length; i++) html += '<span class="cg-hcol"><i class="cg-' + M.you[i] + '"></i><i class="cg-' + M.them[i] + '"></i></span>';
        hist.innerHTML = html;
        hist.setAttribute('aria-label', 'History so far');
      }
      async function play(mv) {
        var rv = RIVALS[M.r];
        pk.lock(true, mv);
        try {
          var them = decide(rv.key, M.you, M.t, false);
          D2.tag(0, null); D2.tag(1, null);
          await wait(120);
          D2.tag(0, mv); await wait(160); await D2.tag(1, them);
          var p = PAY[mv + them];
          M.you.push(mv); M.them.push(them);
          drawHist();
          D2.face(0, faceFor(p[0])); D2.face(1, faceFor(p[1]));
          D2.add(0, p[0]); D2.add(1, p[1]);
          say('Month ' + (M.t + 1) + '. You ' + MOVE[mv].toLowerCase().replace('keeps', 'keep').replace('pumps', 'pump') + ', the rival ' + MOVE[them].toLowerCase() + '. You earn ' + money(p[0]) + '.');
          M.t++;
          await wait(850);
          if (M.t >= rv.months) { await reveal(); return; }
          D2.mid.querySelector('span').textContent = M.t + 1;
          pk.lock(false); pk.focus();
        } catch (e) { swallow(e); }
      }
      async function reveal() {
        var rv = RIVALS[M.r], L = LOOK[rv.key];
        M.totals.push({ key: rv.key, you: D2.val[0], them: D2.val[1], months: rv.months });
        var cover = h('div', 'cg-cover');
        var card = h('div', 'cg-reveal');
        card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'That was ' + L.name);
        card.appendChild(avatar(rv.key, 84, rv.key === 'gusher' ? 'Cheeky' : 'Smile')).classList.add('cg-av');
        card.appendChild(h('small', null, 'Ended after ' + rv.months + ' months'));
        card.appendChild(h('h3', null, 'That was ' + L.name + '.'));
        card.appendChild(h('p', null, L.blurb));
        card.appendChild(h('div', 'cg-score', '<span>You<b>' + money(D2.val[0]) + '</b></span><span style="text-align:right">' + L.name + '<b>' + money(D2.val[1]) + '</b></span>'));
        var last = M.r === RIVALS.length - 1;
        var b = h('button', 'cg-btn', last ? 'See how you did' : 'Meet rival ' + (M.r + 2)); b.type = 'button';
        card.appendChild(b);
        cover.appendChild(card);
        D2.st.appendChild(cover);
        var need = card.offsetHeight + 24;
        if (need > D2.st.offsetHeight) D2.st.style.height = need + 'px';
        D2.name(L.name, L.habit);
        pk.row.style.visibility = 'hidden';
        anim(cover, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
        anim(card, [{ opacity: 0, transform: 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
        say('That was ' + L.name + '. ' + L.blurb);
        b.focus({ preventScroll: true });
        b.addEventListener('click', function () {
          if (last) { summary(); return; }
          M.r++; M.t = 0; M.you = []; M.them = [];
          cover.remove(); pk.row.style.visibility = ''; D2.st.style.height = '';
          D2.tag(0, null); D2.tag(1, null);
          D2.swap(RIVALS[M.r].key, 'Calm'); D2.face(0, 'Calm');
          D2.name('Rival ' + (M.r + 1) + ' of 3', 'Habit unknown');
          D2.set(0, 0); D2.set(1, 0);
          D2.mid.querySelector('span').textContent = 1;
          drawHist();
          pk.lock(false); pk.focus();
        });
      }
      function summary() {
        sc.innerHTML = '';
        heading(sc, 'Month after month', 'How you did', null);
        var rows = h('div', 'cg-rows');
        M.totals.forEach(function (t) {
          var L = LOOK[t.key];
          var r = h('div', 'cg-row');
          r.appendChild(avatar(t.key, 56, t.you >= t.them ? 'Smile' : 'Cheeky'));
          r.appendChild(h('div', null, '<b>' + L.name + '</b><small>' + L.habit + '</small>'));
          r.appendChild(h('div', 'cg-tot', money(t.you) + '<small>' + money(t.you / t.months) + ' a month</small>'));
          rows.appendChild(r);
        });
        sc.appendChild(rows);
        rows.childNodes.forEach(function (r, i) { anim(r, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 120, easing: 'ease-out' }); });
        var p = h('p', 'cg-say');
        p.style.minHeight = '0';
        p.innerHTML = 'Against Echo and Grim, keeping the quota pays <em>$900 a month</em>, because cheating gets punished next month. Against Gusher, nothing earns more than $600. The threat of punishment is what holds a cartel together.';
        sc.appendChild(p);
        say(p.textContent);
        ready(true);
        var hh = sc.querySelector('.cg-h'); if (hh) hh.focus({ preventScroll: true });
      }
    }

    /* ---------- 4. the market ---------- */
    function sMarket(sc) {
      heading(sc, 'The market decides', 'Twenty producers, four habits.', 'Each year everyone trades with everyone for about ten months. The four who earn least go bust. The four who earn most get copied.');
      var box = h('div', 'cg-mkt'); sc.appendChild(box);
      var top = h('div', 'cg-mtop'); box.appendChild(top);
      var legend = h('div', 'cg-legend'); top.appendChild(legend);
      var meter = h('div', 'cg-meter', '<small>Average profit</small><b>&nbsp;</b>'); top.appendChild(meter);
      var meterB = meter.querySelector('b');
      var grid = h('div', 'cg-grid'); box.appendChild(grid);
      var ctrl = h('div', 'cg-ctrl'); sc.appendChild(ctrl);
      var segWrap = h('div'); ctrl.appendChild(segWrap);
      segWrap.appendChild(h('span', 'cg-seg-l', 'When does the deal end?'));
      var seg = h('div', 'cg-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'When does the deal end?');
      var known = false;
      var sB = [h('button', null, 'Nobody knows'), h('button', null, 'Everyone knows')];
      sB.forEach(function (b, i) {
        b.type = 'button'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () {
          if (running) return;
          known = i === 1;
          sB.forEach(function (x, j) { x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
          note.textContent = known ? 'If everyone knows the last month, cheating then goes unpunished. So the month before becomes the last one that matters, and the deal unravels all the way back to month one.' : '';
          reset();
        });
        seg.appendChild(b);
      });
      segWrap.appendChild(seg);
      var runB = h('button', 'cg-btn', 'Run the market'); runB.type = 'button'; ctrl.appendChild(runB);
      var note = h('p', 'cg-note'); sc.appendChild(note);
      var sayN = h('p', 'cg-say'); sayN.style.minHeight = '0'; sc.appendChild(sayN);
      ready(false, 'Next', 'Run the market, then try the other setting.');

      var START = { echo: 4, grim: 4, sunny: 8, gusher: 4 };
      var N = 10, pop = [], running = false, tries = { a: false, b: false }, idc = 0;
      var legendEls = {};
      ORDER.forEach(function (k) {
        var s = h('span'); s.appendChild(avatar(k, 30, 'Calm'));
        s.appendChild(h('span', null, LOOK[k].name)); var em = h('em'); s.appendChild(em);
        legend.appendChild(s); legendEls[k] = { el: s, em: em };
      });

      function geo() {
        var w = grid.clientWidth || 300;
        var cols = w < 480 ? 5 : 10;
        var gap = w < 480 ? 8 : 10;
        var size = Math.floor((w - gap * (cols - 1)) / cols);
        return { cols: cols, gap: gap, size: size, rows: Math.ceil(20 / cols) };
      }
      function layout() {
        var g = geo();
        grid.style.height = (g.rows * g.size + (g.rows - 1) * g.gap) + 'px';
        pop.sort(function (a, b) { return ORDER.indexOf(a.k) - ORDER.indexOf(b.k) || a.id - b.id; });
        pop.forEach(function (p, i) {
          var x = (i % g.cols) * (g.size + g.gap), y = Math.floor(i / g.cols) * (g.size + g.gap);
          p.el.style.width = p.el.style.height = g.size + 'px';
          p.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        });
        var cnt = counts();
        ORDER.forEach(function (k) { legendEls[k].em.textContent = cnt[k] || 0; legendEls[k].el.classList.toggle('cg-gone', !cnt[k]); });
      }
      function counts() { var c = {}; pop.forEach(function (p) { c[p.k] = (c[p.k] || 0) + 1; }); return c; }
      function mk(k, face) {
        var el = h('div', 'cg-tok'); var a = avatar(k, 0, face || 'Calm'); el.appendChild(a);
        el.setAttribute('aria-hidden', 'true');
        grid.appendChild(el);
        return { k: k, id: idc++, el: el, svg: a._svg };
      }
      function reset() {
        grid.innerHTML = ''; pop = [];
        ORDER.forEach(function (k) { for (var i = 0; i < START[k]; i++) pop.push(mk(k)); });
        // place without animating
        pop.forEach(function (p) { p.el.style.transition = 'none'; });
        layout();
        void grid.offsetWidth;
        pop.forEach(function (p) { p.el.style.transition = ''; });
        meterB.innerHTML = '&nbsp;'; meterB.style.color = '';
        meter.querySelector('small').textContent = 'Average profit';
        sayN.innerHTML = '';
        runB.textContent = 'Run the market';
      }
      function year() {
        var sc2 = pop.map(function () { return 0; }), months = 0, earned = 0;
        for (var i = 0; i < pop.length; i++) for (var j = i + 1; j < pop.length; j++) {
          var ha = [], hb = [];
          for (var t = 0; t < N; t++) {
            var x = decide(pop[i].k, hb, t, known), y = decide(pop[j].k, ha, t, known);
            ha.push(x); hb.push(y);
            var pp = PAY[x + y]; sc2[i] += pp[0]; sc2[j] += pp[1]; earned += pp[0] + pp[1]; months += 2;
          }
        }
        return { score: sc2, avg: earned / months };
      }
      function showAvg(v) {
        meterB.innerHTML = money(v) + ' <span>a month</span>';
        meterB.style.color = v >= 880 ? 'var(--cg-green)' : v <= 620 ? 'var(--cg-red)' : 'var(--cg-ink)';
      }
      async function run() {
        if (running) return;
        running = true; runB.disabled = true; sB.forEach(function (b) { b.disabled = true; });
        reset();
        sayN.innerHTML = '';
        var lastAvg = null;
        try {
          for (var y = 1; y <= 9; y++) {
            var r = year();
            meter.querySelector('small').textContent = 'Year ' + y + ' \u00b7 average profit';
            var from = lastAvg == null ? r.avg : lastAvg;
            tween(500, function (p) { showAvg(from + (r.avg - from) * p); });
            lastAvg = r.avg;
            var idx = pop.map(function (_, i) { return i; }).sort(function (a, b) { return r.score[a] - r.score[b] || pop[a].id - pop[b].id; });
            var lo = r.score[idx[0]], hi = r.score[idx[idx.length - 1]];
            var cnt = counts();
            var settled = lo === hi || (Object.keys(cnt).length === 1);
            /* faces show how the year went */
            pop.forEach(function (p, i) {
              var s = r.score[i];
              setFace(p.svg, settled ? (r.avg >= 880 ? 'Smile' : 'Tired') : s === hi ? 'SmileBig' : idx.indexOf(i) < 4 ? 'Concerned' : (r.avg < 700 ? 'Tired' : 'Calm'), false);
            });
            if (settled) break;
            await wait(900);
            var losers = idx.slice(0, 4).map(function (i) { return pop[i]; });
            var winners = idx.slice(-4).map(function (i) { return pop[i]; });
            losers.forEach(function (p) { setFace(p.svg, 'ConcernedFear', false); });
            await wait(250);
            await Promise.all(losers.map(function (p) {
              return anim(p.el.firstChild, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.4) translateY(30%)' }], { duration: 380, easing: 'ease-in' });
            }));
            losers.forEach(function (p) { p.el.remove(); pop.splice(pop.indexOf(p), 1); });
            var born = winners.map(function (w) { var n = mk(w.k, 'SmileBig'); n.el.style.transition = 'none'; n.el.firstChild.style.opacity = 0; return n; });
            pop = pop.concat(born);
            layout();
            born.forEach(function (n) { void n.el.offsetWidth; n.el.style.transition = ''; });
            await wait(250);
            born.forEach(function (n, i) {
              anim(n.el.firstChild, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, delay: i * 50, easing: 'cubic-bezier(.34,1.56,.64,1)' });
            });
            await wait(700);
          }
          var c2 = counts();
          if (!known) {
            sayN.innerHTML = 'Gusher feasts on Sunny at first, then runs out of easy marks. Echo and Grim, who punish cheats, take over. <em>The cartel holds at $900 a month.</em>';
            tries.a = true;
          } else {
            sayN.innerHTML = 'Everyone pumps from month one. Sunny is wiped out and nobody is better off. <em>The cartel is dead at $600 a month.</em>';
            tries.b = true;
          }
          say(sayN.textContent);
          anim(sayN, [{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
          runB.textContent = 'Run it again';
          if (tries.a && tries.b) ready(true);
          else hint.textContent = tries.a ? 'Now try "Everyone knows".' : 'Now try "Nobody knows".';
          void c2;
        } catch (e) { swallow(e); }
        running = false; runB.disabled = false; sB.forEach(function (b) { b.disabled = false; });
      }
      runB.addEventListener('click', run);
      requestAnimationFrame(reset);
      var ro = window.ResizeObserver ? new ResizeObserver(function () { if (pop.length) layout(); }) : null;
      if (ro) ro.observe(grid);
    }

    /* ---------- 5. wrap ---------- */
    function sWrap(sc) {
      heading(sc, 'What you saw', 'Three ideas from Weeks 9 and 10', null);
      var T = [
        ['stranger', 'Cheeky', 'Meet once and cheating wins', 'Pumping extra pays more whatever the rival does. It is a dominant strategy, so a one time deal falls apart.'],
        ['grim', 'Serious', 'Meet again and again, and the deal can hold', 'When rivals punish cheating next month, keeping the quota earns more over time than one quick grab.'],
        ['gusher', 'Tired', 'A known last month breaks it', 'If everyone knows when it ends, nobody can be punished for cheating at the end. The deal unravels back to the start, just like the one night game.']
      ];
      var rows = h('div', 'cg-take');
      T.forEach(function (t, i) {
        var r = h('div', 'cg-row');
        r.appendChild(avatar(t[0], 64, t[1]));
        r.appendChild(h('div', null, '<b>' + t[2] + '</b><small>' + t[3] + '</small>'));
        rows.appendChild(r);
        anim(r, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 100 + i * 140, easing: 'ease-out' });
      });
      sc.appendChild(rows);
      var p = h('p', 'cg-note', 'Payoffs are the OPEC example from Week 9: $900 each if both keep the quota, $1,200 and $300 if one cheats, $600 each if both do.');
      p.style.marginTop = '16px';
      sc.appendChild(p);
      ready(true, 'Play again');
    }

    go(Math.max(0, Math.min(SCENES.length - 1, opts.start | 0)), true);
  }

  window.CartelGame = { mount: mount };
})();
