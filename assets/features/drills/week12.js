/* Week 12 practice problems: adverse selection and moral hazard (textbook
 * chapter 12). Lemons: E[WTP] = p bP + (1-p) bL, pooling iff E[WTP] >= the
 * peach reservation price, critical share p* (12.2.3, Example 12.1).
 * Insurance: each $1 of coverage is worth its expected payout plus a risk
 * premium of 10 cents (12.3.1, Example 12.2). Linear contracts w = w0 + beta pi,
 * pi = A e, c(e) = k e^2, PC binds (12.5.3); with luck, CE = E[pay] - r Var/2
 * and beta* = (A^2/2k)/(A^2/2k + r sigma^2) (12.6.2). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. The market for lemons (Section 12.2) ---- */
  D.add(12, {
    id: 'lemons',
    title: 'The market for lemons',
    gen: function (g) {
      var sL = g.int(5, 15) * 100, bL = sL + g.int(1, 4) * 100;
      var sP = bL + g.int(2, 12) * 100, bP = sP + g.int(2, 8) * 100;
      var ps = (sP - bL) / (bP - bL), p;
      do { p = g.int(6, 19) * 0.05; } while (Math.abs(p - ps) < 0.03);
      p = Math.round(p * 100) / 100;
      var ew = p * bP + (1 - p) * bL;
      var pool = ew >= sP;
      var full = 100 * (p * (bP - sP) + (1 - p) * (bL - sL));
      var surplus = pool ? full : 100 * (1 - p) * (bL - sL);
      var table = '<div class="dr-tablewrap"><table class="dr-game"><caption>Used cars</caption><tr><td></td><th scope="col">Seller’s reservation price</th><th scope="col">Buyer’s willingness to pay</th></tr>' +
        '<tr><th scope="row">Lemon</th><td>' + U.usd(sL) + '</td><td>' + U.usd(bL) + '</td></tr>' +
        '<tr><th scope="row">Peach</th><td>' + U.usd(sP) + '</td><td>' + U.usd(bP) + '</td></tr></table></div>';
      return {
        data: { sL: sL, bL: bL, sP: sP, bP: bP, p: p },
        text: T`Each seller knows whether her used car is a lemon or a peach; buyers cannot tell. A share \(p = ${N(p)}\) of the cars are peaches.` + table,
        steps: [
          D.num('ew', 'The most a buyer will pay for a car picked at random.', ew, {
            pre: '$', hint: T`Expected value: \(p \times ${U.nc(bP)} + (1 - p) \times ${U.nc(bL)}\).`,
            mistakes: [[p * sP + (1 - p) * sL, 'Use the buyers’ values, not the sellers’ reservation prices.'], [(bP + bL) / 2, 'Weight each value by its share of the cars, not equally.']] }),
          D.num('ps', T`The critical share of peaches \(p^*\) at which buyers' expected value just covers the peach owner's reservation price.`, ps, {
            dp: 3, hint: T`Solve \(${U.nc(bL)} + (${U.nc(bP)} - ${U.nc(bL)})p^* = ${U.nc(sP)}\).`,
            mistakes: [[(bP - sP) / (bP - bL), 'Set the expected value equal to the peach owner’s reservation price, ' + U.usd(sP) + '.']] }),
          D.pick('out', 'What happens in this market?', [['pool', 'Pooling: both kinds of car sell at one price'], ['lemons', 'Only lemons trade: peach owners withdraw']], pool ? 'pool' : 'lemons', {
            uses: ['ew'], carry: function (v) { return v.ew >= sP ? 'pool' : 'lemons'; }, hint: 'Compare the buyers’ expected value with what a peach owner needs.',
            mistakes: pool ? [['lemons', 'Buyers’ expected value covers the peach owners’ reservation price, so peach owners stay and both types sell.']] : [['pool', 'Buyers will pay at most ' + U.usd(ew) + ', below the ' + U.usd(sP) + ' a peach owner needs, so peaches are withdrawn; buyers then expect only lemons.']] }),
          D.num('ts', 'Total gains from trade on 100 cars.', surplus, {
            pre: '$', uses: ['out'], carry: function (v) { return v.out === 'pool' ? full : 100 * (1 - p) * (bL - sL); },
            hint: 'Count the gain (buyer value minus seller value) on every car that is actually sold.',
            mistakes: pool ? [] : [[full, 'That counts the peaches too, but they are not sold.']] })
        ],
        solution: [
          T`\(E[WTP] = ${N(p)}(${U.nc(bP)}) + ${N(1 - p)}(${U.nc(bL)}) = ${U.nc(ew)}\).`,
          T`\(p^* = (${U.nc(sP)} - ${U.nc(bL)})/(${U.nc(bP)} - ${U.nc(bL)}) = ${N(ps, 3)}\). Here \(p = ${N(p)}\) is ${p > ps ? 'above' : 'below'} it.`,
          pool
            ? T`${U.usd(ew)} covers the ${U.usd(sP)} peach owners need, so the market pools; every car sells and the gains are \(100[${N(p)}(${bP - sP}) + ${N(1 - p)}(${bL - sL})]\) = ${U.usd(full)}, the same as with full information.`
            : T`${U.usd(ew)} is below ${U.usd(sP)}, so peach owners withdraw and only the ${N(100 * (1 - p))} lemons trade, for gains of ${U.usd(surplus)}. The ${U.usd(full - surplus)} the peaches would have added is a deadweight loss.`
        ]
      };
    }
  });

  /* ---- 2. Pooled insurance and the death spiral (Example 12.2) ---- */
  D.add(12, {
    id: 'insurance',
    title: 'Pooled insurance',
    gen: function (g) {
      var pl, ph, s, Lo, pool, valL, guard = 0;
      do {   // skip the knife-edge case where the low-risk value equals the pooled premium
        pl = g.pick([0.05, 0.1, 0.15, 0.2]); ph = Math.round((pl + g.pick([0.1, 0.15, 0.2, 0.3])) * 100) / 100;
        s = g.pick([0.5, 0.5, 0.6, 0.4]);
        Lo = g.pick([5000, 10000, 20000, 4000]);
        pool = Math.round((s * pl + (1 - s) * ph) * Lo * 100) / 100;
        valL = Math.round((pl + 0.1) * Lo * 100) / 100;
        guard++;
      } while (guard < 100 && Math.abs(valL - pool) < 0.02 * Lo);
      var drop = valL < pool;
      var newP = drop ? ph * Lo : pool;
      return {
        data: { pl: pl, ph: ph, s: s, L: Lo },
        text: T`${N(s * 100)}% of drivers are low-risk (accident probability ${N(pl)}) and the rest are high-risk (${N(ph)}). An accident costs ${U.usd(Lo)}. An insurer must charge everyone one premium for full coverage. Each driver values $1 of coverage at its expected payout plus a risk premium of 10 cents.`,
        steps: [
          D.num('pool', 'Break-even premium if every driver buys.', pool, {
            pre: '$', hint: 'The average accident probability across all drivers, times the loss.',
            mistakes: s !== 0.5 ? [[(pl + ph) / 2 * Lo, 'Weight each group by its share of drivers, not equally.']] : [] }),
          D.num('vl', 'The most a low-risk driver will pay for full coverage.', valL, {
            pre: '$', hint: T`(Her probability \(+\ 0.1\)) \(\times\) the loss.`,
            mistakes: [[pl * Lo, 'That is only her expected claim. She also values the protection: add the 10-cent risk premium per dollar of coverage.']] }),
          D.pick('buy', 'At the pooled premium, do low-risk drivers buy?', [['buy', 'Yes, they buy'], ['drop', 'No, they drop out']], drop ? 'drop' : 'buy', {
            uses: ['pool', 'vl'], carry: function (v) { return v.vl < v.pool ? 'drop' : 'buy'; }, hint: 'Compare step 2 with step 1.' }),
          D.num('np', 'The break-even premium once buyers have responded.', newP, {
            pre: '$', uses: ['buy'], carry: function (v) { return v.buy === 'drop' ? ph * Lo : pool; },
            hint: drop ? 'Only high-risk drivers are left in the pool.' : 'Everyone stays, so the pool does not change.',
            mistakes: drop ? [[pool, 'The low-risk drivers have left, so the insurer is now covering only high-risk drivers.']] : [] })
        ],
        solution: [
          T`Average probability \(${N(s)}(${N(pl)}) + ${N(1 - s)}(${N(ph)}) = ${N(s * pl + (1 - s) * ph, 3)}\), so the pooled premium is ${U.usd(pool)}.`,
          T`A low-risk driver values full coverage at \((${N(pl)} + 0.1) \times ${U.nc(Lo)}\) = ${U.usd(valL)}.`,
          drop
            ? T`${U.usd(valL)} < ${U.usd(pool)}, so low-risk drivers drop out. Only high-risk drivers remain and the premium jumps to \(${N(ph)} \times ${U.nc(Lo)}\) = ${U.usd(ph * Lo)}: the death spiral. Each low-risk driver loses ${U.usd(valL - pl * Lo)} of surplus she would have had at a fair price.`
            : T`${U.usd(valL)} \(\ge\) ${U.usd(pool)}, so low-risk drivers stay and the pooled premium of ${U.usd(pool)} holds.`
        ]
      };
    }
  });

  /* ---- 3. A linear incentive contract (Sections 12.5.2, 12.5.3) ---- */
  D.add(12, {
    id: 'contract',
    title: 'Incentive pay',
    gen: function (g) {
      var A = g.pick([10, 20, 40]), k = g.pick([1, 2, 5]);
      var be = g.pick([0.25, 0.5, 0.75, 1]);
      var Ub = g.pick([10, 20, 30, 50]);
      var e = A * be / (2 * k), pi = A * e;
      var w0 = Ub - (be * pi - k * e * e);
      var keep = pi - w0 - be * pi;
      var efb = A / (2 * k);
      return {
        data: { A: A, k: k, be: be, Ub: Ub },
        text: T`A CEO's effort \(e\) produces profit \(\pi = ${A}e\) (in $ millions) and costs her \(c(e) = ${k === 1 ? '' : k}e^2\). Her outside option is \(\bar U = ${Ub}\) and she is risk-neutral. The shareholders offer \(w = w_0 + ${N(be)}\pi\) and set the salary \(w_0\) so she just accepts.`,
        steps: [
          D.num('e', 'The effort she chooses.', e, {
            hint: T`She maximizes \(w_0 + ${N(be)}(${A}e) - ${k === 1 ? '' : k}e^2\). The salary drops out of the derivative.`,
            mistakes: [[A * be / k, T`The derivative of \(${k === 1 ? '' : k}e^2\) is \(${2 * k}e\).`], [efb, 'That is the first-best effort, which she chooses only when she keeps all the profit (beta = 1).']] }),
          D.num('pi', 'Profit.', pi, { uses: ['e'], carry: function (v) { return A * v.e; }, hint: T`\(\pi = ${A}e\).` }),
          D.num('w0', T`The salary \(w_0\).`, w0, {
            uses: ['e'], carry: function (v) { return Ub - (be * A * v.e - k * v.e * v.e); },
            hint: T`Her participation constraint binds: \(w_0 + ${N(be)}\pi - c(e) = ${Ub}\).`,
            mistakes: [[Ub, 'Her profit share already pays her part of what she needs; the salary makes up only the rest.'], [Ub - be * pi, 'Subtract her effort cost too: she needs pay minus effort cost to equal her outside option.']] }),
          D.num('keep', 'What the shareholders keep.', keep, {
            uses: ['pi', 'w0'], carry: function (v) { return v.pi - v.w0 - be * v.pi; }, hint: T`Profit minus her pay, \(w_0 + ${N(be)}\pi\).` }),
          D.num('efb', 'First-best effort (the effort that maximizes total surplus).', efb, {
            hint: T`Maximize \(${A}e - ${k === 1 ? '' : k}e^2\).`, mistakes: [[A / k, T`The derivative of \(${k === 1 ? '' : k}e^2\) is \(${2 * k}e\).`]] })
        ],
        solution: [
          T`Her first-order condition: \(${N(be * A)} - ${2 * k}e = 0\), so \(e = ${N(e)}\) and \(\pi = ${N(pi)}\).`,
          T`She gets \(${N(be)}(${N(pi)}) = ${N(be * pi)}\) from the share and bears effort cost \(${N(k * e * e)}\). The PC needs \(w_0 + ${N(be * pi)} - ${N(k * e * e)} = ${Ub}\), so \(w_0 = ${N(w0)}\)${w0 < 0 ? ', a fee she pays up front' : ''}.`,
          T`Shareholders keep \(${N(pi)} - (${N(w0)} + ${N(be * pi)}) = ${N(keep)}\). First-best effort solves \(${A} - ${2 * k}e = 0\): \(e = ${N(efb)}\)${be === 1 ? ', which the franchise contract (beta = 1) reaches' : ', more than she chooses with a share below 1'}.`
        ]
      };
    }
  });

  /* ---- 4. Incentives versus insurance: the best share (Section 12.6) ---- */
  D.add(12, {
    id: 'risk-share',
    title: 'Incentives versus insurance',
    gen: function (g) {
      var Ak = g.pick([[20, 2], [10, 1], [20, 1], [40, 4], [30, 3]]);
      var A = Ak[0], k = Ak[1], H = A * A / (2 * k);
      var r = g.pick([0.01, 0.02, 0.04, 0.05, 0.08]);
      var s2 = g.pick([400, 900, 1600, 2500, 3600]);
      var b0 = g.pick([0.5, 0.25, 0.75]);
      var v0 = b0 * b0 * s2, rp = 0.5 * r * v0;
      var bs = H / (H + r * s2);
      var es = A * bs / (2 * k);
      return {
        data: { A: A, k: k, r: r, s2: s2, b0: b0 },
        text: T`A CEO's profit is \(\pi = ${A}e + \varepsilon\), where luck \(\varepsilon\) has mean 0 and variance \(\sigma^2 = ${U.nc(s2)}\). Her effort costs \(c(e) = ${k === 1 ? '' : k}e^2\) and her pay is \(w = w_0 + \beta\pi\). She values risky pay at its certainty equivalent, \(CE = E[\text{pay}] - \tfrac12 r\,\text{Var}(\text{pay})\), with \(r = ${N(r)}\).`,
        steps: [
          D.num('var', T`The variance of her pay when \(\beta = ${N(b0)}\).`, v0, {
            hint: T`\(\text{Var}(w_0 + \beta\pi) = \beta^2\sigma^2\): the salary is certain and a share \(\beta\) of the luck lands in her pay.`,
            mistakes: [[b0 * s2, 'Square the share: the variance of beta times a random amount is beta squared times its variance.']] }),
          D.num('rp', T`Her risk premium at \(\beta = ${N(b0)}\).`, rp, {
            uses: ['var'], carry: function (v) { return 0.5 * r * v.var; }, hint: T`\(\tfrac12 r \times \text{Var}(\text{pay})\).`,
            mistakes: [[r * v0, 'Include the 1/2.']] }),
          D.num('bs', T`The shareholders' best share \(\beta^*\).`, bs, {
            dp: 3, hint: T`Total surplus \(= ${A}e - ${k === 1 ? '' : k}e^2 - \tfrac12 r\sigma^2\beta^2\) with \(e = ${N(A / (2 * k))}\beta\). Maximize over \(\beta\); the result is \(\beta^* = \dfrac{A^2/2k}{A^2/2k + r\sigma^2}\) with \(A^2/2k = ${N(H)}\).`,
            mistakes: [[1, 'Without luck the franchise (beta = 1) is best. With luck, a high share loads risk on the CEO, and the shareholders must pay her for carrying it.'], [1 / (1 + r * s2), T`The formula \(1/(1 + r\sigma^2)\) is for effort measured so that \(A^2/2k = 1\). Here \(A^2/2k = ${N(H)}\).`]] }),
          D.num('es', T`Her effort at \(\beta^*\).`, es, { uses: ['bs'], carry: function (v) { return A * v.bs / (2 * k); }, hint: T`\(e = \dfrac{${A}\beta}{${2 * k}}\).` })
        ],
        solution: [
          T`\(\text{Var}(\text{pay}) = ${N(b0)}^2 \times ${U.nc(s2)} = ${N(v0)}\), so the risk premium is \(\tfrac12(${N(r)})(${N(v0)}) = ${N(rp)}\).`,
          T`Her effort is \(e = ${N(A / (2 * k))}\beta\) whatever the luck. Total surplus \(= ${N(H)}\beta - ${N(H / 2)}\beta^2 - ${N(0.5 * r * s2)}\beta^2\); its derivative is zero at \(\beta^* = ${N(H)}/(${N(H)} + ${N(r * s2)}) = ${N(bs, 3)}\).`,
          T`Effort \(= ${N(A / (2 * k))} \times ${N(bs, 3)} = ${N(es, 3)}\). More risk aversion or noisier profit would lower \(\beta^*\).`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
