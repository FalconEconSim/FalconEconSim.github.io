# Week 8 on the kit: notes

Preview page: `lab/predict/week8/index.html`; live page `week8-viz.html`. This folder (`assets/predict/week8/`) holds models.js, figs.js, verify.js. Topic: Welfare, Monopoly, and Price Discrimination (textbook Chapter 8). Engine: `../kit/` (README there), unchanged.
Economics: `models.js`. Figures: `figs.js`. Checks: `node assets/predict/week8/verify.js` (20,000 draws per
figure, 5,000 for 8.8 whose brute-force block search is slow; all pass, float tolerance 1e-6 unless a grid
sets it). Interaction suite and screenshot scripts live in the scratchpad (`wk8/interact.js`, `snap.js`,
`sheet.js`), not in the repo.

The live page lists 8.1, 8.2, 8.3, 8.4, 8.5, 8.7, 8.8, 8.9 (there is no 8.6 on the page). Same order and numbering
here. The site numbers are the course's own, not the chapter's: site 8.1 is textbook Figures 8.1 and 8.2, 8.2 is
Figure 8.7, 8.3 is Figures 8.3 and 8.4, 8.4 is Figures 8.5 and 8.6, 8.5 is Table 8.2, 8.7 is Figure 8.8, 8.9 is
Figures 8.9 and 8.10. Textbook Figure 8.6 is the monopoly benchmark (MR = MC at 3, $7), not the PPD diagram.
The old 8.10 (natural monopoly regulation) and 8.11 (two-tier pricing) left this week in Dec 2026: see the
textbook alignment section at the end.

## Per figure: the question and how it is answered on the graph

