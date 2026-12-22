# Week 11 on the kit: notes

Preview page: `lab/predict/week11/index.html`; live page `week11-viz.html`. This folder (`assets/predict/week11/`) holds models.js, figs.js, verify.js. Topic: Public Goods & Externalities. Engine: `../kit/` (README there), unchanged.
Economics: `models.js`. Figures: `figs.js`. Checks: `node assets/predict/week11/verify.js` (20,000
draws per figure plus every Explore setting of the site's sliders; all pass, float tolerance 1e-6).
Interaction suite and screenshot scripts live in the scratchpad (`wk11/interact.js`, `snap.js`,
`touch2.js`), not in the repo.

This week is a port of the original prototype, `lab/week11/v5/` (left untouched, the review page
links to it), onto the shared kit, so it behaves like weeks 2 to 4.

## Per figure: the question and how it is answered on the graph

| Fig | Question | Input | Default answer |
| --- | --- | --- | --- |
| 11.1 | Where will the market end up, and where should it be? (film on top) | tap the market point, tap the optimum (drag to adjust, $1 / 1 unit grid), drag the gold tax arrow up | Q_E 45 at $55, Q* 35 at $65, tax $20 (DWL $100) |
| 11.2 | Which split of the cleanup is cheapest? | drag the divider along the "split" axis (A from the left, B from the right) | A 80, B 20, permit price $160, $8,000 vs $12,500 equal shares (36% less) |
| 11.3 | Draw the social benefit curve. Where should output be? | freehand MSB, then drag the Q* marker | MSB = MB + $20, Q* 55 (Q_E 45, DWL $100, subsidy $20) |
| 11.4 | When is the streetlight worth building, and when does someone actually buy it? | drag two bars: highest cost worth building, highest cost one neighbor buys alone | $360 (3 x $120) and $120; at $300 it is worth building but not built, $60 lost |
| 11.5 | Who ends up polluting how much? | slide two markers on rails under the axis: factory owns the right (starts at 50), neighbor owns it (starts at 0) | S* 25 both ways, MB = MD = $50; payments $625 to $1,875 either way |

Explore per figure: 11.1 drag the tax + MEC stepper (0 to $50, the tax follows if it matched);
11.2 drag the divider (red waste sliver, both MAC dots) + total abatement stepper (20 to 150 in 5s,
the site's slider); 11.3 drag the subsidy + MEB stepper (0 to $40); 11.4 group size N (1 to 8) and
value per person ($0 to $200) steppers, the site's two sliders, plus a draggable cost line;
11.5 "who owns the right" chips + drag the marker one deal at a time (green wedge = gains left).

## What changed from v5
- Engine: v5's own `predict.js` / `style.css` replaced by the shared kit (same flow: predict,
  film-style reveal with a ghost, verdict with score and table, Explore, "Try a new one", tally).
  Steppers and chips are the kit's declarative controls; labels go through the kit's placer.
- 11.1: the fig111 film sits on top. Colors now follow the site and the film (PMC green, SMC red,
  Q* red; v5 had PMC orange, SMC purple). Tapped points snap to whole numbers so the verdict table
  shows clean values. Q_E stays labelled after the tax slides the market to Q*, as in the film.
  The why spells out the textbook DWL formula (1/2 x 10 x $20) and what firms keep ($45).
- 11.2: same divider question. Added cost labels inside each firm's area ($6,400 + $1,600) and,
  in Explore, dots on both MAC lines with "next unit: A $x, B $y" in the readout. Curve names use
  the site's notation (MAC_A = 2e_A, MAC_B = 8e_B, permit price lambda*). The stepper uses the
  site's range (20 to 150 in steps of 5; v5 was 40 to 150 in 10s).
- 11.3: same draw-then-place question, now on the kit's `draw` step. MSB is green and MC orange as
  on the site (v5: MSB purple). The frame fits MEB up to $40 and no longer depends on the round's
  MEB, so the axis cannot hint at the answer. Random MEB starts at $14 (at $10 the market answer
  was too close to score as a miss).
- 11.4 is new. v5 asked for a vertical sum of three continuous MB lines (Ana / Ben / Cai, a light
  at $180), a model that is not on the course page or in the textbook. The site's figure is N
  identical neighbors valuing one light at v against a $300 cost, with three outcomes (someone
  buys it alone / efficient but nobody pays / not worth it); the textbook's version is the same
  binary test (r_A + r_B > c, each r_i < c). The new question turns that into two thresholds on
  one $ axis, so it is answered by dragging and it still teaches vertical summation: the reveal
  stacks the N values into the "worth building" column, drops one value into the "buys it alone"
  column, shades the free-rider gap between them, then draws the $300 cost line and the surplus.
- 11.5: same rails question; rail markers now refuse to count as answered until moved; the
  curve names use the site's wording ("MB of polluting", "MD to neighbor").
- Every figure: keyboard path checked end to end (see below), random draws checked by verify.js.

## Deviations from the live defaults, and why
- None in the first-load numbers: every figure opens on the site's defaults (MEC $20, total 100,
  MEB $20, N 3 / $120 / $300, MB 100 - 2S with MD 2S).
