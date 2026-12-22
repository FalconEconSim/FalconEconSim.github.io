# Week 6 on the kit: notes

Preview page: `lab/predict/week6/index.html`; live page `week6-viz.html`. This folder (`assets/predict/week6/`) holds models.js, figs.js, verify.js. Topic: Cost Theory. Engine: `../kit/` (README there), not edited. Economics:
`models.js`. Figures: `figs.js`. Checks: `node assets/predict/week6/verify.js` (20,000 draws for 6.1,
6.5, 6.8, 6.10; 5,000 for 6.2 and 6.6, which brute-force over grids; float tolerance 1e-6; all pass).
The interaction suite and screenshot scripts live in the scratchpad (`wk6/interact.js`, `snap.js`,
`guess.js`), not in the repo.

## Textbook alignment (Dec 21, 2026)

Re-based on the final Chapter 6, "Production Costs". Notation: wage w, rental rate r (the model param was v), isocost level C, STC/ATC/AVC/AFC/SMC, LTC/LAC/LMC (no SRAC/LRAC). 6.1, 6.2, 6.8 use Maria (q = √(KL), w = 4, r = 1, costs in hundreds of dollars; non-square frames so the C = 16 line and K = 24 fit). 6.2 Explore offers Chapter 5's q = 2K + L and q = min(K, 2L). 6.5 is the benchmark firm; random rounds use TFC = 2q^3 - 4q^2 for q* in {3, 3.5, 4, 4.5, 5}, at least one unit apart. 6.6 draws the smooth LAC (the chain can build any size), reveal marks each touch and each plant's own minimum, Explore toggles the bakery and Maria's flat case (ATC = K̄/q + 4q/K̄, LAC $4); random rounds also use Q17 and CYU 6.8 with illustrative plants ATC = LAC + 4a(q - s)^2. 6.10 presets are long-run curves only (Example 6.9 default, Q17, CYU 6.8, flat, rising): the F/q presets that shaded a falling short-run ATC as "economies of scale" are gone. The decisions below describe the earlier version where they differ. The film fig66 still shows the old flat $9.80 LRAC (w 4, capital 6) and is listed for a re-render.

## Per figure: the question and how it is answered on the graph

| Fig | Question | Input | Default answer |
| --- | --- | --- | --- |
| 6.1 | What is the cheapest way to make 400 meals (q = 4)? (w = 4, r = 1, hundreds of dollars) | slide a point along the isoquant | A = (2, 8), C = 16 ($1,600); B = (4, 4) costs 20 (Example 6.2, 6.3, Fig 6.2b) |
| 6.2 | What is the cheapest way to make q = 4, and what does it cost? | tap the bundle in the top panel, then drag the cost point in the bottom panel | (2, 8) at 16; reveal builds TC = 4q through (4, 16) at 32 and (6, 24) at 48 (Fig 6.3) |
| 6.5 | Benchmark firm STC = TFC + 10q - 4q^2 + q^3; TFC rises from $64 to $150. Where is the new minimum of ATC? | tap the point, drag to adjust | q = 5, ATC $45 (was q = 4, $26; min AVC $6 at q = 2 never moves) (Fig 6.4) |
| 6.6 (film) | The firm can build a plant of any size; four are drawn. Draw LAC. | draw the curve freehand | bakery chain LAC = 0.25q^2 - 4q + 25, plants touching at 3, 4, 8, 12, ATC_s = LAC(q) + (q - s)^2; q* = 8, $9 (Fig 6.6, Table 6.1) |
| 6.8 | The wage rises from 4 to 9. Cheapest way to make the same 400 meals, and its cost? | slide the bundle along the isoquant, then drag the new isocost's K-axis end | (2, 8) at 16 -> (4/3, 12) at 24, K/L 4 -> 9, TC 4q -> 6q (CYU 6.4) |
| 6.10 | Where is this firm's efficient scale? (LAC = 0.25q^2 - 4q + 25) | slide a point along LAC | q* = 8, LAC $9 = LMC (Example 6.9) |

Rule 4 (read-off figures become explore-first): none in week 6. Every question asks for a
prediction (a tangency, a shifted minimum, an envelope, a new tangency after a price change, a
minimum), not for a value read off a curve.

