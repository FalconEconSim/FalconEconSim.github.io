# Week 5 on the kit: notes

Preview page: `lab/predict/week5/index.html`; live page `week5-viz.html`. This folder (`assets/predict/week5/`) holds models.js, figs.js, verify.js. Topic: Production Theory. Engine: `../kit/` (README there; this round's kit changes are in
its Changelog). Economics: `models.js`. Figures: `figs.js`. Checks: `node assets/predict/week5/verify.js`
(20,000 draws per figure, 3,000 for 5.10 which scores drawings; all pass, float tolerance 1e-6).
Interaction and screenshot scripts live in the scratchpad (`wk5/interact.js`, `snap.js`, `oldweeks.js`),
not in the repo.

## Textbook alignment (Dec 21, 2026)

The first round of every figure is now the chapter's own example (Chapter 5, final textbook): Maria's meal-prep kitchen q = √(KL) (L cooks, K oven-hours, q in hundreds of meals), A = (2, 8), B = (4, 4), C = (8, 2), K̄ = 8, the batch-cooking shift by 4/3. Notation follows the chapter: q for output, MRTS negative (MRTS = -MP_L/MP_K), "fixed proportions", "diminishing marginal product", the forms q = 2K + L and q = min(K, 2L). Average product is not in the chapter; it is gone from 5.1 (the film still shows it). 5.7 is a labeled Chapter 6 preview. `verify.js` checks the chapter numbers (Example 5.2 table, Fig 5.5, Example 5.3). The films still use the earlier examples (fig51: S-shaped TP with AP); they are listed for a re-render.

## Per figure: the question and how it is answered on the graph

| Fig | Question | Input | Default answer |
| --- | --- | --- | --- |
| 5.1 | Where is the slope of TP, MP_L, equal to 1, and where is it 0.5? (film on top) | slide two points along TP (a plum tangent follows) | Maria, K̄ = 8, TP = √(8L): L = 2 (TP 4) and L = 8 (TP 8), Fig 5.1 / Example 5.2 |
| 5.2 | Bundle A = (2, 8) makes q = 4. Find two other bundles with the same output. | tap two points, drag to adjust | any (L, K) with LK = 16, e.g. B = (4, 4), C = (8, 2) (Fig 5.2) |
| 5.3 | Where on the q = 4 isoquant is MRTS = -4? | slide a point along the isoquant (a tangent follows) | A = (2, 8) |
| 5.4 | Double both inputs, then only labor: where does output land? | drag two points at λ = 2 | from (1, 1), q = 1: 2^1.2 = 2.30 (IRS) and 2^0.6 = 1.52 for a = b = 0.6 (§5.7.3) |
| 5.5 | q = 1 crosses the ray L = K at 1. Where do q = 2 and q = 3 cross it? | slide two points along the ray | L = K = 2 and 3 (CRS) |
| 5.6 | Substitute to L = 3, then batch cooking raises output by 4/3: how many oven-hours at each stage? | drag a point up and down L = 3, twice | 16/3 = 5.33 on the same isoquant, then 3 (Fig 5.5) |
| 5.7 | Chapter 6 preview: cheapest way to make q = 4 at w = 4, r = 1? | tap the isoquant, slide | A = (2, 8), cost 16 (hundreds of dollars); B = (4, 4) costs 20 |
| 5.8 | How steep is the isoquant through Maria's A = (2, 8)? | turn a line through the point | MRTS = -(b/a)(K/L) = -4 (Example 5.3) |
| 5.9 | Maria doubles her oven time (K̄ 8 -> 16). Draw the new TP. | freehand curve | TP = √(16L): MP_L at L = 2 rises from 1 to 1.41 (§5.3.3) |
| 5.10 | Sketch the isoquant of q = K^0.5 L^0.5 through P. | one freehand stroke | smooth and bowed in; also q = 2K + L and q = min(K, 2L) |

Kit workaround in 5.3: the first-view draw-in (`base`) only plays while predicting, so an explore-first figure
kept `base() = 0` (no curve) until "Try a new one". `explore.init` plays it itself (reported to the lead).

Live page (`week5-viz.html`): built by `lab/predict/tools/build-live.js` from the classic page (tag
`classic-site-2026-11-07`) with the prose edits in `lab/predict/week5/live-edits.json`. Exact command:

```
node lab/predict/tools/build-live.js 5 sec-5-1=f51 sec-5-2=f52 sec-5-3=f53 sec-5-4=f54 sec-5-5=f55 sec-5-6=f56 \
  sec-5-7=f57 sec-5-8=f58 sec-5-9=f59 sec-5-10=f510 --edits lab/predict/week5/live-edits.json \
  --lede "Each figure asks one question. Answer it on the graph by tapping, dragging or drawing (your guess shows in plum), then press Reveal and watch the answer draw itself in. Point at a graph to read the numbers under the pointer; a dragged point always shows where it is."
```

