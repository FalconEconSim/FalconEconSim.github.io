/* Week 6 practice problems: costs (textbook chapter 6). Cost minimization by
 * MPL/MPK = w/r (6.3.2); short-run curves from STC = TFC + TVC (6.6); economic
 * profit subtracts opportunity costs (6.1); efficient scale where LAC is
 * lowest and LMC = LAC (Example 6.9). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. Cost minimization (Examples 6.2, 6.4) ---- */
  D.add(6, {
    id: 'cost-min',
    title: 'Cheapest input mix',
    gen: function (g) {
      var rr = g.pick([[2, 1], [1, 2], [3, 1], [1, 3], [1, 1], [4, 1], [3, 2], [2, 3]]);
      var sn = rr[0], sd = rr[1];
      var u = g.pick([1, 2, 3, 5]);
      var w = sn * sn * u, r = sd * sd * u;
      var A = g.pick([1, 2]);
      var k = g.int(1, 4);
      var L = sd * sd * k, K = sn * sn * k, q = A * sn * sd * k;
      var ratio = w / r;
      var TC = w * L + r * K, AC = TC / q;
      var Lwrong = q * sn / (A * sd);       // from K = (r/w) L
      var fstr = T`q = ${A === 1 ? '' : A}K^{1/2}L^{1/2}`;
      return {
        data: { A: A, w: w, r: r, q: q },
        text: T`A firm has \(${fstr}\). It pays a wage \(w = \$${w}\) per worker and a rental rate \(r = \$${r}\) per unit of capital, and must make \(q = ${q}\) units at the lowest cost.`,
        steps: [
          D.num('ratio', T`At the cost-minimizing bundle, how many units of capital per worker, \(K/L\)?`, ratio, {
            hint: T`For \(K^{1/2}L^{1/2}\), \(MP_L/MP_K = K/L\). Set it equal to \(w/r\).`,
            mistakes: [[r / w, T`Upside down. \(MP_L/MP_K = K/L\) must equal \(w/r = ${w}/${r}\): ${w > r ? 'labor is the dearer input here, so use more capital per worker' : 'labor is the cheaper input here, so use less capital per worker'}.`]] }),
          D.num('l', T`How many workers, \(L^*\)?`, L, {
            uses: ['ratio'], carry: function (v) { return q / (A * Math.sqrt(v.ratio)); },
            hint: T`Substitute \(K = (K/L)\,L\) into the output target \(${fstr} = ${q}\) and solve for \(L\).`,
            mistakes: [[Lwrong, 'That bundle uses the price ratio upside down, so it moves spending the wrong way. Check step 1.']] }),
          D.num('k', T`How much capital, \(K^*\)?`, K, {
            uses: ['ratio', 'l'], carry: function (v) { return v.ratio * v.l; }, hint: T`\(K^* = (K/L) \times L^*\).` }),
          D.num('tc', 'Total cost of making this output.', TC, {
            pre: '$', uses: ['l', 'k'], carry: function (v) { return w * v.l + r * v.k; }, hint: T`\(TC = wL^* + rK^*\).`,
            mistakes: [[w * K + r * L, 'The prices are attached to the wrong inputs: TC = wL + rK.']] }),
          D.num('ac', 'Average cost per unit.', AC, {
            pre: '$', uses: ['tc'], carry: function (v) { return v.tc / q; }, hint: T`\(AC = TC/q\).`,
            mistakes: [[TC / L, 'Divide total cost by output q, not by the number of workers.']] })
        ],
        solution: [
          T`Tangency: \(MP_L/MP_K = K/L = w/r = ${w}/${r}\), so \(K = ${N(ratio, 4)}L\).`,
          T`Output target: \(${A === 1 ? '' : A}\sqrt{${N(ratio, 4)}L \cdot L} = ${A === 1 ? '' : A}\,${N(Math.sqrt(ratio), 4)}L = ${q}\), so \(L^* = ${N(L)}\) and \(K^* = ${N(K)}\).`,
          T`\(TC = ${w}(${N(L)}) + ${r}(${N(K)}) = \$${N(TC)}\), half on each input, and \(AC = ${N(TC)}/${q} = \$${N(AC)}\).`
        ]
      };
    }
  });

  /* ---- 2. Short-run cost curves (Section 6.6, Example 6.6, CYU 6.6) ---- */
  D.add(6, {
    id: 'sr-costs',
    title: 'Short-run cost curves',
    gen: function (g) {
      var c = g.pick([1, 2, 0.5]);
      var m = g.int(2, 12);
      if (c === 0.5 && m % 2) m += 1;
      var F = c * m * m;
      var b = g.int(2, 20);
      var q0 = g.int(1, 15);
      while (q0 === m) q0 = g.int(1, 15);
      var avc = b + c * q0, atc = F / q0 + avc, smc = b + 2 * c * q0, minA = b + 2 * c * m;
      var STC = U.poly(F, [b, 'q'], [c, 'q^2']);
      return {
        data: { F: F, b: b, c: c, q0: q0 },
        text: T`A firm's short-run total cost is \(STC = ${STC}\).`,
        steps: [
          D.num('avc', T`Average variable cost at \(q = ${q0}\).`, avc, { pre: '$', hint: T`\(TVC\) is everything except the constant: \(AVC = TVC/q\).`,
            mistakes: [[atc, 'That includes the fixed cost. AVC leaves out the constant ' + N(F) + '.']] }),
          D.num('atc', T`Average total cost at \(q = ${q0}\).`, atc, {
            pre: '$', uses: ['avc'], carry: function (v) { return F / q0 + v.avc; }, hint: T`\(ATC = AFC + AVC = ${N(F)}/q + AVC\).` }),
          D.num('smc', T`Short-run marginal cost at \(q = ${q0}\).`, smc, {
            pre: '$', hint: T`\(SMC = dSTC/dq\). The constant drops out.`,
            mistakes: [[b + c * q0, T`The derivative of \(${N(c)}q^2\) is \(${N(2 * c)}q\): bring the 2 down.`], [atc, 'That is average cost. Marginal cost is the derivative of STC.']] }),
          D.num('qm', 'At what output is ATC lowest?', m, {
            post: 'units', hint: T`Set \(dATC/dq = -${N(F)}/q^2 + ${N(c)} = 0\). Or use MC = ATC at the bottom of ATC.`,
            mistakes: [[F / c, T`You need \(q^2 = ${N(F)}/${N(c)}\), so take the square root.`]] }),
          D.num('mina', 'What is the lowest value of ATC?', minA, {
            pre: '$', uses: ['qm'], carry: function (v) { return F / v.qm + b + c * v.qm; },
            hint: 'Put your output from step 4 into ATC. Check that SMC is the same there.',
            mistakes: [[b, 'That is the lowest AVC (as q goes to 0). The question asks for the lowest ATC.']] })
        ],
        solution: [
          T`\(TFC = ${N(F)}\), \(TVC = ${U.poly([b, 'q'], [c, 'q^2'])}\), so \(AVC = ${U.poly(b, [c, 'q'])}\), \(ATC = ${N(F)}/q + ${U.poly(b, [c, 'q'])}\), \(SMC = ${U.poly(b, [2 * c, 'q'])}\).`,
          T`At \(q = ${q0}\): \(AVC = ${N(avc)}\), \(ATC = ${N(F / q0, 4)} + ${N(avc)} = ${N(atc)}\), \(SMC = ${N(smc)}\).`,
          T`\(dATC/dq = -${N(F)}/q^2 + ${N(c)} = 0\) gives \(q^2 = ${N(F / c)}\), \(q = ${m}\). There \(ATC = ${N(F / m)} + ${b} + ${N(c * m)} = ${N(minA)}\), and \(SMC(${m}) = ${N(minA)}\) too: MC cuts ATC at its minimum.`
        ]
      };
    }
  });

  /* ---- 3. Accounting and economic profit (Section 6.1, Example 6.1) ---- */
  D.add(6, {
    id: 'econ-profit',
    title: 'Economic profit',
    gen: function (g) {
      var Rv = g.int(40, 120) * 1000, E = g.int(5, 30) * 1000, S = g.int(6, 18) * 5000;
      var V = g.int(1, 10) * 5000, i = g.pick([0.03, 0.04, 0.05, 0.06]);
      var sunk = g.chance(0.5) ? g.int(2, 15) * 1000 : 0;
      var acc = Rv - E, imp = S + i * V, eco = acc - imp;
      if (Math.abs(eco) < 500) { Rv += 4000; acc += 4000; eco += 4000; }
      var who = g.pick(['A graduate', 'A designer', 'An engineer', 'A chef']);
      var biz = g.pick(['a food truck', 'a coffee cart', 'a tutoring business', 'a bike repair shop']);
      var em = [[acc - S - V, T`Subtract the interest the savings could have earned (${U.usd(i * V)}), not the savings themselves. The money is still hers.`], [acc - S, 'Also subtract the interest her savings could have earned in the bank.'], [acc - i * V, 'Also subtract the salary she gave up: it is her biggest opportunity cost.']];
      if (sunk) em.push([eco - sunk, T`The ${U.usd(sunk)} paid last year is a sunk cost: it cannot be recovered, so it does not belong in this comparison.`]);
      return {
        data: { R: Rv, E: E, S: S, V: V, i: i, sunk: sunk },
        text: T`${who} leaves a job paying ${U.usd(S)} a year to run ${biz}. She puts ${U.usd(V)} of savings into it; in the bank it would earn ${N(i * 100)}% a year. This year's revenue is ${U.usd(Rv)} and she spends ${U.usd(E)} on supplies and permits.` + (sunk ? T` Last year she paid ${U.usd(sunk)} for a design that cannot be resold or refunded.` : ''),
        steps: [
          D.num('acc', 'Accounting profit this year.', acc, { pre: '$', dp: 0, hint: 'Revenue minus explicit (out-of-pocket) costs.' }),
          D.num('imp', 'Her implicit (opportunity) costs this year.', imp, {
            pre: '$', dp: 0, hint: 'The salary she gave up plus the interest her savings could have earned.',
            mistakes: [[S + V, 'The savings are not used up; what she gives up is the interest they would earn.'], [S, 'Add the interest given up on her savings as well.']] }),
          D.num('eco', 'Economic profit this year.', eco, {
            pre: '$', dp: 0, uses: ['acc', 'imp'], carry: function (v) { return v.acc - v.imp; }, hint: 'Accounting profit minus implicit costs.', mistakes: em }),
          D.pick('stay', 'Judged on this year, is she better off running the business than in her old job?', [['yes', 'Yes'], ['no', 'No']], eco > 0 ? 'yes' : 'no', {
            uses: ['eco'], carry: function (v) { return v.eco > 0 ? 'yes' : 'no'; },
            hint: 'Economic profit compares the business with her next-best alternative.',
            mistakes: eco > 0 ? [] : [['yes', 'Accounting profit is positive, but economic profit is negative: the old job and the bank would have paid her more.']] })
        ],
        solution: [
          T`Accounting profit \(= ${nc(Rv)} - ${nc(E)} = ${nc(acc)}\) dollars.`,
          T`Implicit costs \(= ${nc(S)}\) (salary) \(+\ ${N(i, 2)} \times ${nc(V)} = ${nc(i * V)}\) (interest) \(= ${nc(imp)}\).`,
          T`Economic profit \(= ${nc(acc)} - ${nc(imp)} = ${nc(eco)}\) dollars, so she is ${eco > 0 ? 'better off' : 'worse off'} than in her next-best option.` + (sunk ? ' The sunk cost from last year plays no part.' : '')
        ]
      };
      function nc(x) { return U.nc(x, 0).replace('−', '-').replace(/,/g, '{,}'); }
    }
  });

  /* ---- 4. Economies of scale and the efficient scale (Section 6.8, Example 6.9) ---- */
  D.add(6, {
    id: 'efficient-scale',
    title: 'Efficient scale',
    gen: function (g) {
      var al = g.pick([0.25, 0.5, 1, 2]);
      var qs = g.int(3, 12);
      if (al === 0.25 && qs % 2) qs += 1;
      var be = 2 * al * qs;
      var minL = g.int(5, 40);
      var ga = minL + al * qs * qs;
      var q1 = g.int(1, 2 * qs);
      while (q1 === qs) q1 = g.int(1, 2 * qs);
      var slope = 2 * al * q1 - be;
      var eco = slope < 0 ? 'eos' : 'dos';
      var lmc = 3 * al * qs * qs - 2 * be * qs + ga;
      var LAC = U.poly([al, 'q^2'], [-be, 'q'], ga);
      return {
        data: { al: al, be: be, ga: ga, q1: q1 },
        text: T`A bakery chain's long-run average cost is \(LAC = ${LAC}\) dollars per dozen, with \(q\) in thousands of dozens a week.`,
        steps: [
          D.num('sl', T`Slope of LAC at \(q = ${q1}\).`, slope, {
            hint: T`\(dLAC/dq = ${U.poly([2 * al, 'q'], -be)}\).`, mistakes: [[al * q1 - be, T`The derivative of \(${N(al)}q^2\) is \(${N(2 * al)}q\).`]] }),
          D.pick('eco', T`At \(q = ${q1}\) the chain has`, [['eos', 'economies of scale (LAC falling)'], ['dos', 'diseconomies of scale (LAC rising)']], eco, {
            uses: ['sl'], carry: function (v) { return v.sl < 0 ? 'eos' : 'dos'; }, hint: 'A negative slope means average cost falls as the chain grows.' }),
          D.num('qs', 'Efficient scale: the output where LAC is lowest.', qs, {
            post: 'thousand dozen', hint: 'Set dLAC/dq = 0.', mistakes: [[be / al, T`Check the derivative: \(${N(2 * al)}q - ${N(be)} = 0\) gives \(q = ${N(be)}/${N(2 * al)}\).`]] }),
          D.num('min', 'The lowest LAC.', minL, {
            pre: '$', uses: ['qs'], carry: function (v) { return al * v.qs * v.qs - be * v.qs + ga; }, hint: 'Put the efficient scale back into LAC.',
            mistakes: [[ga, 'That is the constant term only. Put q into the whole LAC expression.']] }),
          D.num('lmc', 'Check: long-run marginal cost at the efficient scale.', lmc, {
            pre: '$', hint: T`\(LTC = q \cdot LAC = ${U.poly([al, 'q^3'], [-be, 'q^2'], [ga, 'q'])}\). Differentiate it.`,
            mistakes: [[0, 'That is the slope of LAC there. LMC is the derivative of LTC = q times LAC.']] })
        ],
        solution: [
          T`\(dLAC/dq = ${U.poly([2 * al, 'q'], -be)}\). At \(q = ${q1}\) it is \(${N(slope)}\), so LAC is ${slope < 0 ? 'falling: economies of scale' : 'rising: diseconomies of scale'}.`,
          T`\(${U.poly([2 * al, 'q'], -be)} = 0\) gives \(q^* = ${qs}\), where \(LAC = ${N(al * qs * qs)} - ${N(be * qs)} + ${N(ga)} = \$${N(minL)}\).`,
          T`\(LMC = ${U.poly([3 * al, 'q^2'], [-2 * be, 'q'], ga)}\), and \(LMC(${qs}) = \$${N(lmc)} = LAC(${qs})\): the marginal curve cuts the average curve at its minimum.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