| Fig | Question | Input | Default answer |
| --- | --- | --- | --- |
| 8.1 | The price is held at $9 (Example 8.2's floor). How many units actually change hands? | slide a vertical line along the price line | P = 12 - Q, P = 2 + Q: buyers want 3, sellers offer 7, 3 trade; CS $4.50, PS $16.50, DWL $4 |
| 8.2 | Output held at Q = 3: split what consumers lose into transfer and DWL | drag the top of the plum rectangle (price), then the far corner of the plum triangle along MC | P $7, transfer $9, DWL ends at Q* = 6, DWL $4.50 (Fig 8.7) |
| 8.3 | World price $10, add a $2 tariff: where do price, production, consumption go? | drag the domestic price line, then both ends of the import gap | P = 30 - Q, P = 6 + 0.5Q: P_R $12, Q_s 12, Q_d 18, imports 6; a $20, b $4, c $12, d $2 (Fig 8.4, Table 8.1) |
| 8.4 (film) | Draw MR, set MR = MC, read the price | drag MR's end on the quantity axis, then Q along MC, then the price on the price axis | MC = $4: MR = 0 at 5, Q_M 3, P_M $7, profit $9 (Ex 8.5); Explore shows Fig 8.5's gain and loss |
| 8.5 | A monopolist takes over; without MR, find the price with the biggest profit rectangle | slide a point along demand; the plum rectangle (P - MC) x Q follows (no numbers shown) | $7: CS $4.50 + profit $9 + DWL $4.50 = $18 (Table 8.2) |
| 8.7 | With perfect price discrimination, how far down demand does it sell? | slide a point along demand from the one-price point | Q 6, last unit at $4, profit $18, CS 0, DWL 0 (Fig 8.8) |
| 8.8 | Three price blocks: where should each block end? (beyond the chapter) | slide three points along demand; plum staircase follows | ends 1.5, 3, 4.5 (prices $8.50, $7, $5.50), profit $13.50, CS $3.38, DWL $1.13 |
| 8.9 | Price group 1 and group 2 separately | slide a point on each demand (both start at the uniform price $43.33) | P_1 $60 (Q 40), P_2 $35 (Q 30), profit $2,050 vs $1,633.33; TS $3,075 vs $3,283.33 (Table 8.3) |

Explore per figure: 8.1 drag the trade point up and down (or a price stepper), buyer and seller amounts
stay marked; 8.2 drag the restriction along demand (the triangle overtakes the rectangle below Q*/3);
8.3 P_W and tariff steppers, readout shows gains from trade vs autarky and the tariff decomposition
(prohibitive tariffs handled as on the live page); 8.4 a and MC steppers plus the "read price from MR"
mistake toggle; 8.5 competition / monopoly toggle, MC and a steppers; 8.7 competitive / uniform /
perfect PD toggle, MC and a steppers; 8.8 number of blocks 1 to 10 with DWL = TS/(n+1)^2; 8.9 separate /
uniform toggle and MC stepper (readout includes total surplus). 8.4 also has a "One more unit" toggle
(gain and loss of going from Q_M to Q_M + 1, textbook Fig 8.5).

Scoring: 8.1 error over Q* (full within 3%, zero at 35%: answering Q* scores at most 31, the long side 0).
8.2 half price, half corner. 8.3 price 40, production 30, consumption 30, each scaled by the tariff
(ignoring the tariff scores under 45). 8.4 MR end 25, Q 40, P 35 (a price read off MR loses the price
part). 8.5 / 8.7 / 8.11 one point each, scaled by the relevant price range. 8.8 mean distance of the
sorted block ends from the answer over Q*. 8.9 the two prices equally. 8.10 monopoly 40, break-even 60.

## Decisions to know about
- First rounds that differ from the live default, because the live default is not a question:
  8.1 the live price slider starts at P* = $12 (nothing to find), so the price is held at $15 (a floor);
  the curves are the live a = 20, b = 4. 8.3 the live tariff starts at $0, so the first round adds $2
  (P_W stays $6). 8.8 the live tier slider starts at n = 1 (the plain monopoly of 8.4), so the first
  round asks for 3 blocks; n = 1 is in Explore and checked by verify.js. 8.11 the handle starts at the
  live P_A = $9 and the question is the live "Find min P_A for break-even" button.
- 8.3 is one panel instead of the live page's four (autarky, free trade, free trade, tariff): the
  question is Part B; Part A's gains from trade are in the Explore readout. The frame is zoomed on the
  trade band, so the top of demand can sit above the frame. Notation P_t as on the live page (the
  textbook writes P_R).
- 8.4 adds a first step (draw MR) before the live page's two steps; MR is hidden until the reveal.
  The Q handle starts at the competitive quantity and the price handle starts on MC, so the classic
  "read P off MR" answer must be actively left in place to be scored, and the verdict names it.
- 8.5 asks the comparator question without MR: the profit rectangle (P - MC) x Q under demand. MR is
  drawn in during the reveal to show it lands on the same price. The live page's competitive state
  shows as the faint blue triangle and in Explore.
- 8.7 the uniform-monopoly picture is shown faded as the "before"; the reveal fills the triangle with
  24 slivers, each priced at its buyers' willingness to pay.
- 8.8 block ends are equally spaced at i Q*/(n+1) (the live page's schedule, each block priced at its
  last unit's WTP); verify.js finds them by brute-force coordinate search from a bad start. Random
  rounds choose n in 2..4 and a demand where the answers sit on the 0.25 handle grid. The handles move
  freely and re-sort on release, so blocks never need untangling. The Spotify static illustration is
  left out (no question in it).
- 8.9 both markets are drawn on one set of axes (the live page uses two panels): business blue,
  leisure green, MR dashed in each market's color. Random rounds keep business at least $20 higher
  in intercept, both markets served, the uniform price serving both, and both answers at least 20% of
  each market's markup range away from the shared start.
- 8.10 MC is green dashed and AC orange, as on the live page (elsewhere MC is orange as in the fig84
  film). Random rounds draw demand, MC and the fixed cost with 4F/(a - c)^2 in [0.56, 0.85] so that
  monopoly profit is positive, the P = AC root exists, and P = MC as the break-even guess scores low.
- 8.11 the frame is zoomed on the low prices (the top of demand sits above it). Random rounds vary
  demand, F, MC and P_R (P_R from MC to MC + 4) with a real cross-subsidy (P_R below AC(Q_R)), the
  answer above P_R + 1.5, and a profitable start.
- Colors: CS blue, profit / transfer / PS gold, DWL red, tariff revenue slate, as in the live page's
  welfare convention; MC orange and MR purple as in the fig84 film.

## Rounds
1. Built all ten. Screens at 1440 and 390 (question, guessing, revealed, explore, new draw).
   Found: 8.3 and 8.11 action squeezed into a thin band of a tall price axis, unreadable at 390;
   8.9 crowded at 390 with elasticity tags drifting from their points; 8.4's starting plum MR sat on top
   of demand (looked like a purple demand curve); demand-curve names collided with the x-value tags in
   8.5 / 8.7; 8.1's price tag overlapped the CS label.
2. Zoomed 8.3 (frame fitted to the import band, taller phone aspect) and 8.11 (frame fitted to the
   tiers); 8.9 taller on phones, price tags pinned beside their points, elasticities moved to the
   verdict; MR starts at 0.8a; demand names moved up the line; 8.1 price tag at the right end, and
   buyers' / sellers' amounts stay marked in Explore. verify.js gained frame-fit checks for the zooms.
3. Interaction suite (mouse to the exact answers, 6 rounds per figure, every explore button and handle
   including drags out of the frame, keyboard only, CDP touch at 390 with scroll checks, NaN scans):
   mouse scores 100 on all 60 rounds, touch 100 on all 20 with no page scroll during handle drags and
   swipes on empty plot area scrolling normally, keyboard completes every figure, no NaN text, no
   console errors, no horizontal overflow at 1440 or 390. Fixed along the way: 8.8's neighbour-fenced
   handles made the natural left-to-right drag impossible (the first point could not pass the
   second), so the fences were replaced by re-sorting on release. Phone screens of 8.1 showed the
   "buyers want" and "sellers offer" tags overprinting each other; they now sit on fixed sides of
   their points (short side left), and the price line counts as an obstacle for labels.
4. Motion check without reduced motion (8.4, 8.7, 8.8, 8.11): MR draws in, Q then P land in order,
   the PPD slivers fill left to right, block steps appear one by one.

## Switchover round (Nov 2026): Naveen's rules and the live page

Week 8 follows the week 2 pilot (lab/predict/SWITCHOVER.md). Week 8 has no multi-panel frames (8.3 and
8.9 were already single-panel), so no figure needed `coords: false` or a frame-to-panel tag mapping.
Two shared helpers in figs.js: `onDem(...)` handles now carry a live tag "Q = 6.0, P = $4.00" at the
grid's precision (fixed cents, so no jitter), and `isoPull(...)` builds a `Kit.pull` iso-profit curve
P = MC + (L + F)/Q from `model.pull(p)` in models.js (range, start, grid; verify.js checks them). Static
plum labels that repeat a dragged number hide while that handle's tag shows (`busy(f, id)`, as week 2).

| Fig | Rule 1: live tag while moving | Rule 2: hover readout | Rule 3: pullable curve | Rule 4 |
| --- | --- | --- | --- | --- |
| 8.1 | the trade line: "Q = 5.0" (the plum "Q =" axis label hides while it shows); Explore price grip: "P = $15.00 / 5.00 units trade" | "worth $15.00, cost $9.00": demand and supply heights at Q (the unit's surplus), **always** (it does not say which side is short) | no tangency | no: the question is the short side, not a reading |
| 8.2 | price grip "P = $6.00" (plum price label hides), corner grip "Q = 8.0"; Explore point on demand: "Q = 4.00, P = $6.00 / transfer $16.00, DWL $8.00" | "worth $X, MC $c", **Explore only** (at the held Q the worth is the asked price) | no | no |
| 8.3 | price line "P = $8.00"; gap ends "production Q_s = 4.0", "consumption Q_d = 12.0" (their axis numbers hide while moving) | "Q_d, Q_s" at the price under the pointer, **Explore only** (at P_W + t it is the answer) | no | no |
| 8.4 | MR end "MR = 0 at Q = 5.00", Q on MC "Q = 4.00", price grip "P = $6.00" (the plum Q and price labels hide while moving) | "MR $X, profit $Y" at quantity Q, **Explore only** | not added: the question teaches the MR = MC route (and the film shows it); an iso-profit curve would skip the lesson. 8.5 asks the same optimum without MR and has the pull | no |
| 8.5 | point on demand "Q = 7.0, P = $3.00" at the start (plum price label hides) | "profit $X" = (P - MC)Q at the pointer (the level of the iso-profit curve through it), **Explore only** | **yes: iso-profit (P - MC)Q = L**, starts at 0.55 of the best profit (cuts demand twice), range 0.1 to 1.8 of it, grid $0.50 by default; tangent at the monopoly point ($16). Setup and prompt say to pull the dashed curve until it just touches demand | no |
| 8.7 | point on demand "Q = 4.0, P = $6.00" at the start (plum Q label hides) | "worth $X, MC $c", **Explore only** (worth = MC is the answer) | no tangency | no |
| 8.8 | each block end: "block ends at Q = 2.00 / its price $8.00" (its price label hides) | coordinates only (the block price at Q is the demand height, already in each tag) | no (no single level curve) | no |
| 8.9 | "Q_1 = 40.0, P_1 = $60.00" and "Q_2 = 30, P_2 = $35.00" (plum price labels hide) | "profit $X" = (P - MC)Q in one market, **Explore only** | **yes: one iso-profit family (P - MC)Q = L for both markets** (each on its own quantity): touches business demand at $1,600 and leisure demand at $450; starts at half the smaller one (cuts both), range 0.1 x smaller to 1.4 x larger, grid $10. Both step prompts say to pull it until it just touches that market's demand | no |
| 8.10 | both points on demand "Q = 9.0, P = $11.00" (their price labels hide) | "AC $X, profit $Y" (PQ - F - MC Q) at the pointer, **Explore only** (max profit and profit 0 on demand are the two answers) | **yes: iso-profit (P - MC)Q - F = L** in the question (both steps): L = 0 is the AC curve, tangent to demand at $31; starts at 0.6 x $31 = $19 (between AC and demand), range -0.6 F to the best + 0.6 (best + F), grid $1 | no |
| 8.11 | "Q_A = 11.0, P_A = $9.00" (the P_A axis label hides); Explore adds "net profit $27.00" | "AC $X" at Q, **always** (AC at the pointer does not locate the break-even price, which is an area balance) | no: the question is green area = red area, not a tangency | no |

Rule 4 (read-off figures become explore-first): none in week 8. Every question asks for a construction
(8.2, 8.3, 8.4, 8.8), an optimum (8.5, 8.9, 8.10) or a piece of reasoning (8.1 short side, 8.7 how far
down demand, 8.11 break-even), never for a value printed along a curve.

verify.js gained a "pull curves" block (5,000 draws): the iso-profit tangent level equals the brute-force
best profit on a price grid, the start curve crosses demand exactly twice (both demands in 8.9), the range
reaches at least 30% past the tangent level on both sides, the start sits on the level grid, and in 8.10
the start is not the AC curve itself.

### Live page (`week8-viz.html`)
Built from the classic page (tag `classic-site-2026-11-07`) with `lab/predict/week8/live-edits.json`:

```
node lab/predict/tools/build-live.js 8 sec-81=f81 sec-82=f82 sec-83=f83 sec-84=f84 sec-85=f85 sec-87=f87 \
  sec-88=f88 sec-89=f89 sec-810=f810 sec-811=f811 --edits lab/predict/week8/live-edits.json
```

No `--keep-id` (nothing in the repo links to a `week8-viz.html#...` anchor inside a bay) and no `--lede`
(the classic header has no lede paragraph; the edits add week 2's lede after the byline). The edits also:
- **restore KaTeX**: this page typesets its prose math with KaTeX auto-render, not MathJax, and the builder
  drops the KaTeX CSS and scripts. The edits put katex.min.css, katex.min.js and auto-render back in the head
  and add a DOMContentLoaded `renderMathInElement` with ignoredClasses `kit-bay`, `kfig`, `mathjax_ignore`,
  `tex2jax_ignore`, `film`, so the figures' dollar amounts are never typeset (the 8.10 prose model
  "$P = 20 - Q$ ..." still is). The `.katex {font-size:1em}` rule survived the CSS pruning.
- put back the 8.4 section heading ("Fig 8.4 Monopoly Two-Step Rule: Guided Diagram"): on the classic page it
  sat outside the prose, so the builder dropped it as a stray `.fig-hd`;
- remove dead readout boxes the old figure JS filled (8.1 `v81-dwl-box`, 8.3 `v83-trade-calc` /
  `v83-tariff-calc` with their "Part A / Part B" headings, 8.4 `v84-algebra`);
- rewrite eleven sentences that named old controls (price slider, buttons, toggles, "Find Optimum", sliders).

The 8.4 film keeps the site's player. 128 KB -> 25 KB; 45 dead CSS rules went with the old bays.

Checks this round: verify.js passes (20,000 draws, pull block 5,000); loadcheck.js on week8-viz.html and the
preview: zero console errors, no failed requests, no overflow; livecheck.js (run from a copy with its figure 2.3
keyboard step pointed at 8.1): rail anchors, drawer, ask widget, keyboard tag, touch scroll, every figure's
reveal / explore / new round at 1440 and 390, ALL OK; KaTeX typesets the 8.10 prose model (4 formulas) and
nothing inside the figures; a pull test (scratchpad) moves each knob by Space + arrows (exactly two grid
steps), by mouse and by CDP touch (no page scroll) to the tangent level ($16, $450, $31), the knob never
completes a step, and an exact 8.5 answer still scores 100. Two screenshot rounds at 1440 and 390 (question
with hover, drag tags, pulled curves, revealed, explore with hover and drag): round 1 moved the 8.5 knob off
the price handle, the 8.10 knob off the demand / AC crossing (start level 0.3 -> 0.6 of the best profit) and
the 8.1 "PS" label off the "buyers want" tag on phones.

## Kit issues
- Both earlier focus issues (focus staying on the old handle after a step, Enter on a refused step jumping
  to the first handle) were fixed in the kit in the week 5 round. The current-step-first handle order in
  8.2, 8.3, 8.4, 8.9, 8.10 is kept (the README says it still works).

## Known limits
- 8.3 Explore can push P_W low enough that domestic supply is zero; the picture stays correct but the
  free-trade dots crowd the axis.
- 8.5 and 8.7 share the same base picture as 8.4 (they do on the live page too); each asks a
  different question of it.
- Labels are placed by a deterministic heuristic; with rare draws a tag can sit a little away from its
  point, mostly on phones.

## Kit-fix round (Nov 2026, after the switchover)

The live page was rebuilt with the command above after the builder change; its `.fig-hd` headings are now section headings (`§ N.M` + h2), as in weeks 2, 3 and 12, so the figure number no longer shows twice (the kit prints "Figure N.M"). live-edits.json lost the 8.4 heading edit. The rebuild also drops the dead `.toc` and `.step-box` rules.

## Textbook alignment (Dec 2026, Chapter 8 student PDF)

Rules: `C:\MicroSite\align-reports\DECISIONS.md`; audit `align-reports\week8.md`. What changed:

- Defaults re-based on the chapter's markets. 8.1: Example 8.1 / 8.2 (P = 12 - Q, P = 2 + Q, floor $9;
  Explore reaches CYU 8.2's $6 ceiling: 4 traded, DWL $1). 8.2, 8.4, 8.5, 8.7, 8.8: the monopoly benchmark
  P = 10 - Q with MC = AC = $4 (was MC = $2). 8.3: Examples 8.3 / 8.4 (P = 30 - Q, P = 6 + 0.5Q, P_W $10,
  t $2); the model gained a supply slope s (random rounds use s = 0.5 or 1). The decisions above that
  mention the live a = 20, b = 4 or MC = $2 describe the pre-alignment rounds.
- Notation: the tariff price is P_R (was P_t), the four tariff areas are labelled a, b, c, d as in Fig 8.4;
  elasticity is e_d (was epsilon); Q_M and P_M without stars.
- 8.9 is "group 1 / group 2" (Example 8.6), not business / leisure travellers: the chapter treats airline
  fare menus as second degree (self-selection). The verdict adds Table 8.3's total-surplus fall ($208.33).
- 8.8 block pricing is kept and labelled beyond the chapter (a quantity-discount menu on one demand curve);
  the page prose explains the chapter's own second-degree example (restricted $250 vs flexible at most $650).
- 8.10 removed (Week 9's Fig 9.2 is the chapter's regulation figure); 8.11 moved to Week 9 as Fig 9.5,
  re-based on the water utility and with the low-tier price renamed P_L (P_R is the tariff price).
- 8.4's film (`fig84-monopoly`) still uses MC = $2 (Q 4, P $6, profit $16, DWL $8); the page says so under
  its caption. Re-rendering it is a follow-up.
- Follow-ups: a self-selection (ticket menu) figure for section 8.6.2; Fig 8.10's one-price kink (MR jumps
  from $0 to $33.33 at Q = 50) drawn in 8.9's uniform-price view.

## Renumbering to the chapter's order (Dec 21, 2026)

Site figures are now numbered 8.1, 8.2, ... in the order they appear on the page, and the page follows the chapter's section order (the order was already right). Figure numbers earlier in this file are the old ones. Keys (`fNN`), section ids, film files and feedback labels did not change: `num` in figs.js is display only. The new `book` field names the matching textbook figure, table or example; the kit prints it under the figure number (`.fig-book`), and "Ask about this figure" passes it to the course AI.

| Old | New | Key | Section | Textbook |
| --- | --- | --- | --- | --- |
| 8.1 | 8.1 | f81 | sec-81 | Textbook Figs 8.1 and 8.2, Examples 8.1 and 8.2 |
| 8.2 | 8.2 | f82 | sec-82 | Textbook Fig 8.7 |
| 8.3 | 8.3 | f83 | sec-83 | Textbook Figs 8.3 and 8.4, Examples 8.3 and 8.4 |
| 8.4 | 8.4 | f84 | sec-84 | Textbook Figs 8.5 and 8.6, Example 8.5 |
| 8.5 | 8.5 | f85 | sec-85 | Textbook Table 8.2 |
| 8.7 | 8.6 | f87 | sec-87 | Textbook Fig 8.8 |
| 8.8 | 8.7 | f88 | sec-88 | (none: beyond the chapter) |
| 8.9 | 8.8 | f89 | sec-89 | Textbook Figs 8.9 and 8.10, Examples 8.6 and 8.7 |

The renumbering is a block of edits at the end of `lab/predict/week8/live-edits.json`, so this command rebuilds the live page exactly as it is:

```
node lab/predict/tools/build-live.js 8 sec-81=f81 sec-82=f82 sec-83=f83 sec-84=f84 sec-85=f85 sec-87=f87 \
  sec-88=f88 sec-89=f89 sec-810=f810 sec-811=f811 --edits lab/predict/week8/live-edits.json
```