No `--keep-id`: nothing in the repo links to `week5-viz.html#...` other than the section ids. The edits
(13): every intro that named an old slider, toggle, dropdown, typed input or button (5.1 to 5.9) now
points at "Fig 5.N below" and what it asks; the 5.1 callout described the old dropdown's Cobb-Douglas
form and said MPL never reaches zero, which contradicted the S-shaped TP of the film and the figure, so it
now gives TP = 1.5L² − 0.1L³ (MPL peak 7.5 at L = 5, zero at L = 10, TP max 50) and keeps Cobb-Douglas as
the contrast; 5.1 and 5.10 had their "Fig 5.N" heading outside the prose (dropped by the builder as a stray
fig-hd), so the edits put it back inside the prose like the other eight; 5.10's loose intro is wrapped in
`.fig-prose` and its empty `#quiz510-root` is gone. The 5.1 film keeps the site player. Dropped: D3,
figkit.js, deltabar.js, figplace.js, figlabels.js, figreset.js and the inline figure script. 130 KB -> 18 KB.

Checks this round: verify.js passes (with the new 5.7 pull checks); `loadcheck.js week5-viz.html
lab/predict/week5/` clean (10 figures, zero errors, no overflow); livecheck (a scratch copy with the keyboard
check on 5.4 instead of 2.3, and explore-first aware for 5.3) ALL OK at 1440 and 390: rail anchors, drawer,
ask widget, keyboard tag, touch swipe scroll, every figure reveal / explore / new round. Screenshot rounds at
1440 and 390 (preview and live): hover pills, drag tags, the isocost pull by mouse and by CDP touch, the
keyboard pull (Space then arrows), revealed, explore, explore-first 5.3, new rounds scanned for NaN.

## Known limits
- 5.10's verdict cannot say which shape you drew; it reports the average gap from the true isoquant.
- 5.2 accepts any bundle on the isoquant, including Leontief bundles that waste an input (they do make
  q); the verdict points out the corner.
- 5.1's MPL panel is drawn in pixel space under the plot, so its labels are placed by hand, not by the
  kit's label placer; with unusual coefficients a panel label can sit close to a dashed guide.
- In 5.4 and 5.6 the second handle starts on top of the first answer's level; the newer handle wins the
  grab, so to re-adjust the first, move the second away first.
- Labels are placed by the kit's heuristic; with rare draws a tag can sit a little away from its point.

## Kit-fix round (Nov 2026, after the switchover)

The live page was rebuilt with the command above after the builder change; its `.fig-hd` headings are now section headings (`§ N.M` + h2), as in weeks 2, 3 and 12, so the figure number no longer shows twice (the kit prints "Figure N.M"). The 5.3 `explore.init` draw-in workaround is gone (kit). live-edits.json lost the 5.1 heading edit; the 5.10 edit puts the section heading inside the new prose.

## Renumbering to the chapter's order (Dec 21, 2026)

Site figures are now numbered 5.1, 5.2, ... in the order they appear on the page, and the page follows the chapter's section order (sections moved: sec-5-1, sec-5-9, sec-5-2, sec-5-10, sec-5-3, sec-5-8, sec-5-6, sec-5-5, sec-5-4, sec-5-7). Figure numbers earlier in this file are the old ones. Keys (`fNN`), section ids, film files and feedback labels did not change: `num` in figs.js is display only. The new `book` field names the matching textbook figure, table or example; the kit prints it under the figure number (`.fig-book`), and "Ask about this figure" passes it to the course AI.

| Old | New | Key | Section | Textbook |
| --- | --- | --- | --- | --- |
| 5.1 | 5.1 | f51 | sec-5-1 | Textbook Fig 5.1, Example 5.2 |
| 5.9 | 5.2 | f59 | sec-5-9 | Textbook §5.3.3 |
| 5.2 | 5.3 | f52 | sec-5-2 | Textbook Fig 5.2 |
| 5.10 | 5.4 | f510 | sec-5-10 | Textbook Fig 5.3 |
| 5.3 | 5.5 | f53 | sec-5-3 | Textbook Fig 5.4, Example 5.3 |
| 5.8 | 5.6 | f58 | sec-5-8 | Textbook §5.5 and §5.7.1 |
| 5.6 | 5.7 | f56 | sec-5-6 | Textbook Fig 5.5 |
| 5.5 | 5.8 | f55 | sec-5-5 | Textbook Fig 5.6 |
| 5.4 | 5.9 | f54 | sec-5-4 | Textbook §5.7.3 |
| 5.7 | 5.10 | f57 | sec-5-7 | Textbook Table 5.1, Fig 6.2b |

The renumbering is a block of edits at the end of `lab/predict/week5/live-edits.json`, so this command rebuilds the live page exactly as it is:

```
node lab/predict/tools/build-live.js 5 sec-5-1=f51 sec-5-2=f52 sec-5-3=f53 sec-5-4=f54 sec-5-5=f55 sec-5-6=f56 \
  sec-5-7=f57 sec-5-8=f58 sec-5-9=f59 sec-5-10=f510 --edits lab/predict/week5/live-edits.json \
  --lede "Each figure asks one question. Answer it on the graph by tapping, dragging or drawing (your guess shows in plum), then press Reveal and watch the answer draw itself in. Point at a graph to read the numbers under the pointer; a dragged point always shows where it is."
```
