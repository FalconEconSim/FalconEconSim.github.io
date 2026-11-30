/* Week 4 practice problems: elasticity, revenue and consumer surplus
 * (textbook chapter 4). Point elasticity ed = (dQ/dP)(P/Q), negative; arc
 * elasticity uses the midpoints as bases (4.1.3), never simple percentages;
 * CS = 1/2 Q*(Pmax - P*); |dCS| = (PH - PL)(QH + QL)/2 (4.5.2). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  function cls(e) { var a = Math.abs(e); return Math.abs(a - 1) < 1e-9 ? 'unit' : a > 1 ? 'elastic' : 'inelastic'; }
  var CLS_OPTS = [['elastic', 'Elastic, |ed| > 1'], ['inelastic', 'Inelastic, |ed| < 1'], ['unit', 'Unit elastic, |ed| = 1']];

  /* ---- 1. Point elasticity on a straight-line demand (4.1.3, 4.2, 4.4) ---- */
  D.add(4, {
    id: 'point',
    title: 'Point elasticity',
    gen: function (g) {
      var b = g.pick([1, 2, 3, 4, 5, 10]);
      var pmax = g.int(8, 40);
      var a = b * pmax;
      var p0 = g.int(1, pmax - 1);
      var q0 = b * (pmax - p0);
      var e = -b * p0 / q0;
      var c = cls(e);
      var tr = c === 'elastic' ? 'down' : c === 'inelastic' ? 'up' : 'same';
      return {
        data: { a: a, b: b, p0: p0 },
        text: T`Demand is \(Q = ${U.poly(a, [-b, 'P'])}\). The price is $${p0}.`,
        steps: [
          D.num('q', 'Quantity demanded at this price.', q0, { post: 'units', hint: T`Put \(P = ${p0}\) into the demand equation.` }),
          D.num('s', T`The slope term \(\Delta Q/\Delta P\).`, -b, {
            hint: T`How much does \(Q\) change for each $1 rise in \(P\)? Read it off the demand equation.`,
            mistakes: [[-1 / b, T`That is \(\Delta P/\Delta Q\), the slope of the curve as drawn with \(P\) on the vertical axis. Elasticity needs \(\Delta Q/\Delta P\).`]] }),
          D.num('e', T`Price elasticity of demand at this point, \(e_d = \dfrac{\Delta Q}{\Delta P}\cdot\dfrac{P}{Q}\).`, e, {
            uses: ['q', 's'], carry: function (v) { return v.s * p0 / v.q; },
            hint: 'Multiply the slope term by price over quantity at this point.',
            mistakes: [
              [-e, 'Demand slopes down, so the price elasticity of demand is negative. Keep the minus sign.'],
              [-b * q0 / p0, 'The ratio is upside down: multiply the slope term by P/Q, not Q/P.'],
              [-(1 / b) * p0 / q0, T`You used \(\Delta P/\Delta Q\). Slope is not elasticity: use \(\Delta Q/\Delta P = ${-b}\).`]
            ] }),
          D.pick('cls', 'At this price, demand is', CLS_OPTS, c, {
            uses: ['e'], carry: function (v) { return cls(v.e); }, hint: T`Compare \(|e_d|\) with 1.` }),
          D.pick('tr', 'If the seller raises the price a little from here, total revenue', [['up', 'rises'], ['down', 'falls'], ['same', 'stays about the same']], tr, {
            uses: ['cls'], carry: function (v) { return v.cls === 'elastic' ? 'down' : v.cls === 'inelastic' ? 'up' : 'same'; },
            hint: 'Elastic: price and revenue move in opposite directions. Inelastic: the same direction.',
            mistakes: tr === 'down' ? [['up', 'With elastic demand the percentage fall in quantity is bigger than the percentage rise in price, so revenue falls.']] : tr === 'up' ? [['down', 'With inelastic demand quantity falls by a smaller percentage than the price rises, so revenue rises.']] : [] })
        ],
        solution: [
          T`\(Q = ${a} - ${b}(${p0}) = ${q0}\), and \(\Delta Q/\Delta P = ${-b}\) everywhere on this line.`,
          T`\(e_d = ${-b} \times \dfrac{${p0}}{${q0}} = ${N(e, 4)}\).`,
          T`\(|e_d| ${c === 'elastic' ? '>' : c === 'inelastic' ? '<' : '='} 1\), so demand is ${c === 'unit' ? 'unit elastic' : c} here. ${tr === 'down' ? 'A price rise lowers revenue.' : tr === 'up' ? 'A price rise raises revenue.' : 'A small price change leaves revenue about unchanged; this is the revenue peak.'} The middle of the line, \(P = ${N(pmax / 2)}\), is where \(e_d = -1\).`
        ]
      };
    }
  });

  /* ---- 2. Arc (midpoint) elasticity from two observations (4.1.3, 4.1.4) ---- */
  D.add(4, {
    id: 'arc',
    title: 'Arc elasticity',
    gen: function (g) {
      var b = g.pick([2, 3, 4, 5, 10]);
      var pmax = g.int(12, 40);
      var p1 = g.int(2, pmax - 3), p2;
      do { p2 = g.int(2, pmax - 2); } while (Math.abs(p2 - p1) < 2);
      var q1 = b * (pmax - p1), q2 = b * (pmax - p2);
      var qb = (q1 + q2) / 2, pb = (p1 + p2) / 2;
      var e = ((q2 - q1) / qb) / ((p2 - p1) / pb);
      var c = cls(e);
      var item = g.pick(['A store', 'A coffee shop', 'A streaming service', 'A bike-share program']);
      return {
        data: { q1: q1, q2: q2, p1: p1, p2: p2 },
        text: T`${item} changes its price from $${p1} to $${p2}, and sales go from ${q1} to ${q2} a week. You do not know the demand equation, only these two observations.`,
        steps: [
          D.num('qb', T`The midpoint quantity \(\bar Q\).`, qb, { post: 'units', hint: T`\(\bar Q = (Q_1 + Q_2)/2\).` }),
          D.num('pb', T`The midpoint price \(\bar P\).`, pb, { pre: '$', hint: T`\(\bar P = (P_1 + P_2)/2\).` }),
          D.num('e', 'Arc elasticity of demand.', e, {
            uses: ['qb', 'pb'], carry: function (v) { return ((q2 - q1) / v.qb) / ((p2 - p1) / v.pb); },
            hint: T`\(e_d^{arc} = \dfrac{(Q_2 - Q_1)/\bar Q}{(P_2 - P_1)/\bar P}\).`,
            mistakes: [
              [((q2 - q1) / q1) / ((p2 - p1) / p1), T`That uses the starting values as the bases (simple percentages). The arc formula divides by the midpoints \(\bar Q\) and \(\bar P\), so it gives the same answer whichever observation you call the start.`],
              [((q2 - q1) / q2) / ((p2 - p1) / p2), 'That uses the final values as the bases. Use the midpoints instead.'],
              [-e, 'Price and quantity moved in opposite directions, so the elasticity is negative.'],
              [((p2 - p1) / pb) / ((q2 - q1) / qb), 'Upside down: the percentage change in quantity goes on top.']
            ] }),
          D.pick('cls', 'Over this stretch of the demand curve, demand is', CLS_OPTS, c, {
            uses: ['e'], carry: function (v) { return cls(v.e); }, hint: T`Compare \(|e_d|\) with 1. Revenue is a quick check: \(${p1} \times ${q1}\) against \(${p2} \times ${q2}\).` })
        ],
        solution: [
          T`\(\bar Q = (${q1} + ${q2})/2 = ${N(qb)}\) and \(\bar P = (${p1} + ${p2})/2 = ${N(pb)}\).`,
          T`\(e_d^{arc} = \dfrac{${q2 - q1}/${N(qb)}}{${p2 - p1}/${N(pb)}} = \dfrac{${N((q2 - q1) / qb, 4)}}{${N((p2 - p1) / pb, 4)}} = ${N(e, 4)}\).`,
          T`So demand is ${c === 'unit' ? 'unit elastic' : c} over this stretch. Revenue check: $${p1 * q1} before and $${p2 * q2} after.`
        ]
      };
    }
  });

  /* ---- 2b. Elasticity and total revenue (4.4): the revenue test and the revenue peak ---- */
  D.add(4, {
    id: 'tr',
    title: 'Total revenue',
    gen: function (g) {
      var b = g.pick([1, 2, 4, 5, 10]);
      var pmax = 2 * g.int(6, 20);                 // even, so the revenue peak is a whole dollar
      var a = b * pmax;
      var p1, p2;
      do { p1 = g.int(1, pmax - 2); p2 = g.int(1, pmax - 2); } while (Math.abs(p2 - p1) < 2);
      var q1 = a - b * p1, q2 = a - b * p2;
      var t1 = p1 * q1, t2 = p2 * q2, dt = t2 - t1;
      var up = p2 > p1;
      // revenue test over the stretch: price and revenue in opposite directions -> elastic
      var c = dt === 0 ? 'unit' : ((dt > 0) === up ? 'inelastic' : 'elastic');
      var item = g.pick(['A ferry operator', 'A museum', 'A food truck', 'A campus print shop']);
      var cOf = function (d) { return Math.abs(d) < 1e-9 ? 'unit' : ((d > 0) === up ? 'inelastic' : 'elastic'); };
      return {
        data: { a: a, b: b, p1: p1, p2: p2 },
        text: T`${item} faces demand \(Q = ${U.poly(a, [-b, 'P'])}\). It is thinking of ${up ? 'raising' : 'cutting'} its price from $${p1} to $${p2}.`,
        steps: [
          D.num('t1', T`Total revenue at $${p1}.`, t1, { pre: '$', hint: T`\(TR = P \times Q\). Find \(Q\) at this price first.`,
            mistakes: [[q1, 'That is the quantity. Revenue is price times quantity.']] }),
          D.num('t2', T`Total revenue at $${p2}.`, t2, { pre: '$', hint: T`\(Q = ${a} - ${b}(${p2})\), then multiply by the price.` }),
          D.num('dt', 'The change in total revenue (new minus old; negative if it falls).', dt, {
            pre: '$', uses: ['t1', 't2'], carry: function (v) { return v.t2 - v.t1; },
            mistakes: [[-dt, 'New minus old: take the revenue at the new price minus the revenue at the old one.']] }),
          D.pick('cls', 'So over this price range, demand is', CLS_OPTS, c, {
            uses: ['dt'], carry: function (v) { return cOf(v.dt); },
            hint: 'The revenue test: if price and revenue move in opposite directions, demand is elastic; in the same direction, inelastic.' }),
          D.num('pk', 'The price that makes total revenue as large as possible.', pmax / 2, {
            pre: '$', hint: T`Revenue peaks where \(|e_d| = 1\), which on a straight-line demand curve is halfway down the price axis.`,
            mistakes: [[pmax, T`That is the choke price, where \(Q = 0\) and revenue is zero.`], [a / 2, 'That is half the maximum quantity, not a price.']] })
        ],
        solution: [
          T`At $${p1}: \(Q = ${q1}\), so \(TR = ${p1} \times ${q1} = ${t1}\). At $${p2}: \(Q = ${q2}\), so \(TR = ${p2} \times ${q2} = ${t2}\).`,
          T`Revenue ${dt > 0 ? 'rises' : dt < 0 ? 'falls' : 'does not change'} by $${Math.abs(dt)} while the price ${up ? 'rises' : 'falls'}, so demand is ${c === 'unit' ? 'unit elastic' : c} over this range.`,
          T`Revenue is largest where \(|e_d| = 1\): the midpoint of the line, \(P = ${pmax}/2 = ${pmax / 2}\), where \(Q = ${a / 2}\) and \(TR = ${(pmax / 2) * (a / 2)}\).`
        ]
      };
    }
  });

  /* ---- 3. Consumer surplus and its change (Examples 4.3, 4.4) ---- */
  D.add(4, {
    id: 'cs',
    title: 'Consumer surplus',
    gen: function (g) {
      var b = g.pick([1, 2, 4, 5, 10]);
      var pmax = g.int(8, 30);
      var a = b * pmax;
      var pl = g.int(1, pmax - 3), ph = g.int(pl + 1, pmax - 1);
      var rise = g.chance(0.5);
      var pOld = rise ? pl : ph, pNew = rise ? ph : pl;
      var ql = a - b * pl, qh = a - b * ph;
      function cs(p) { return 0.5 * (a - b * p) * (pmax - p); }
      var cOld = cs(pOld), cNew = cs(pNew), d = Math.abs(cOld - cNew);
      var qo = a - b * pOld;
      return {
        data: { a: a, b: b, pOld: pOld, pNew: pNew },
        text: T`Demand is \(Q = ${U.poly(a, [-b, 'P'])}\), so buyers stop buying at a price of $${pmax}. The price ${rise ? 'rises' : 'falls'} from $${pOld} to $${pNew}.`,
        steps: [
          D.num('c0', T`Consumer surplus at the old price of $${pOld}.`, cOld, {
            pre: '$', hint: T`The triangle under demand and above the price: \(\tfrac12 \times Q \times (P_{max} - P)\).`,
            mistakes: [
              [qo * (pmax - pOld), 'A triangle is half of the rectangle with the same base and height. Multiply by 1/2.'],
              [qo * pOld + 0.5 * qo * (pmax - pOld), 'That is the whole area under demand, including what buyers pay. Consumer surplus lies below demand and above the price.'],
              [0.5 * qo * pOld, 'The height of the triangle is the choke price minus the price paid, not the price itself.']
            ] }),
          D.num('c1', T`Consumer surplus at the new price of $${pNew}.`, cNew, {
            pre: '$', hint: T`Same triangle, with \(Q\) and the height at the new price.`,
            mistakes: [[(a - b * pNew) * (pmax - pNew), 'Multiply by 1/2: it is a triangle.']] }),
          D.num('d', T`By how much does consumer surplus ${rise ? 'fall' : 'rise'}?`, d, {
            pre: '$', uses: ['c0', 'c1'], carry: function (v) { return Math.abs(v.c0 - v.c1); },
            hint: T`Either subtract your two answers, or measure the band between the two prices under demand: a rectangle plus a triangle, \((P_H - P_L)\cdot\tfrac12(Q_H + Q_L)\).`,
            mistakes: [
              [(ph - pl) * qh, 'That is only the rectangle on the units still bought. Add the small triangle for the units whose purchase changes.'],
              [(ph - pl) * ql, 'That rectangle runs all the way to the larger quantity. The band under demand is a trapezoid: (PH − PL)(QH + QL)/2.'],
              [0.5 * (ph - pl) * (ql - qh), 'That is only the triangle. Add the rectangle for the units bought at both prices.']
            ] })
        ],
        solution: [
          T`At $${pOld}: \(Q = ${qo}\), so \(CS = \tfrac12 \times ${qo} \times (${pmax} - ${pOld}) = \$${N(cOld)}\).`,
          T`At $${pNew}: \(Q = ${a - b * pNew}\), so \(CS = \tfrac12 \times ${a - b * pNew} \times (${pmax} - ${pNew}) = \$${N(cNew)}\).`,
          T`Change: \(${N(Math.max(cOld, cNew))} - ${N(Math.min(cOld, cNew))} = \$${N(d)}\). The same from the band: rectangle \((${ph} - ${pl}) \times ${qh} = ${N((ph - pl) * qh)}\) plus triangle \(\tfrac12(${ph} - ${pl})(${ql} - ${qh}) = ${N(0.5 * (ph - pl) * (ql - qh))}\).`
        ]
      };
    }
  });

  /* ---- 4. Income and cross-price elasticity (Sections 4.7, 4.8) ---- */
  D.add(4, {
    id: 'income-cross',
    title: 'Income and cross-price elasticity',
    gen: function (g) {
      var I, gI, P, b, PY, h, Q, c0, eI, eX, guard = 0;
      do {
        I = g.pick([2000, 3000, 4000, 5000, 6000]);
        gI = g.pick([0.005, 0.01, 0.02, 0.03, -0.004, -0.005]);
        P = g.int(2, 10); b = g.pick([2, 5, 10]);
        PY = g.int(2, 10); h = g.pick([-3, -2, -1, 1, 2, 3, 4]);
        Q = g.pick([40, 50, 60, 80, 100, 120]);
        c0 = Q - gI * I + b * P - h * PY;
        eI = gI * I / Q; eX = h * PY / Q;
        guard++;
      } while (guard < 500 && (c0 <= 0 || Math.abs(Math.abs(eI) - 1) < 0.02 || Math.abs(eI) < 0.02));
      var ic = eI > 1 ? 'luxury' : eI > 0 ? 'necessity' : 'inferior';
      var xc = eX > 0 ? 'subs' : 'comps';
      var other = g.pick(['the other brand', 'good Y']);
      return {
        data: { c0: c0, gI: gI, b: b, h: h, I: I, P: P, PY: PY },
        text: T`Demand for good \(X\) is \(Q_X = ${U.poly(c0, [gI, 'I'], [-b, 'P_X'], [h, 'P_Y'])}\), where \(I\) is monthly income and \(P_Y\) is the price of ${other}. Currently \(I = ${I}\), \(P_X = \$${P}\) and \(P_Y = \$${PY}\).`,
        steps: [
          D.num('q', T`Quantity demanded \(Q_X\) at these values.`, Q, { post: 'units', hint: 'Put all three values into the demand equation.' }),
          D.num('ei', T`Income elasticity \(e_I = \dfrac{\Delta Q}{\Delta I}\cdot\dfrac{I}{Q}\).`, eI, {
            uses: ['q'], carry: function (v) { return gI * I / v.q; },
            hint: T`\(\Delta Q/\Delta I = ${N(gI, 4)}\), the coefficient on \(I\).`,
            mistakes: [[gI * Q / I, 'Upside down: multiply by I/Q, not Q/I.'], [gI, 'That is only the slope term. Multiply it by I/Q to make it unit-free.']] }),
          D.pick('ic', 'Classify the good by its income elasticity.', [['luxury', 'A luxury, eI > 1'], ['necessity', 'A necessity, 0 < eI < 1'], ['inferior', 'An inferior good, eI < 0']], ic, {
            uses: ['ei'], carry: function (v) { return v.ei > 1 ? 'luxury' : v.ei > 0 ? 'necessity' : 'inferior'; },
            hint: 'Luxury above 1, necessity between 0 and 1, inferior below 0.' }),
          D.num('ex', T`Cross-price elasticity \(e_{XY} = \dfrac{\Delta Q_X}{\Delta P_Y}\cdot\dfrac{P_Y}{Q_X}\).`, eX, {
            uses: ['q'], carry: function (v) { return h * PY / v.q; },
            hint: T`\(\Delta Q_X/\Delta P_Y = ${h}\), the coefficient on \(P_Y\).`,
            mistakes: [[-eX, 'Keep the sign of the coefficient on PY: it is what tells substitutes from complements.'], [h * Q / PY, 'Upside down: multiply by PY/QX.']] }),
          D.pick('xc', T`\(X\) and ${other} are`, [['subs', 'substitutes'], ['comps', 'complements']], xc, {
            uses: ['ex'], carry: function (v) { return v.ex > 0 ? 'subs' : 'comps'; },
            hint: T`Substitutes: \(e_{XY} > 0\). Complements: \(e_{XY} < 0\).`,
            mistakes: xc === 'subs' ? [['comps', 'When PY rises, buyers want more X here, so the goods are substitutes.']] : [['subs', 'When PY rises, buyers want less X here: the goods are used together, complements.']] })
        ],
        solution: [
          T`\(Q_X = ${N(c0)} + ${N(gI, 4)}(${I}) - ${b}(${P}) + (${h})(${PY}) = ${Q}\).`,
          T`\(e_I = ${N(gI, 4)} \times \dfrac{${I}}{${Q}} = ${N(eI, 4)}\): ${ic === 'luxury' ? 'above 1, a luxury' : ic === 'necessity' ? 'between 0 and 1, a necessity' : 'negative, an inferior good'}.`,
          T`\(e_{XY} = ${h} \times \dfrac{${PY}}{${Q}} = ${N(eX, 4)}\): ${xc === 'subs' ? 'positive, so the goods are substitutes' : 'negative, so the goods are complements'}.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
