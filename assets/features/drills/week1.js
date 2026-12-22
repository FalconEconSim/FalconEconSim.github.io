/* Week 1 practice problems: math review, utility and the MRS (textbook chapter 1).
 * Conventions from the chapter: MRS = -MUX/MUY (negative), Cobb-Douglas
 * MRS = -(alpha/beta)(Y/X); a maximum is where the derivative is zero (1.1.3); keep only the root that
 * makes economic sense (1.1.5); a percentage change is measured from its base (1.1.6). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. Marginal revenue and the revenue peak (Example 1.4) ---- */
  D.add(1, {
    id: 'mr-peak',
    title: 'Marginal revenue and the peak',
    gen: function (g) {
      var b = g.pick([1, 2, 3]);
      var qmax = g.int(6, 20);
      var a = 2 * b * qmax;
      var q0 = g.int(2, qmax - 2);
      var seller = g.pick(['A campus T-shirt stand', 'A food truck', 'A coffee cart', 'A phone-case kiosk']);
      var R = U.poly([a, 'Q'], [-b, 'Q^2']);
      var mr = a - 2 * b * q0;
      var rmax = a * qmax - b * qmax * qmax;
      var rq0 = a * q0 - b * q0 * q0;
      return {
        data: { a: a, b: b, q0: q0 },
        text: T`${seller} must cut its price to sell more, and its daily revenue is \(R(Q) = ${R}\) dollars when it sells \(Q\) units.`,
        steps: [
          D.num('mr', T`Find marginal revenue \(dR/dQ\) at \(Q = ${q0}\).`, mr, {
            pre: '$', hint: T`Use the power rule on each term: the derivative of \(${N(b * 1)}Q^2\) is \(${2 * b}Q\). Then put in \(Q = ${q0}\).`,
            mistakes: [
              [a - b * q0, T`That is \(${a} - ${b}\times${q0}\). The power rule brings the exponent down: the derivative of \(${b}Q^2\) is \(${2 * b}Q\), not \(${b}Q\). (Dividing revenue by \(Q\) gives the same number, but that is average revenue, not marginal revenue.)`],
              [rq0, 'That is the revenue itself at this quantity. Marginal revenue is its slope, the derivative.'],
              [a - b * (2 * q0 - 1), T`That is \(R(${q0}) - R(${q0 - 1})\), the revenue the ${q0}th unit adds. The question asks for the derivative, the slope at \(Q = ${q0}\) itself.`],
              [a - b * (2 * q0 + 1), T`That is \(R(${q0 + 1}) - R(${q0})\), a one-unit change. The question asks for the derivative at \(Q = ${q0}\).`]
            ]
          }),
          D.num('q', 'At what quantity is revenue as large as possible?', qmax, {
            post: 'units', hint: T`At the top of the hill the slope is zero. Set \(dR/dQ = ${a} - ${2 * b}Q = 0\) and solve for \(Q\).`,
            mistakes: [
              [a / b, T`Check the derivative: \(dR/dQ = ${a} - ${2 * b}Q\), so the zero is at \(${a}/${2 * b}\), not \(${a}/${b}\).`],
              [q0, 'That is the quantity in step 1. Revenue peaks where marginal revenue is zero.']
            ]
          }),
          D.num('r', 'What is the largest revenue the seller can earn?', rmax, {
            pre: '$', uses: ['q'], carry: function (v) { return a * v.q - b * v.q * v.q; },
            hint: T`Put your quantity from step 2 back into \(R(Q) = ${R}\).`,
            mistakes: [
              [a * qmax, T`That is only \(${a}Q\). Subtract the \(${b}Q^2\) term as well.`],
              [0, 'Marginal revenue is zero at the peak, but revenue itself is not. Put the quantity into R(Q).']
            ]
          })
        ],
        solution: [
          T`Power rule term by term: \(\dfrac{dR}{dQ} = ${a} - ${2 * b}Q\). At \(Q = ${q0}\): \(${a} - ${2 * b}(${q0}) = ${mr}\). Around ${q0} units, revenue rises by about $${mr} per extra unit.`,
          T`Revenue peaks where its slope is zero: \(${a} - ${2 * b}Q = 0\), so \(Q = ${a}/${2 * b} = ${qmax}\).`,
          T`\(R(${qmax}) = ${a}(${qmax}) - ${b}(${qmax})^2 = ${a * qmax} - ${b * qmax * qmax} = ${rmax}\) dollars.`
        ]
      };
    }
  });

  /* ---- 2. Marginal utilities and the MRS (Examples 1.11 and 1.12) ---- */
  D.add(1, {
    id: 'mu-mrs',
    title: 'Marginal utility and the MRS',
    gen: function (g) {
      var al, be, X, Y, ufun, mux, muy, muxWrong, solMU;
      var sq = g.chance(0.4);
      if (sq) {
        // U = X^(1/2) Y^(1/2) at a bundle where Y/X is a perfect square
        var p = g.int(1, 4), q = g.int(1, 4);
        while (q === p) q = g.int(1, 4);
        var c = g.pick([1, 2]);
        X = c * p * p; Y = c * q * q;
        al = 0.5; be = 0.5;
        ufun = T`U = X^{1/2}Y^{1/2}`;
        mux = 0.5 * q / p; muy = 0.5 * p / q;
        muxWrong = [
          [0.5 * p / q, T`That is \(\tfrac12\sqrt{X/Y}\), which is \(MU_Y\). For \(MU_X\), treat \(Y^{1/2}\) as a constant and differentiate \(X^{1/2}\).`],
          [q / p, T`You dropped the \(\tfrac12\) that the power rule brings down: \(MU_X = \tfrac12 X^{-1/2}Y^{1/2}\).`]
        ];
        solMU = T`\(MU_X = \tfrac12 X^{-1/2}Y^{1/2} = \tfrac12\sqrt{Y/X} = \tfrac12\sqrt{${Y}/${X}} = ${N(mux, 4)}\) and \(MU_Y = \tfrac12 X^{1/2}Y^{-1/2} = \tfrac12\sqrt{X/Y} = ${N(muy, 4)}\).`;
      } else {
        al = g.int(1, 3); be = g.int(1, 3);
        X = g.int(1, 6); Y = g.int(1, 6);
        ufun = 'U = ' + (al === 1 ? 'X' : 'X^{' + al + '}') + (be === 1 ? 'Y' : 'Y^{' + be + '}');
        mux = al * Math.pow(X, al - 1) * Math.pow(Y, be);
        muy = be * Math.pow(X, al) * Math.pow(Y, be - 1);
        muxWrong = [
          [al * Math.pow(X, al) * Math.pow(Y, be), T`The power rule also lowers the exponent of \(X\) by one: \(MU_X = ${al}X^{${al - 1}}Y^{${be}}\).`],
          [al * be * Math.pow(X, al - 1) * Math.pow(Y, be - 1), T`Hold \(Y\) fixed. A multiplied \(Y\) term rides along unchanged; only \(X\) is differentiated.`],
          [muy, T`That is \(MU_Y\), the derivative with respect to \(Y\). \(MU_X\) differentiates with respect to \(X\).`]
        ];
        solMU = T`Treat \(Y\) as a constant: \(MU_X = ${al}X^{${al - 1}}Y^{${be}} = ${al}(${X})^{${al - 1}}(${Y})^{${be}} = ${N(mux, 4)}\). Treat \(X\) as a constant: \(MU_Y = ${be}X^{${al}}Y^{${be - 1}} = ${N(muy, 4)}\).`;
      }
      var mrs = -mux / muy;
      var mrsMist = [
        [mux / muy, 'The size is right, but this course writes the MRS with its minus sign: MRS = −MUX/MUY. The indifference curve slopes down.'],
        [-muy / mux, T`Upside down. \(MRS = -MU_X/MU_Y\): the marginal utility of \(X\) goes on top.`]
      ];
      if (al !== be) mrsMist.push([-Y / X, T`\(-Y/X\) is the MRS only when the two exponents are equal. Here \(MRS = -\dfrac{\alpha}{\beta}\cdot\dfrac{Y}{X}\) with \(\alpha = ${N(al)}\), \(\beta = ${N(be)}\).`]);
      return {
        data: { al: al, be: be, X: X, Y: Y },
        text: T`A consumer's utility is \(${ufun}\). She has the bundle \((X, Y) = (${X}, ${Y})\).`,
        steps: [
          D.num('mux', T`Find the marginal utility of \(X\), \(MU_X\), at this bundle.`, mux, {
            hint: T`\(MU_X = \partial U/\partial X\). Hold \(Y\) fixed and use the power rule on \(X\).`, mistakes: muxWrong }),
          D.num('muy', T`Find \(MU_Y\) at this bundle.`, muy, {
            hint: T`\(MU_Y = \partial U/\partial Y\). Hold \(X\) fixed and use the power rule on \(Y\).`,
            mistakes: [[mux, T`That is \(MU_X\) again. Differentiate with respect to \(Y\) this time.`]] }),
          D.num('mrs', T`Find the marginal rate of substitution, \(MRS = -MU_X/MU_Y\), at this bundle.`, mrs, {
            uses: ['mux', 'muy'], carry: function (v) { return -v.mux / v.muy; },
            hint: 'Divide your step 1 answer by your step 2 answer and keep the minus sign.', mistakes: mrsMist })
        ],
        solution: [
          solMU,
          T`\(MRS = -\dfrac{MU_X}{MU_Y} = -\dfrac{${N(mux, 4)}}{${N(muy, 4)}} = ${N(mrs, 4)}\). For Cobb-Douglas this is \(-\dfrac{\alpha}{\beta}\dfrac{Y}{X} = -\dfrac{${N(al)}}{${N(be)}}\cdot\dfrac{${Y}}{${X}}\), the same number.`,
          T`Near this bundle she would give up about ${N(-mrs)} units of \(Y\) for one more unit of \(X\).`
        ]
      };
    }
  });

  /* ---- 3. Market equilibrium by substitution (1.1.4, 1.2.3) ---- */
  D.add(1, {
    id: 'equilibrium',
    title: 'Market equilibrium',
    gen: function (g) {
      var b = g.int(1, 5), d = g.int(1, 4);
      var P = g.int(4, 30), Q = g.int(4, 20) * 5;
      var a = Q + b * P, c = Q - d * P;
      var P1 = P - g.int(1, Math.min(4, P - 1));
      var short = (b + d) * (P - P1);
      var qd1 = a - b * P1, qs1 = c + d * P1;
      var good = g.pick(['concert tickets', 'used bikes', 'campus parking permits', 'textbooks']);
      return {
        data: { a: a, b: b, c: c, d: d, P1: P1 },
        text: T`In the market for ${good}, demand is \(Q^d = ${U.poly(a, [-b, 'P'])}\) and supply is \(Q^s = ${U.poly(c, [d, 'P'])}\).`,
        steps: [
          D.num('p', 'Find the equilibrium price.', P, {
            pre: '$', hint: T`At the equilibrium \(Q^d = Q^s\): \(${U.poly(a, [-b, 'P'])} = ${U.poly(c, [d, 'P'])}\). Collect the \(P\) terms on one side.`,
            mistakes: [
              [(a + c) / (b + d), T`Check the sign of the constant you moved: subtracting \(${N(c)}\) from both sides gives \(${N(a - c)} = ${b + d}P\).`],
              [(a - c) / (b - d), T`When you move \(-${b}P\) across the equals sign it becomes \(+${b}P\): the two slopes add.`]
            ]
          }),
          D.num('q', 'Find the equilibrium quantity.', Q, {
            post: 'units', uses: ['p'], carry: function (v) { return a - b * v.p; },
            hint: 'Put the equilibrium price into either equation. Both should give the same number.'
          }),
          D.num('sh', T`Suppose the price is stuck at $${P1}. How large is the shortage, \(Q^d - Q^s\)?`, short, {
            post: 'units', hint: T`Find \(Q^d\) and \(Q^s\) at \(P = ${P1}\) and subtract.`,
            mistakes: [
              [qd1, 'That is the quantity demanded alone. The shortage is quantity demanded minus quantity supplied.'],
              [-short, 'Below the equilibrium price buyers want more than sellers offer, so the shortage is a positive number.']
            ]
          }),
          D.pick('dir', T`At $${P1}, which way does the price tend to move?`, [['up', 'Up, toward the equilibrium'], ['down', 'Down'], ['stay', 'It stays at $' + P1]], 'up', {
            hint: 'With a shortage, buyers compete for the units that are available.',
            mistakes: [['down', 'A price below equilibrium creates excess demand, which pushes the price up, not down.'], ['stay', 'Excess demand puts pressure on the price; it does not stay put unless something holds it there.']]
          })
        ],
        solution: [
          T`Set \(Q^d = Q^s\): \(${U.poly(a, [-b, 'P'])} = ${U.poly(c, [d, 'P'])}\), so \(${N(a - c)} = ${b + d}P\) and \(P^* = \$${P}\).`,
          T`\(Q^* = ${a} - ${b}(${P}) = ${Q}\). Check with supply: \(${N(c)} + ${d}(${P}) = ${Q}\).`,
          T`At \(P = ${P1}\): \(Q^d = ${qd1}\) and \(Q^s = ${qs1}\), so the shortage is \(${qd1} - ${qs1} = ${short}\) units.`,
          'Excess demand pushes the price up toward the equilibrium.'
        ]
      };
    }
  });

  /* ---- 4. Area under a line: rectangle plus triangle (1.1.7) ---- */
  D.add(1, {
    id: 'area',
    title: 'Area under a line',
    gen: function (g) {
      var m = g.pick([1, 2, 0.5]);
      var A = g.int(6, 20) * 2;
      var qmaxv = A / m;
      var Q1 = g.int(2, Math.floor(qmaxv * 0.75));
      if (m === 0.5 && Q1 % 2) Q1 += 1;
      var P1 = A - m * Q1;
      var rect = Q1 * P1, tri = 0.5 * Q1 * (A - P1), tot = rect + tri;
      return {
        data: { A: A, m: m, Q1: Q1 },
        text: T`Find the area under the line \(P = ${U.poly(A, [-m, 'Q'])}\) between \(Q = 0\) and \(Q = ${Q1}\). Split the shape into a rectangle with a triangle on top.`,
        steps: [
          D.num('p1', T`How high is the line at \(Q = ${Q1}\)?`, P1, { hint: T`Put \(Q = ${Q1}\) into \(P = ${U.poly(A, [-m, 'Q'])}\).` }),
          D.num('rect', 'Area of the rectangle (width times height).', rect, {
            uses: ['p1'], carry: function (v) { return Q1 * v.p1; },
            hint: T`The rectangle runs from \(Q = 0\) to \(${Q1}\) and from \(P = 0\) up to the height you found.` }),
          D.num('tri', 'Area of the triangle on top.', tri, {
            uses: ['p1'], carry: function (v) { return 0.5 * Q1 * (A - v.p1); },
            hint: T`Base \(${Q1}\), height from your step 1 value up to \(${A}\). Area \(= \tfrac12 \times\) base \(\times\) height.`,
            mistakes: [[Q1 * (A - P1), 'A triangle is half of the rectangle with the same base and height. Multiply by 1/2.']] }),
          D.num('tot', 'Total area under the line.', tot, {
            uses: ['rect', 'tri'], carry: function (v) { return v.rect + v.tri; },
            hint: 'Add the two pieces.',
            mistakes: [[0.5 * Q1 * A, T`One big triangle with height ${A} does not fit this shape: the top edge stops at height ${N(P1)}, not at zero. Add the rectangle and the small triangle.`]] })
        ],
        solution: [
          T`At \(Q = ${Q1}\): \(P = ${A} - ${N(m)}(${Q1}) = ${N(P1)}\).`,
          T`Rectangle: \(${Q1} \times ${N(P1)} = ${N(rect)}\).`,
          T`Triangle: \(\tfrac12 \times ${Q1} \times (${A} - ${N(P1)}) = ${N(tri)}\).`,
          T`Total: \(${N(rect)} + ${N(tri)} = ${N(tot)}\).`
        ]
      };
    }
  });
  /* ---- 5. A quadratic equilibrium: which root to keep (1.1.5, Example 1.6) ---- */
  D.add(1, {
    id: 'quadratic',
    title: 'Quadratic equations: which root?',
    gen: function (g) {
      var q = g.int(3, 9), b = g.int(1, 4), c = g.int(1, 5);
      var r = -b - q;                        // the other root, always negative
      var a = c - q * r;                     // demand intercept: Q^2 + bQ + (c - a) = 0 has roots q and r
      var k = c - a, P = c + q * q;
      var good = g.pick(['a specialty coffee bean', 'a craft beer', 'a rare houseplant', 'a vintage guitar part']);
      return {
        data: { a: a, b: b, c: c, q: q },
        text: T`In the market for ${good}, demand is \(P = ${U.poly(a, [-b, 'Q'])}\) and supply is \(P = ${U.poly(c, [1, 'Q^2'])}\).`,
        steps: [
          D.num('k', T`Set the two prices equal and move everything to one side: \(Q^2 + ${b === 1 ? '' : b}Q + k = 0\). What is \(k\)?`, k, {
            hint: T`\(${U.poly(c, [1, 'Q^2'])} = ${U.poly(a, [-b, 'Q'])}\). Subtract \(${a}\) from both sides and add \(${b === 1 ? '' : b}Q\).`,
            mistakes: [[a - c, 'The sign is flipped: with Q^2 on the left, the constant is ' + c + ' - ' + a + '.'], [c + a, T`Moving \(${a}\) to the left side subtracts it: \(k = ${c} - ${a}\).`]] }),
          D.num('q', T`Solve for the equilibrium quantity \(Q^*\).`, q, {
            post: 'units', hint: T`Factor (two numbers that multiply to \(${k}\) and add to \(${b}\)) or use \(Q = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}\). Keep the root that makes economic sense.`,
            mistakes: [[r, 'That root is negative, and a quantity cannot be negative. Throw it out and keep the other root.'], [-q, 'Check the signs: the factors are (Q - ' + q + ')(Q + ' + (-r) + ').']] }),
          D.num('p', T`What is the equilibrium price \(P^*\)?`, P, {
            pre: '$', uses: ['q'], carry: function (v) { return a - b * v.q; },
            hint: T`Put \(Q^*\) into the demand curve, then check it with the supply curve.`,
            mistakes: [[a, 'That is the demand intercept. Put Q* into the demand curve.']] })
        ],
        solution: [
          T`\(${U.poly(c, [1, 'Q^2'])} = ${U.poly(a, [-b, 'Q'])}\) gives \(Q^2 + ${b === 1 ? '' : b}Q ${k < 0 ? '-' : '+'} ${Math.abs(k)} = 0\), so \(k = ${k}\).`,
          T`Factoring: \(${q} \times (${r}) = ${k}\) and \(${q} + (${r}) = ${b}\), so \((Q - ${q})(Q + ${-r}) = 0\) and \(Q = ${q}\) or \(Q = ${r}\). A quantity cannot be negative, so \(Q^* = ${q}\).`,
          T`\(P^* = ${a} - ${b}(${q}) = \$${P}\). Check with supply: \(${c} + ${q}^2 = ${P}\).`
        ]
      };
    }
  });

  /* ---- 6. Percentage change: the base matters (1.1.6) ---- */
  D.add(1, {
    id: 'pct-change',
    title: 'Percentage change and the base',
    gen: function (g) {
      var pr = g.pick([[8, 10], [20, 25], [40, 50], [12, 15], [16, 20], [4, 5], [24, 30]]);
      var p0 = pr[0], p1 = pr[1];
      var up = 100 * (p1 - p0) / p0, down = 100 * (p0 - p1) / p1;
      var P = g.pick([10, 20, 50, 100]), x = g.pick([10, 20, 25, 50]);
      var end = P * (1 - x / 100) * (1 + x / 100);
      var item = g.pick(['A lunch special', 'A movie ticket', 'A bus pass', 'A gym day pass']);
      return {
        data: { p0: p0, p1: p1, P: P, x: x },
        text: T`${item} rises from $${p0} to $${p1}, then falls back to $${p0}.`,
        steps: [
          D.num('up', 'By what percentage did the price rise?', up, {
            post: '%', hint: T`\(\%\Delta = \dfrac{\text{new} - \text{old}}{\text{old}} \times 100\%\). The old price, $${p0}, is the base.`,
            mistakes: [[-down, T`That divides by the new price. The base is the starting value, $${p0}.`]] }),
          D.num('down', 'By what percentage did it then fall? (Enter a negative number.)', down, {
            post: '%', hint: T`Now the starting value is $${p1}, so $${p1} is the base.`,
            mistakes: [[-up, T`The dollar change is the same, but the base is now $${p1}, not $${p0}.`]] }),
          D.num('end', T`A different price of $${P} is cut by ${x}% and then raised by ${x}%. Where does it end up?`, end, {
            pre: '$', hint: T`Apply the cut to $${P}, then apply the rise to the new, lower price.`,
            mistakes: [[P, T`A ${x}% rise on the lower price adds back less than the ${x}% cut took away, because the base is smaller.`]] })
        ],
        solution: [
          T`Rise: \(\dfrac{${p1} - ${p0}}{${p0}} \times 100\% = ${N(up)}\%\).`,
          T`Fall: \(\dfrac{${p0} - ${p1}}{${p1}} \times 100\% = ${N(down)}\%\). The change is $${p1 - p0} both times; the percentages differ because the base differs.`,
          T`$${P} cut by ${x}% is ${U.usd(P * (1 - x / 100))}; a ${x}% rise on that base gives ${U.usd(end)}, not $${P}.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
