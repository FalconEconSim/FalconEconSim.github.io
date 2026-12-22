/* Week 2 practice problems: the budget constraint and the consumer optimum
 * (textbook chapter 2). Budget line PX X + PY Y = I, slope -PX/PY; Cobb-Douglas
 * spending shares alpha/(alpha+beta); perfect substitutes go to a corner by the
 * MU per dollar rule; perfect complements sit at the kink. The complements drill writes the utility with
 * numbers, min(2X, 3Y), as the chapter does in CYU 2.6 Q3 (its general form is min(X/a, Y/b), kink X/a = Y/b),
 * so the code's a, b are multipliers here, not the chapter's a, b. */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. The budget line (Example 2.1) ---- */
  D.add(2, {
    id: 'budget',
    title: 'The budget line',
    gen: function (g) {
      var px = g.int(1, 10), py = g.int(1, 10);
      while (py === px) py = g.int(1, 10);
      var k = g.int(2, 8);
      var I = px * py * k;
      var xi = I / px, yi = I / py, slope = -px / py;
      var x0 = g.int(1, Math.max(1, Math.floor(xi * 0.8))), y0;
      var where = g.pick(['in', 'out', 'on']);
      if (where === 'on' && (I - px * x0) % py === 0 && I - px * x0 > 0) y0 = (I - px * x0) / py;
      else {
        y0 = Math.max(1, Math.round((I - px * x0) / py + (where === 'out' ? 2 + g.int(0, 3) : -(2 + g.int(0, 3)))));
        if (px * x0 + py * y0 === I) y0 += 1;
      }
      var cost = px * x0 + py * y0;
      var verdict = cost < I ? 'in' : cost > I ? 'out' : 'on';
      var nm = g.pick([['food', 'clothing'], ['coffees', 'snacks'], ['movie tickets', 'concert tickets'], ['books', 'games']]);
      return {
        data: { I: I, px: px, py: py, x0: x0, y0: y0 },
        text: T`A student has \(I = \$${I}\) a month to spend on ${nm[0]} (\(X\), \(P_X = \$${px}\)) and ${nm[1]} (\(Y\), \(P_Y = \$${py}\)).`,
        steps: [
          D.num('xi', T`What is the \(X\)-intercept of the budget line (the most \(X\) she can buy)?`, xi, {
            post: 'units of X', hint: T`Spend everything on \(X\): \(I/P_X\).`,
            mistakes: [[yi, T`That is \(I/P_Y\), the \(Y\)-intercept. The \(X\)-intercept is \(I/P_X\).`]] }),
          D.num('yi', T`What is the \(Y\)-intercept?`, yi, {
            post: 'units of Y', hint: T`Spend everything on \(Y\): \(I/P_Y\).`,
            mistakes: [[xi, T`That is \(I/P_X\), the \(X\)-intercept.`]] }),
          D.num('slope', T`What is the slope of the budget line, with \(X\) on the horizontal axis?`, slope, {
            hint: T`The slope is \(-P_X/P_Y\): the units of \(Y\) given up for one more unit of \(X\).`,
            mistakes: [
              [px / py, 'The budget line slopes down: buying more X means buying less Y. Keep the minus sign.'],
              [-py / px, T`Upside down. The slope is \(-P_X/P_Y = -${px}/${py}\).`]
            ] }),
          D.num('cost', T`How much does the bundle \((X, Y) = (${x0}, ${y0})\) cost?`, cost, {
            pre: '$', hint: T`Cost \(= P_X X + P_Y Y\).`,
            mistakes: [[py * x0 + px * y0, 'The prices are swapped: multiply X by its own price and Y by its own price.']] }),
          D.pick('where', 'Where is that bundle?', [['in', 'Inside the budget set, with money left over'], ['on', 'Exactly on the budget line'], ['out', 'Outside the budget set: she cannot afford it']], verdict, {
            uses: ['cost'], carry: function (v) { return v.cost < I ? 'in' : v.cost > I ? 'out' : 'on'; },
            hint: T`Compare the cost from step 4 with her income of $${I}.` })
        ],
        solution: [
          T`Budget line: \(${px}X + ${py}Y = ${I}\).`,
          T`Intercepts: \(X = ${I}/${px} = ${N(xi)}\) and \(Y = ${I}/${py} = ${N(yi)}\).`,
          T`Slope: \(-P_X/P_Y = -${px}/${py} = ${N(slope)}\). One more unit of \(X\) costs ${N(-slope)} units of \(Y\).`,
          T`The bundle costs \(${px}(${x0}) + ${py}(${y0}) = \$${cost}\), against income $${I}, so it is ${verdict === 'in' ? 'inside the budget set, with $' + (I - cost) + ' left over' : verdict === 'out' ? 'outside the budget set' : 'exactly on the budget line'}.`
        ]
      };
    }
  });

  /* ---- 2. Cobb-Douglas optimum (Example 2.3, Section 2.5.1) ---- */
  D.add(2, {
    id: 'cobb-douglas',
    title: 'Cobb-Douglas optimum',
    gen: function (g) {
      var ab = g.pick([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]]);
      var al = ab[0], be = ab[1], s = al + be;
      var px = g.int(1, 8), py = g.int(1, 8);
      var k = g.int(1, 4);
      var I = s * px * py * k;
      if (I < 40) { k = Math.ceil(40 / (s * px * py)); I = s * px * py * k; }
      var X = al * py * k, Y = be * px * k;
      var spendX = al * I / s;
      var ufun;
      if (g.chance(0.5)) ufun = 'U = ' + (al === 1 ? 'X' : 'X^{' + al + '}') + (be === 1 ? 'Y' : 'Y^{' + be + '}');
      else ufun = T`U = X^{${U.frac(al, s)}}Y^{${U.frac(be, s)}}`.replace(/\\tfrac\{(\d+)\}\{(\d+)\}/g, '$1/$2');
      var mrs = -(al / be) * (Y / X);
      var spendMist = [[be * I / s, T`Those are the shares the wrong way round. The share spent on \(X\) is \(\alpha/(\alpha+\beta)\), where \(\alpha\) is the exponent on \(X\).`]];
      if (al !== be) spendMist.push([I / 2, 'Half of income goes to each good only when the two exponents are equal. Here they are not.']);
      return {
        data: { al: al, be: be, I: I, px: px, py: py },
        text: T`A consumer has utility \(${ufun}\), income \(I = \$${I}\), and faces prices \(P_X = \$${px}\) and \(P_Y = \$${py}\).`,
        steps: [
          D.num('sx', T`How much of her income does she spend on \(X\) at her optimum?`, spendX, {
            pre: '$', hint: T`With Cobb-Douglas utility \(X^\alpha Y^\beta\), the share of income spent on \(X\) is \(\alpha/(\alpha+\beta)\).`, mistakes: spendMist }),
          D.num('x', T`How many units of \(X\) does she buy?`, X, {
            post: 'units', uses: ['sx'], carry: function (v) { return v.sx / px; },
            hint: T`Divide spending on \(X\) by \(P_X\).`,
            mistakes: [[spendX / py, T`Divide spending on \(X\) by the price of \(X\), $${px}, not the price of \(Y\).`], [spendX, 'That is spending on X in dollars. Divide by the price to get units.']] }),
          D.num('y', T`How many units of \(Y\) does she buy?`, Y, {
            post: 'units', uses: ['x'], carry: function (v) { return (I - px * v.x) / py; },
            hint: T`The rest of her income goes to \(Y\): \(Y^* = (I - P_X X^*)/P_Y\).`,
            mistakes: [[(I - px * X), 'That is the money left for Y. Divide it by the price of Y.']] }),
          D.num('mrs', 'Check: what is the MRS at her optimal bundle? Give it with its sign.', mrs, {
            uses: ['x', 'y'], carry: function (v) { return -(al / be) * (v.y / v.x); },
            hint: T`For Cobb-Douglas, \(MRS = -\dfrac{\alpha}{\beta}\dfrac{Y}{X}\). At an interior optimum it equals \(-P_X/P_Y\).`,
            mistakes: [[-mrs, 'Keep the minus sign: MRS = −MUX/MUY.'], [-(be / al) * (Y / X), 'The exponent ratio is upside down: alpha (on X) goes on top.']] })
        ],
        solution: [
          T`Tangency \(\dfrac{\alpha}{\beta}\dfrac{Y}{X} = \dfrac{P_X}{P_Y}\) plus the budget line give fixed spending shares: \(P_X X^* = \dfrac{\alpha}{\alpha+\beta} I = \dfrac{${al}}{${s}}(${I}) = \$${N(spendX)}\).`,
          T`\(X^* = ${N(spendX)}/${px} = ${X}\).`,
          T`\(Y^* = \dfrac{\beta}{\alpha+\beta}\dfrac{I}{P_Y} = \dfrac{${N(I - spendX)}}{${py}} = ${Y}\). Check: \(${px}(${X}) + ${py}(${Y}) = ${I}\).`,
          T`\(MRS = -\dfrac{${al}}{${be}}\cdot\dfrac{${Y}}{${X}} = ${N(mrs, 4)} = -P_X/P_Y = -${px}/${py}\), so the bundle is a tangency.`
        ]
      };
    }
  });

  /* ---- 3. Perfect substitutes: a corner (Example 2.5) ---- */
  D.add(2, {
    id: 'substitutes',
    title: 'Perfect substitutes',
    gen: function (g) {
      var a, b, px, py, trap = g.chance(0.5), guard = 0;
      do {
        a = g.int(1, 5); b = g.int(1, 5); px = g.int(1, 10); py = g.int(1, 10);
        guard++;
      } while (guard < 200 && (a * py === b * px || (trap && !((a > b && a / px < b / py) || (b > a && b / py < a / px)))));
      var I = px * py * g.int(2, 6);
      var rx = a / px, ry = b / py;
      var which = rx > ry ? 'x' : 'y';
      var X = which === 'x' ? I / px : 0, Y = which === 'y' ? I / py : 0;
      var higherMU = a > b ? 'x' : b > a ? 'y' : null;
      var whichMist = [['both', 'With perfect substitutes the indifference curves are straight lines, so the best bundle is a corner unless the MU per dollar happens to be equal. Here it is not.']];
      if (higherMU && higherMU !== which) whichMist.push([higherMU, 'That good has the higher marginal utility, but it also costs more. Compare marginal utility per dollar, MU/P.']);
      var Ustr = 'U = ' + U.poly([a, 'X'], [b, 'Y']);
      return {
        data: { a: a, b: b, px: px, py: py, I: I },
        text: T`A consumer treats two goods as perfect substitutes: \(${Ustr}\). Her income is $${I}, \(P_X = \$${px}\) and \(P_Y = \$${py}\).`,
        steps: [
          D.num('rx', T`Marginal utility per dollar spent on \(X\), \(MU_X/P_X\).`, rx, { hint: T`\(MU_X = ${a}\) at every bundle. Divide by \(P_X\).`, mistakes: [[px / a, 'Upside down: divide the marginal utility by the price.']] }),
          D.num('ry', T`Marginal utility per dollar spent on \(Y\), \(MU_Y/P_Y\).`, ry, { hint: T`\(MU_Y = ${b}\) at every bundle. Divide by \(P_Y\).`, mistakes: [[py / b, 'Upside down: divide the marginal utility by the price.']] }),
          D.pick('which', 'What does she buy?', [['x', 'Only X'], ['y', 'Only Y'], ['both', 'Some of each']], which, {
            uses: ['rx', 'ry'], carry: function (v) { return v.rx > v.ry ? 'x' : v.ry > v.rx ? 'y' : 'both'; },
            hint: 'Every dollar goes to the good with the higher MU per dollar.', mistakes: whichMist }),
          D.num('x', T`How many units of \(X\) does she buy?`, X, {
            post: 'units', uses: ['which'], carry: function (v) { return v.which === 'x' ? I / px : v.which === 'y' ? 0 : NaN; },
            hint: T`If she buys only \(X\), she buys \(I/P_X\); if only \(Y\), zero.` }),
          D.num('y', T`How many units of \(Y\) does she buy?`, Y, {
            post: 'units', uses: ['which'], carry: function (v) { return v.which === 'y' ? I / py : v.which === 'x' ? 0 : NaN; },
            hint: T`If she buys only \(Y\), she buys \(I/P_Y\); if only \(X\), zero.` })
        ],
        solution: [
          T`\(MU_X/P_X = ${a}/${px} = ${N(rx, 3)}\) and \(MU_Y/P_Y = ${b}/${py} = ${N(ry, 3)}\).`,
          T`The same comparison with the MRS: \(|MRS| = ${a}/${b} = ${N(a / b, 3)}\) at every bundle, against \(P_X/P_Y = ${N(px / py, 3)}\).`,
          T`A dollar buys more utility on \(${which === 'x' ? 'X' : 'Y'}\), so she spends everything there: \((X^*, Y^*) = (${N(X)}, ${N(Y)})\), a corner. Utility is \(${N(a * X + b * Y)}\), against \(${N(which === 'x' ? b * I / py : a * I / px)}\) at the other corner.`
        ]
      };
    }
  });

  /* ---- 4. Perfect complements: the kink (Example 2.6, Table 2.1) ---- */
  D.add(2, {
    id: 'complements',
    title: 'Perfect complements',
    gen: function (g) {
      var a = g.int(1, 3), b = g.int(1, 3);
      var px = g.int(1, 10), py = g.int(1, 10), k = g.int(2, 10);
      var X = b * k, Y = a * k;
      var I = px * X + py * Y;
      var ratio = a / b;
      var Ustr = T`U = \min(${a === 1 ? '' : a}X,\ ${b === 1 ? '' : b}Y)`;
      return {
        data: { a: a, b: b, px: px, py: py, I: I },
        text: T`A consumer has utility \(${Ustr}\): the goods are perfect complements. Her income is $${I}, \(P_X = \$${px}\) and \(P_Y = \$${py}\).`,
        steps: [
          D.num('ratio', T`At her optimum (the kink), how many units of \(Y\) does she buy per unit of \(X\)?`, ratio, {
            hint: T`The kinks lie where the two terms inside the min are equal: \(${a === 1 ? '' : a}X = ${b === 1 ? '' : b}Y\). Solve for \(Y/X\).`,
            mistakes: [[b / a, T`Upside down. From \(${a}X = ${b}Y\), \(Y = \tfrac{${a}}{${b}}X\).`]] }),
          D.num('x', T`How many units of \(X\) does she buy?`, X, {
            post: 'units', uses: ['ratio'], carry: function (v) { return I / (px + py * v.ratio); },
            hint: T`Substitute \(Y = ${N(ratio, 4)}X\) into the budget line \(${px}X + ${py}Y = ${I}\).`,
            mistakes: [[I / (px + py), 'That treats the goods as used one-for-one. Use the kink condition from step 1.'], [I / px, 'Spending everything on X leaves no Y, and with complements extra X without Y adds no utility.']] }),
          D.num('y', T`How many units of \(Y\) does she buy?`, Y, {
            post: 'units', uses: ['x'], carry: function (v) { return (I - px * v.x) / py; },
            hint: T`Use the kink condition, or what is left of the budget: \((I - P_X X^*)/P_Y\).` }),
          D.num('u', 'What utility does she reach?', a * X, {
            uses: ['x', 'y'], carry: function (v) { return Math.min(a * v.x, b * v.y); },
            hint: T`Put her bundle into \(${Ustr}\). At the kink both terms are equal.` })
        ],
        solution: [
          T`Kink: \(${a}X = ${b}Y\), so \(Y = ${N(ratio, 4)}X\).`,
          T`Budget: \(${px}X + ${py}(${N(ratio, 4)}X) = ${I}\), so \(${N(px + py * ratio, 4)}X = ${I}\) and \(X^* = ${X}\).`,
          T`\(Y^* = ${N(ratio, 4)} \times ${X} = ${Y}\). Check: \(${px}(${X}) + ${py}(${Y}) = ${I}\).`,
          T`\(U = \min(${a * X}, ${b * Y}) = ${a * X}\).`
        ]
      };
    }
  });
  /* ---- 5. Working backward: recover a price, then check tangency (Example 2.4, Practice Question 19) ---- */
  D.add(2, {
    id: 'backward',
    title: 'Working backward',
    gen: function (g) {
      var px = g.pick([1, 2, 4, 5]), py = g.pick([2, 4, 5, 10]);
      while (py === px) py = g.pick([2, 4, 5, 10]);
      var k = g.int(2, 6), I = 2 * px * py * k;
      var X = I / (2 * px), Y = I / (2 * py);        // the optimum at these prices: half of income on each good
      var fits = g.chance(0.6);
      if (!fits) {                                   // slide along the same budget line, so the price still comes out the same
        var j = g.pick([-1, 1]) * g.int(1, Math.max(1, Math.floor((Y - 1) / px)));
        if (Y - px * j <= 0 || X + py * j <= 0) j = -j;
        X = X + py * j; Y = Y - px * j;
      }
      var mrs = Y / X, ratio = px / py, ok = Math.abs(mrs - ratio) < 1e-9;
      return {
        data: { I: I, px: px, py: py, X: X, Y: Y },
        text: T`A consumer has \(U = X^{1/2}Y^{1/2}\), income \(I = \$${I}\) and \(P_Y = \$${py}\). We observe her buying \((X, Y) = (${X}, ${Y})\), but we do not know the price of \(X\).`,
        steps: [
          D.num('px', T`Assume she spends her whole income. What must \(P_X\) be?`, px, {
            pre: '$', hint: T`Budget exhaustion: \(P_X(${X}) + ${py}(${Y}) = ${I}\). Solve for \(P_X\).`,
            mistakes: [[I / X, T`That gives all of her income to \(X\). Subtract what she spends on \(Y\) first: \(${py} \times ${Y} = ${py * Y}\).`]] }),
          D.num('mrs', T`What is \(|MRS|\) at her bundle?`, mrs, {
            hint: T`For \(U = X^{1/2}Y^{1/2}\), \(MRS = -Y/X\), so \(|MRS| = Y/X\).`,
            mistakes: [[X / Y, T`Upside down: \(|MRS| = MU_X/MU_Y = Y/X\).`], [-mrs, 'This step asks for the size of the MRS, |MRS|, which is positive.']] }),
          D.pick('opt', T`Is \((${X}, ${Y})\) her optimum at that price?`, [['yes', 'Yes: both conditions hold'], ['no', 'No: the bundle exhausts her budget, but tangency fails']], ok ? 'yes' : 'no', {
            uses: ['px', 'mrs'],
            hint: T`Compare \(|MRS|\) with \(P_X/P_Y\). Budget exhaustion alone always produces some price; only if tangency also holds is the bundle her best choice.`,
            mistakes: ok ? [['no', T`Check again: \(|MRS| = ${N(mrs, 3)}\) and \(P_X/P_Y = ${px}/${py} = ${N(ratio, 3)}\) are equal.`]]
              : [['yes', T`Budget exhaustion holds, but \(|MRS| = ${N(mrs, 3)}\) is not equal to \(P_X/P_Y = ${N(ratio, 3)}\), so a better bundle on the same line exists.`]] })
        ],
        solution: [
          T`Budget exhaustion: \(${X}P_X + ${py}(${Y}) = ${I}\), so \(${X}P_X = ${I - py * Y}\) and \(P_X = \$${px}\).`,
          T`Tangency check: \(|MRS| = Y/X = ${Y}/${X} = ${N(mrs, 3)}\), while \(P_X/P_Y = ${px}/${py} = ${N(ratio, 3)}\).`,
          ok ? T`The two are equal, so \((${X}, ${Y})\) is her optimum at \(P_X = \$${px}\). (She spends half her income on each good, as Cobb-Douglas with equal exponents says.)`
            : T`They differ, so \((${X}, ${Y})\) cannot be her best choice at this price: she should buy ${mrs > ratio ? 'more X and less Y' : 'less X and more Y'}. Her optimum is \((${I / (2 * px)}, ${I / (2 * py)})\).`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