- 11.2 is drawn as the textbook "split" diagram (e_A from the left, e_B from the right) instead of
  the site's two lines from the origin; same MAC functions, same numbers. It is what makes "drag
  the split" possible and shows the extra cost as a triangle.
- 11.4 random rounds keep the site's ranges (N 2 to 8, v $40 to $200 in $10, cost $300), so a lone
  buyer never appears in a random round (v is at most $200). Explore's cost line lets students see
  that case (drag the cost under v).
- Frames differ from the site (e.g. 11.1 runs to $120, 11.3 to $150) to leave room for guesses and
  for the Explore ranges.

## Kit issues hit (kit not edited)
- Keyboard focus: after a step completes, the kit keeps the focused handle index, so arrows kept
  moving the old handle. Workaround here: in multi-handle steps (11.1, 11.4, 11.5) the current
  step's handle is listed first (`activeFirst` in figs.js). Tested: 11.5 is completed with the
  keyboard only, the second marker gets focus after Enter.
- `place` steps with a custom handle: used `key` + `handle: false` (as week 4 does) so the kit
  knows the point exists and does not re-place it on an arrow key.

## Rounds
1. Built all five on the kit; verify.js first run flagged scoring that was too kind to classic
   mistakes at small MEC / MEB, the 11.1 tax arrow too close to Q* in one corner, and a 7.5-tick
   axis at total 150. Screens at 1440: MAC_B name missing (every candidate spot was above the
   frame), 11.4 scored a near miss ($290 vs $360) at 4 of 100, a block value sat under the cost
   line, 11.5 value tags collided with the rail titles, 11.3 table cell too wide.
2. Label candidates only on the visible part of each MAC line; 11.4 scored on relative error;
   block labels dodge the cost line; rail tags sit on the rail. Phone screens: 11.4 crowded around
   $300 (taller phone aspect, block labels registered as obstacles, shorter ghost tags), duplicate
   $120 in the "alone" column removed.
3. Interaction suite: mouse (tap, drag, draw), keyboard only (11.2, 11.5), touch at 390 (tap
   places, drawing and handle drags do not scroll, a swipe on an empty plot scrolls), steppers,
   chips, cost handle, 6 new rounds per figure, NaN scan, no horizontal overflow, no console
   errors. 40 of 41 passed on the first run; the one failure was the test swiping while a previous
   fling was still scrolling, and passed when re-run at rest.

## Known limits
- 11.5 has 34 distinct random rounds (whole-number Smax, S* on the 0.5 rail grid); 11.4 has 97.
- Freehand drawing on keyboard is approximate (arrow keys raise or lower a straight line).
- 11.4 Explore rescales the $ axis when N or v changes (the stack would otherwise leave the frame).
- Labels are placed by the kit's heuristic; with rare draws a tag can sit a little away from its
  mark, mostly on phones.
- The 11.1 film shows the default round's answer; as in weeks 2 to 4 it is "watch first".

## Switchover round (Nov 2026): Naveen's rules and the live page

Principle used for every figure: a reading of a drawn line at the pointer (MB, PMC, MAC, MD) may show
in the question step, because that is what a student reads off by hand; the number the question asks
for (SMC / MSB where the student must find or draw it, total abatement cost, the outcome at a cost,
the deadweight loss) shows only in Explore.

