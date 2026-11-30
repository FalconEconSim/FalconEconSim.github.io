/* Week 3 practice problems: demand, substitution and income effects
 * (textbook chapter 3). The decomposition follows the chapter exactly
 * (Section 3.5, Example 3.2): A is the old optimum, B the new optimum, and C
 * is the tangency at the NEW prices on the ORIGINAL indifference curve U1.
 * SE = XC - XA, IE = XB - XC, total = XB - XA. Do not change C to the
 * "old bundle stays affordable" construction. */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  function divisors(k, lo, hi) { var r = []; for (var d = lo; d <= hi; d++) if (k % d === 0) r.push(d); return r; }
  function lcm(a, b) { return a / U.gcd(a, b) * b; }

  /* ---- 1. The demand function and a change in quantity demanded (Example 3.1) ---- */
  D.add(3, {
    id: 'demand-fn',
    title: 'Demand from Cobb-Douglas',
    gen: function (g) {
      var ab = g.pick([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2]]);
      var al = ab[0], be = ab[1], s = al + be;
      var base = g.pick([12, 24, 30, 36, 60]);
      var k = al * base, I = s * base;
      var dv = divisors(k, 2, 12);
      var p1 = g.pick(dv), p2 = g.pick(dv);
      while (p2 === p1) p2 = g.pick(dv);
      var dy = divisors(be * base, 1, 12), py = g.pick(dy);
      var x1 = k / p1, x2 = k / p2, yv = be * base / py;
      var ufun = (al === be) ? T`U = X^{1/2}Y^{1/2}` : 'U = ' + (al === 1 ? 'X' : 'X^{' + al + '}') + (be === 1 ? 'Y' : 'Y^{' + be + '}');
      var up = p2 > p1;
      return {
        data: { al: al, be: be, I: I, p1: p1, p2: p2, py: py },
        text: T`Maria has utility \(${ufun}\), an income of $${I} a month, and pays \(P_Y = \$${py}\) for good \(Y\). The price of good \(X\) changes from $${p1} to $${p2}.`,
        steps: [
          D.num('k', T`Her demand for \(X\) can be written \(X^* = k/P_X\). What is \(k\)?`, k, {
            hint: T`Spending on \(X\) is a fixed share of income: \(P_X X^* = \dfrac{\alpha}{\alpha+\beta} I\).`,
            mistakes: [[be * I / s, T`That is the share of income spent on \(Y\). The share on \(X\) is \(\alpha/(\alpha+\beta)\) with \(\alpha\) the exponent on \(X\).`], [I, 'She does not spend all her income on X: only the share alpha/(alpha+beta).'], [I / 2, 'Half of income goes to X only when the two exponents are equal.']] }),
          D.num('x1', T`How many units of \(X\) does she buy at $${p1}?`, x1, {
            post: 'units', uses: ['k'], carry: function (v) { return v.k / p1; }, hint: T`\(X^* = k/P_X\) with \(P_X = ${p1}\).` }),
          D.num('x2', T`How many at $${p2}?`, x2, {
            post: 'units', uses: ['k'], carry: function (v) { return v.k / p2; }, hint: T`\(X^* = k/P_X\) with \(P_X = ${p2}\).` }),
          D.num('dx', T`By how much does her quantity of \(X\) change? (Use a minus sign for a fall.)`, x2 - x1, {
            post: 'units', uses: ['x1', 'x2'], carry: function (v) { return v.x2 - v.x1; }, hint: 'New quantity minus old quantity.' }),
          D.num('dy', T`By how much does her quantity of \(Y\) change?`, 0, {
            post: 'units', hint: T`Write out her demand for \(Y\). Does \(P_X\) appear in it?`,
            mistakes: [[x1 - x2, 'Her demand for Y is beta I/((alpha+beta) PY), which does not depend on PX. With Cobb-Douglas utility, spending on each good is a fixed share of income.'], [x2 - x1, 'That is the change in X. Her demand for Y, beta I/((alpha+beta) PY), does not contain PX at all.']] }),
          D.pick('kind', T`The change in the price of \(X\) causes`, [['qd', 'a movement along her demand curve for X (a change in quantity demanded)'], ['shift', 'a shift of her demand curve for X (a change in demand)']], 'qd', {
            hint: 'Is the thing that changed the good’s own price, or something else?',
            mistakes: [['shift', 'A change in the good’s own price moves her along the demand curve. Income, other prices and tastes shift it.']] })
        ],
        solution: [
          T`Spending shares: \(P_X X^* = \dfrac{${al}}{${s}}(${I}) = ${k}\), so \(X^* = ${k}/P_X\) and \(k = ${k}\).`,
          T`At $${p1}: \(X^* = ${k}/${p1} = ${N(x1)}\). At $${p2}: \(X^* = ${k}/${p2} = ${N(x2)}\). The change is \(${N(x2 - x1)}\) units: she buys ${up ? 'less' : 'more'} \(X\) when it is ${up ? 'dearer' : 'cheaper'}.`,
          T`Her demand for \(Y\) is \(Y^* = \dfrac{${be}}{${s}}\cdot\dfrac{${I}}{P_Y} = ${N(yv)}\) whatever \(P_X\) is, so \(Y\) does not change.`,
          'Only the good’s own price changed, so this is a movement along her demand curve: a change in quantity demanded.'
        ]
      };
    }
  });

  /* ---- 2. The full substitution / income decomposition (Example 3.2) ---- */
  D.add(3, {
    id: 'se-ie',
    title: 'Substitution and income effects',
    gen: function (g) {
      var pair = g.pick([[2, 1], [4, 1], [1, 4], [8, 2], [2, 8], [9, 4], [4, 9], [3, 1], [1, 3], [4, 2], [2, 4], [12, 3], [3, 12], [6, 3]]);
      var p0 = pair[0], p1 = pair[1];
      var py = g.int(1, 6);
      var L = lcm(lcm(2 * p0, 2 * p1), 2 * py);
      var I = L * Math.max(1, Math.round(g.int(40, 160) / L));
      var xa = I / (2 * p0), ya = I / (2 * py), xb = I / (2 * p1);
      var u1 = xa * ya;
      var xc = I / (2 * Math.sqrt(p0 * p1));
      var yc = (p1 / py) * xc;
      var se = xc - xa, ie = xb - xc, tot = xb - xa;
      var slutX = (p1 * xa + py * ya) / (2 * p1);
      var fall = p1 < p0;
      var clean = Math.abs(xc - Math.round(xc)) < 1e-9;
      return {
        data: { I: I, p0: p0, p1: p1, py: py },
        text: T`Maria has utility \(U = X^{1/2}Y^{1/2}\) and income $${I}. Good \(Y\) costs $${py}. The price of \(X\) ${fall ? 'falls' : 'rises'} from $${p0} to $${p1}. Split the change in her purchases of \(X\) into the substitution effect and the income effect, as in Section 3.5.`,
        steps: [
          D.num('xa', T`Bundle A: how much \(X\) does she buy at the old price?`, xa, {
            post: 'units', hint: T`With \(U = X^{1/2}Y^{1/2}\) she spends half her income on each good: \(X^* = I/(2P_X)\).`,
            mistakes: [[I / p0, 'She spends only half her income on X: X* = I/(2PX).']] }),
          D.num('xb', T`Bundle B: how much \(X\) at the new price, same income?`, xb, {
            post: 'units', hint: T`\(X^* = I/(2P_X)\) with the new price.`, mistakes: [[I / p1, 'Half her income goes to X: X* = I/(2PX).']] }),
          D.num('tot', T`Total effect on \(X\), \(X_B - X_A\).`, tot, {
            post: 'units', uses: ['xa', 'xb'], carry: function (v) { return v.xb - v.xa; }, hint: 'New quantity minus old quantity, with its sign.' }),
          D.num('xc', T`Bundle C: how much \(X\) at the compensated bundle? It is on her original indifference curve, at the new price ratio.`, xc, {
            post: 'units', uses: ['xa'], carry: function (v) { return Math.sqrt(v.xa * ya * py / p1); },
            note: clean ? null : 'Round to 2 decimal places.',
            hint: T`Two equations: the tangency at the new prices, \(Y/X = P_X/P_Y = ${p1}/${py}\), and the old utility, \(XY = X_A Y_A = ${N(u1)}\). Substitute the first into the second: \(X \cdot \tfrac{${p1}}{${py}}X = ${N(u1)}\) has \(X^2\) in it, which is why the answer is a square root.`,
            mistakes: [
              [slutX, T`That keeps the old bundle A just affordable at the new prices (income ${N(p1 * xa + py * ya)}). This course holds utility constant instead: C is the tangency on the original indifference curve, \(XY = ${N(u1)}\).`],
              [xb, 'That is bundle B. C uses the new price ratio but keeps her on the old indifference curve U1, with less income.'],
              [xa, 'That is bundle A. C uses the new price ratio, so it is a different point on the old indifference curve.']
            ] }),
          D.num('se', T`Substitution effect on \(X\), \(SE = X_C - X_A\).`, se, {
            post: 'units', uses: ['xa', 'xc'], carry: function (v) { return v.xc - v.xa; },
            hint: 'The move from A to C, along the original indifference curve. Its sign is always opposite to the price change.',
            mistakes: [[xb - xc, 'That is C to B, the income effect. The substitution effect is the move from A to C.'], [tot, 'That is the total effect, A to B. The substitution effect stops at C.']] }),
          D.num('ie', T`Income effect on \(X\), \(IE = X_B - X_C\).`, ie, {
            post: 'units', uses: ['xb', 'xc'], carry: function (v) { return v.xb - v.xc; },
            hint: 'The move from C to B, a parallel shift of the budget line at the new prices.',
            mistakes: [[se, 'That is A to C, the substitution effect. The income effect is C to B.']] })
        ],
        solution: [
          T`A: \(X_A = ${I}/(2\times${p0}) = ${N(xa)}\), \(Y_A = ${I}/(2\times${py}) = ${N(ya)}\). Staying on \(U_1\) means \(XY = ${N(u1)}\).`,
          T`B: \(X_B = ${I}/(2\times${p1}) = ${N(xb)}\) (and \(Y_B = ${N(ya)}\)). Total effect: \(${N(xb)} - ${N(xa)} = ${N(tot)}\).`,
          T`C: tangency at the new prices gives \(Y = \tfrac{${p1}}{${py}}X\). Put it into \(XY = ${N(u1)}\): \(\tfrac{${p1}}{${py}}X^2 = ${N(u1)}\), so \(X_C = \sqrt{${N(u1 * py / p1, 4)}} \approx ${N(xc)}\) and \(Y_C \approx ${N(yc)}\). It costs \(${p1}(${N(xc)}) + ${py}(${N(yc)}) \approx \$${N(p1 * xc + py * yc)}\) at the new prices.`,
          T`\(SE = ${N(xc)} - ${N(xa)} = ${N(se)}\) and \(IE = ${N(xb)} - ${N(xc)} = ${N(ie)}\). Check: \(${N(se)} + ${N(ie)} = ${N(tot)}\). The price ${fall ? 'fell and the SE is positive' : 'rose and the SE is negative'}; the IE has the same sign, so \(X\) is a normal good, as it always is with Cobb-Douglas utility.`
        ]
      };
    }
  });

  /* ---- 3. Reading the effects: normal, inferior or Giffen (Sections 3.6 and 3.7) ---- */
  D.add(3, {
    id: 'classify',
    title: 'Normal, inferior or Giffen',
    gen: function (g) {
      var kind = g.pick(['normal', 'inferior', 'giffen']);
      var fall = g.chance(0.6);
      var xa = g.int(10, 40);
      var seM = g.int(4, 15), ieM;
      if (kind === 'normal') ieM = g.int(1, 12);
      else if (kind === 'inferior') ieM = g.int(1, seM - 1);
      else ieM = seM + g.int(1, 6);
      var sgn = fall ? 1 : -1;
      var se = sgn * seM;
      var ie = kind === 'normal' ? sgn * ieM : -sgn * ieM;
      if (!fall && xa + se + ie <= 0) xa += 30;
      if (!fall && xa + se <= 0) xa += 30;
      var xc = xa + se, xb = xc + ie, tot = xb - xa;
      var good = g.pick(['bus rides', 'instant noodles', 'movie tickets', 'rice', 'gym visits']);
      var p0 = g.int(2, 6), p1 = fall ? p0 - 1 : p0 + 1;
      function classOf(s, i) {
        var f = s > 0;                      // sign of SE tells the direction of the price change
        var normal = f ? i > 0 : i < 0;
        if (normal) return 'normal';
        return Math.abs(i) > Math.abs(s) ? 'giffen' : 'inferior';
      }
      var mk = { normal: [['inferior', 'For an inferior good the income effect works against the substitution effect. Here they have the same sign.'], ['giffen', 'A Giffen good needs an income effect opposite to the SE and larger than it. Here the two effects point the same way.']],
        inferior: [['normal', 'The income effect has the opposite sign to the substitution effect, so the good is inferior.'], ['giffen', 'Inferior is not the same as Giffen. The income effect is smaller than the substitution effect, so the total effect still has the usual sign and demand slopes down.']],
        giffen: [['normal', 'The income effect works against the substitution effect, so the good is not normal.'], ['inferior', 'It is inferior, but more than that: the income effect outweighs the substitution effect, so quantity moves the same way as the price. That makes it a Giffen good.']] };
      return {
        data: { xa: xa, xc: xc, xb: xb, fall: fall },
        text: T`The price of ${good} ${fall ? 'falls' : 'rises'} from $${p0} to $${p1}. Jordan's original bundle A has ${xa} ${good}. The compensated bundle C (the new price ratio, on his original indifference curve) has ${xc}, and his new bundle B has ${xb}.`,
        steps: [
          D.num('se', 'Substitution effect, in units.', se, { post: 'units', hint: T`\(SE = X_C - X_A\).`, mistakes: [[ie, 'That is C to B, the income effect.'], [-se, 'Take C minus A, in that order.']] }),
          D.num('ie', 'Income effect, in units.', ie, { post: 'units', hint: T`\(IE = X_B - X_C\).`, mistakes: [[se, 'That is A to C, the substitution effect.'], [-ie, 'Take B minus C, in that order.']] }),
          D.num('tot', 'Total effect, in units.', tot, { post: 'units', uses: ['se', 'ie'], carry: function (v) { return v.se + v.ie; }, hint: T`\(X_B - X_A = SE + IE\).` }),
          D.pick('kind', T`For Jordan, ${good} are`, [['normal', 'a normal good'], ['inferior', 'an inferior good, but not Giffen (demand still slopes down)'], ['giffen', 'a Giffen good (demand slopes up)']], kind, {
            uses: ['se', 'ie'], carry: function (v) { return classOf(v.se, v.ie); },
            hint: 'Compare the sign of the IE with the SE, then compare their sizes. The table at the start of Section 3.6 lists all three cases.', mistakes: mk[kind] })
        ],
        solution: [
          T`\(SE = X_C - X_A = ${xc} - ${xa} = ${se}\). It has the opposite sign to the price change, as it always does.`,
          T`\(IE = X_B - X_C = ${xb} - ${xc} = ${ie}\). Total \(= ${se} + (${ie}) = ${tot}\).`,
          kind === 'normal' ? 'The income effect has the same sign as the substitution effect, so the effects reinforce: a normal good.'
            : kind === 'inferior' ? T`The income effect has the opposite sign but is smaller (\(${Math.abs(ie)} < ${Math.abs(se)}\)), so the total still moves opposite to the price: an ordinary inferior good, with a downward-sloping demand curve.`
            : T`The income effect has the opposite sign and is larger (\(${Math.abs(ie)} > ${Math.abs(se)}\)), so quantity moves the same way as the price: a Giffen good, whose demand curve slopes up.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
