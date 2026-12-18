# Step animations ("one more unit at a time")

One idea per animation. The student (or the lecturer, with a clicker) presses **Next** and one more step happens:
one more unit, one price rise, one more firm. The newest piece of the graph draws itself in, a table gains a row,
and one plain sentence says what just happened, with the numbers. No quiz, no scoring: these explain.

Inspired by the step animations in German Reyes's ECON 255 course (germanr.com, Teaching). The engine and figures
here are our own; the course's numbers and notation come from the week's existing figures.

| file | what |
| --- | --- |
| `anim.js` | the engine: `window.Anim` (mount, mountAll), helpers handed to every spec |
| `anim.css` | styles, all scoped under `.anim`; embedded (site page) and `.an-lecture` (full screen) |
| `weekN*.js` | a week's specs: each file does `(window.ANIMS = window.ANIMS \|\| []).push({...})` |

Pages: `lab/animations/week7/lecture.html?a=7.1` (full screen, one animation), `lecture.html` (index).
Embedded: a host `<div id="an-71"></div>` and `Anim.mountAll({ mode: 'embed' })` mounts spec `fig: '7.1'` into it.

## The spec

```js
(window.ANIMS = window.ANIMS || []).push({
  fig: '7.1',                       // also the host id: #an-71
  title: 'Make one more unit',      // short, says the action
  blurb: 'one sentence for the index page',
  sub: 'html: the setup in one or two sentences, with the model and its numbers',
  params: [{ key: 'P', label: 'Market price (<i>P</i>)', value: 10,
             options: [{ v: 4, label: '$4' }, { v: 7, label: '$7' }, { v: 10, label: '$10' }] }],   // chips; 0 to 2 params
  next: 'Make one more unit',       // the Next button (string, or function (k, P) -> string)
  prev: 'One fewer unit',
  doneLabel: function (P) { return 'That is enough units'; },   // Next's label at the last step (optional)
  min: function (P) { return 0; },  // optional, default 0
  max: function (P) { return 7; },  // the last step k
  start: function (P) { return 0; },// optional first step on load
  keepStep: false,                  // optional: keep k when a chip changes (default: back to min)
  viewBox: [1000, 650],             // svg user units; text sizes below assume 1000 wide
  dur: 600,                         // optional reveal time, ms
  note: 'html: a small footnote under the table (the general rule)',
  draw: function (svg, k, P, H, dir) { ... },   // draw the WHOLE picture at step k (the engine clears the svg first)
  table: function (k, P, H) { return { head: ['html', ...], rows: [{ c: ['html', ...], cls: 'new best', tdc: [null, 'up', ...] }] }; },  // or omit / return null
  say: function (k, P, dir, H) { return 'html: one or two sentences about step k'; }
});
```

`dir` is why the picture is being drawn: `'init'`, `'next'` (animate the newest step), `'prev'`, `'reset'`,
`'param'` (a chip changed), `'stay'`. Only on `'next'` does anything animate.

**draw() redraws everything every time.** Draw steps 1..k in full; wrap the elements that belong to step k in
`H.fresh(el, delayMs)` when `dir === 'next'`. Fresh paths with `fill: none` draw along their length; every other
fresh element fades in. (Dashed paths fade instead of drawing.) Back, reset and chips just redraw without motion.

Table rows: `cls` on the `<tr>` (`new` = the newest row, tinted; `best` = bold; `dim` = grey), `tdc` per cell
(`up` blue, `down` orange, `good` green, `bad` red, `tag` plum). The table scrolls to keep the `new` row in view.

## Helpers (`H`)

- `H.C`: colours. `ink`, `soft`, `mute`, `grid`, `blue`, `orange`, `green`, `red`, `plum`, `gold`, `purple`,
  washes `greenWash`, `redWash`, `plumWash`. Same palette as the predict kit. Revenue/demand blue, cost/supply
  orange, profit or the answer plum, gains green, losses red. Never rely on colour alone: label every line.
- `H.el(tag, attrs, parent, text)`, `H.halo(attrs)` (white halo behind text)
- `H.lin(d0, d1, r0, r1)` linear scale with `.inv`
- `H.axes(g, { xs, ys, x0, x1, y0, y1, xTicks, yTicks, xFmt, yFmt, xLabel, yLabel, grid, xAt })` axes with arrows
- `H.curve(g, f, a, b, xs, ys, attrs, n, ylo, yhi)` a path of f on [a, b] (parts outside [ylo, yhi] left out)
- `H.dot(g, x, y, color, r)`, `H.label(g, x, y, text, color, { size, weight, anchor, italic })` (haloed)
- `H.vline(g, x, y0, y1, color, dash, w)`, `H.hline(g, y, x0, x1, color, dash, w)`, `H.key(g, x, y, color, text, dash)` legend row
- `H.money(v, dp)` `$5`, `$5.51`, `−$5` (real minus sign); `H.num(v, dp)`; `H.signed(v, dp)` `+$4.67` / `−$5.33`

## Writing rules

- One idea per animation, one action per step. 5 to 12 steps. Concrete numbers everywhere.
- `say()` is one or two short sentences: what this step did, with its numbers, and why it matters when it matters.
  Plain words. **No em dashes or en dashes anywhere** (use commas, colons, "to"). Minus signs are fine.
- Labels sit next to their own line or point, on a halo; nothing overlaps; nothing runs off the viewBox.
- Fonts in the svg: 18 to 21 for labels and ticks (the svg scales down on small screens).
- The economics must match the week's existing page (`weekN-viz.html`, `assets/predict/weekN/models.js`).