| Fig | Rule 1: live tag while moving | Rule 2: hover readout | Rule 3: pullable curve | Rule 4 |
| --- | --- | --- | --- | --- |
| 11.1 | placed market / best points: "Q = 45, P = $55" + "MB $55, PMC $55"; tax handle: "tax $20" (the static tax label hides while its tag shows); Explore tax: "tax $6" + "Q = 42, DWL $49" | coordinates + MB and PMC at that Q in the question; MB and SMC in Explore | no tangency (two crossings and a wedge) | no |
| 11.2 | divider (pixel handle, custom tag): "e_A = 65, e_B = 35" + "MAC_A $130, MAC_B $280"; Explore adds "total cost $10,000"; the "A 50 / B 50" axis text hides while the tag shows | split + both MACs at the pointer, always; **total cost Explore only** (it is what the question minimizes) | considered: least-cost abatement is a cost minimization, but this split diagram has no level curve to pull; equal MACs are read where the lines cross | no |
| 11.3 | Q* marker: "Q* = 55" (the "your Q*" axis label hides while it shows); Explore subsidy: "subsidy $6" + "Q = 48, DWL $49" | coordinates + MB and MC at that Q, riding on the pen while drawing (student adds the MEB); **MSB only in Explore** (MSB is the curve they are asked to draw) | no tangency | no |
| 11.4 | bars: "worth building up to $340", "bought alone up to $130" (the side value label hides while the tag shows); Explore cost line: "cost $250" + "worth it, not built" | the cost level under the pointer; **the outcome at that cost only in Explore** | no tangency | no: the question asks for a vertical sum and a threshold, not a value printed on a curve |
| 11.5 | rail markers (pixel handles): "S = 22: MB $56, MD $44" on one line so it fits beside the knob on the rail; rail value text hides while dragging; rail titles registered as obstacles | S + MB and MD at the pointer, always (the crossing is drawn anyway; the lesson is that both rights end at the same S*) | no tangency | no |

Rule 4: no week 11 figure is a pure read-off, so none became Explore-first.

Other changes this round:
- 11.2 and 11.3: their full-height divider / Q* marker hit strips grabbed every touch near the line, so a
  swipe over the plot did not scroll on phones (the kit's touchstart guard runs the handle's own `hit`).
  On a coarse pointer the strip now only grabs within 44px of the knob; mouse keeps the full strip.
- 11.2 Explore: MAC dots above the frame are no longer drawn (the B dot sat above the plot at e_A = 60).
- 11.4 verdict row "At $300, the light is" uses short outcomes (built / not built / not worth it): two
  nowrap "worth it, not built" cells overflowed the narrower panel on the live page. Ghost "you $340"
  label got two more candidate spots (it sat on "cost $300").
- Preview page `<style>`: `.kfig .stage { overflow-x: clip; }`. 11.5's factory marker starts at the right
  end of the plot, and its 64px touch target poked 12px past the page edge at 390 (horizontal scroll).
  The builder copies this block into the live page as `kit-page-css`.

Live page (`week11-viz.html`), built from the classic page (tag `classic-site-2026-11-07`):

```
node lab/predict/tools/build-live.js 11 sec-111=f111 sec-112=f112 sec-113=f113 sec-114=f114 sec-115=f115 \
  --edits lab/predict/week11/live-edits.json
```

No `--lede` (the classic header has no `<p class="lede">`; the lede is added after the byline by the edits).
The edits also put back the "Fig 11.1" heading (in the classic page it sat outside `.fig-prose`, so the
builder dropped it with the bay, while 11.2 to 11.5 keep theirs inside the prose) and rewrite the five
sentences that named the old sliders, toggles and "Apply" buttons. No ids inside the dropped bays are
linked from anywhere, so no `--keep-id`. Dropped: figkit.js, D3, vizkit.js, figplace.js, figlabels.js,
figreset.js, theme.js (it only strips a stale `data-theme`; nothing sets one any more) and the old figure
script. The 11.1 film keeps the site player; the kit film is off. 41.7 KB -> 20 KB.

Checks this round: verify.js passes; loadcheck (live + preview) zero errors, no overflow; livecheck (a copy
with figure 2.3 replaced by 11.2) all OK at 1440 and 390 (rail anchors, drawer, ask widget, keyboard tag,
touch swipe scrolls, every figure skip / explore / new round); screenshot script `wk11/shots.js` in the
scratchpad (hover, place drag, tag drags, draw with pen readout, reveal, Explore drags and hover) at 1440
and 390 on the preview and the live page, two rounds.