Shared helpers in figs.js: `isoPullLine(o)` (the pull for 6.1, 6.2, 6.8; range, start and step from
`W6.isoPull` in models.js, which verify.js checks for every random round: the range brackets TC*, the
start is above TC* on the dollar grid, every level in range still crosses the frame), `busy` (week 2's),
`costQ`, `m2` (fixed 2-decimal dollars so tags do not jitter).

Live page (`week6-viz.html`): built by `lab/predict/tools/build-live.js` from the classic page (tag
`classic-site-2026-11-07`), every figure section mapped, no ids kept (nothing in the repo links to
`week6-viz.html#...` beyond the section ids, which stay). Exact command:

```
node lab/predict/tools/build-live.js 6 sec-6-1=f61 sec-6-2=f62 sec-6-5=f65 sec-6-6=f66 sec-6-8=f68 sec-6-10=f610 \
  --edits lab/predict/week6/live-edits.json
```

No `--lede`: the classic week 6 header has no lede paragraph, so the lede is added by the first edit
(after the byline). The edits (`lab/predict/week6/live-edits.json`) rewrite the six intros that named
the old sliders, buttons, dropdown and toggles ("Show Optimal Bundle", "Step through", "Use the wage
slider below", "Toggle Show Marginal Cost"...), remove the empty 6.1 step-by-step box and the two empty
6.2 canvases that sat in the prose, give 6.6 back its "Fig 6.6" heading (the classic heading sat outside
the prose, so the builder dropped it with the stray headers), turn "the animation above" into "below"
(the film now follows the prose), and drop the CSS rules those removals left dead (the builder prunes
CSS before it applies edits). The 6.6 film keeps the site's player. 102 KB -> 15 KB.

Checks this round: verify.js passes (20,000 draws; new pull checks); loadcheck on the live and the
preview page (zero console errors, no failed requests, no overflow at 1440 and 390); livecheck with the
keyboard check pointed at 6.1 (rail anchors, nav drawer, ask widget, keyboard tag, touch swipe scroll,
every figure's skip / explore / new round at 1440 and 390; its one complaint, "f62 not exploring after
skip", is its 4.5 s wait against 6.2's 4.9 s reveal: 6.2 is in Explore a moment later); screenshot
rounds at 1440 and 390 (hover, drag tags, pulls, reveals, explore, page top, film section) on the
preview and the live page; keyboard only on 6.1, 6.2 and 6.8 (Space to the knob, arrows change TC,
Space back, step flow to Reveal).

## Known limits
- 6.2: the kit's hover guides run to the frame's bottom and left edge, so in the top panel the vertical
  guide continues through the gap and the cost panel (a kit limit for stacked frames).
- 6.6 is a drawing: the score measures closeness to the envelope, not the shape words; a smooth curve
  through the minima loses only the bumps and the tail.
- 6.2's shared x scale means the top panel's L and the bottom panel's q line up only by coincidence
  (they do when w = v); the stacked layout is about the mapping bundle -> cost, not a shared axis.
- Labels are placed by the kit's deterministic heuristic; with rare draws a tag can sit a little away
  from its point, mostly on phones.

## Kit-fix round (Nov 2026, after the switchover)

The live page was rebuilt with the command above after the builder change; its `.fig-hd` headings are now section headings (`§ N.M` + h2), as in weeks 2, 3 and 12, so the figure number no longer shows twice (the kit prints "Figure N.M"). live-edits.json lost the 6.6 heading edit and the three CSS edits (`.two-col`, `.v61-steps`, `canvas`): the builder prunes CSS again after the edits. 6.2 hover guides stop at the hovered panel's axes (`hover.guides`), which removes the first known limit.

## Renumbering to the chapter's order (Dec 21, 2026)

Site figures are now numbered 6.1, 6.2, ... in the order they appear on the page, and the page follows the chapter's section order (sections moved: sec-6-1, sec-6-2, sec-6-8, sec-6-5, sec-6-6, sec-6-10). Figure numbers earlier in this file are the old ones. Keys (`fNN`), section ids, film files and feedback labels did not change: `num` in figs.js is display only. The new `book` field names the matching textbook figure, table or example; the kit prints it under the figure number (`.fig-book`), and "Ask about this figure" passes it to the course AI.

| Old | New | Key | Section | Textbook |
| --- | --- | --- | --- | --- |
| 6.1 | 6.1 | f61 | sec-6-1 | Textbook Fig 6.2b, Examples 6.2 and 6.3 |
| 6.2 | 6.2 | f62 | sec-6-2 | Textbook Fig 6.3, Example 6.4 |
| 6.8 | 6.3 | f68 | sec-6-8 | Textbook Check Your Understanding 6.4 |
| 6.5 | 6.4 | f65 | sec-6-5 | Textbook Fig 6.4 |
| 6.6 | 6.5 | f66 | sec-6-6 | Textbook Figs 6.5 and 6.6, Table 6.1 |
| 6.10 | 6.6 | f610 | sec-6-10 | Textbook Example 6.9 |

The renumbering is a block of edits at the end of `lab/predict/week6/live-edits.json`, so this command rebuilds the live page exactly as it is:

```
node lab/predict/tools/build-live.js 6 sec-6-1=f61 sec-6-2=f62 sec-6-5=f65 sec-6-6=f66 sec-6-8=f68 sec-6-10=f610 \
  --edits lab/predict/week6/live-edits.json
```