## Kit-fix round (Nov 2026, after the switchover)

The live page was rebuilt with the command above after the builder change; its `.fig-hd` headings are now section headings (`§ N.M` + h2), as in weeks 2, 3 and 12, so the figure number no longer shows twice (the kit prints "Figure N.M"). The coarse-pointer hit strips in 11.2 / 11.3 are plain strips again: on touch the kit grabs a custom hit only within 44px of the knob. The preview `<style>` (stage overflow clip) is gone: kit.css clips the hit-target layer. live-edits.json lost the 11.1 heading edit; the rebuild drops an empty `<style>`.

## Textbook alignment round (Dec 21, 2026)
Aligned to the final Chapter 11 (naveen-chapters-2026-12-21/ch11_student.pdf).
- 11.4 replaced: the streetlight bars (N neighbors, v each, $300) became the chapter's vertical
  summation, Example 11.1 / Fig 11.1: MB_A = 10 - Q, MB_B = 8 - Q, MC = 6 in $100s. Three drag steps:
  the plum marker on the dashed line at Q = 2 (answer 8 + 6 = 14), then two markers on the MC line,
  Q* = 6 and A alone = 4 (B adds nothing since MB_B(4) = 4 < 6). Reveal: the green sum with the stacked
  bars at q0, Q*, A's stop with B's dot, the red DWL 4 ($400). Explore: drag along the sum, MC stepper.
  Model `vsum` (the old `pub` is gone). Random rounds: a 8 to 14, b 4 to a-1, c 2 to a-2, q0 1 to 3,
  with Q* - QA >= 2 and both MBs positive at Q*. Score 30/40/30. Grey MC line (plum stays "you").
- 11.5 re-based on Example 11.3: the mill's gain MB - PMC = 90 - 2Q, the fishery's MEC = $20 a ton, so
  45 tons alone, Q* = 35; mill holds the right: fishery pays $100 to $200; fishery holds it: mill pays at
  least $700 (at most $1,925). MEC generalized to m + dQ (random rounds may let it rise). Score now
  measured against each marker's own distance from Q* (Q* sits close to 45 in the chapter's numbers).
- Notation: 11.2 a_A / a_B, plants, tons (was e_A, firms, units); 11.3 SMB and PMC (was MSB and MC),
  flu shots (was vaccine doses).
- Live page in chapter order: 11.4, 11.1, 11.3, 11.5, 11.2 (sections moved with live-edits; figure
  numbers kept, so the badges run out of sequence until the all-weeks renumber pass). New prose: goods
  taxonomy with club goods, Table 11.2 funding rules, Example 11.4 (rising MEC, t* = $30, DWL $337.50),
  the Example 11.5 permit sale, free permits, tax or cap (Weitzman).
- Follow-ups: Example 11.4 as a figure (prose and a card only); the film fig111 is unchanged and still fine.

## Renumbering to the chapter's order (Dec 21, 2026)

Site figures are now numbered 11.1, 11.2, ... in the order they appear on the page, and the page follows the chapter's section order (sections moved: sec-114, sec-111, sec-113, sec-115, sec-112). Figure numbers earlier in this file are the old ones. Keys (`fNN`), section ids, film files and feedback labels did not change: `num` in figs.js is display only. The new `book` field names the matching textbook figure, table or example; the kit prints it under the figure number (`.fig-book`), and "Ask about this figure" passes it to the course AI.

| Old | New | Key | Section | Textbook |
| --- | --- | --- | --- | --- |
| 11.4 | 11.1 | f114 | sec-114 | Textbook Fig 11.1, Example 11.1 |
| 11.1 | 11.2 | f111 | sec-111 | Textbook Fig 11.2, Example 11.2 |
| 11.3 | 11.3 | f113 | sec-113 | Textbook Fig 11.3 |
| 11.5 | 11.4 | f115 | sec-115 | Textbook Example 11.3 |
| 11.2 | 11.5 | f112 | sec-112 | Textbook Fig 11.5, Example 11.5 |

The renumbering is a block of edits at the end of `lab/predict/week11/live-edits.json`, so this command rebuilds the live page exactly as it is:

```
node lab/predict/tools/build-live.js 11 sec-111=f111 sec-112=f112 sec-113=f113 sec-114=f114 sec-115=f115 \
  --edits lab/predict/week11/live-edits.json
```
