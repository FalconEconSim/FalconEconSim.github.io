/* Week 7 practice problems: the competitive firm (textbook chapter 7).
 * Price taker: MR = P, produce where P = SMC on the rising part of SMC
 * (7.2, Example 7.1); shut down when P < min AVC, losing TFC (7.4,
 * Example 7.2); long run: P = min LAC, n = Q / q* (Example 7.4). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. Profit-maximizing output for a price taker (Section 7.2) ---- */
  D.add(7, {
    id: 'price-taker',
    title: 'Profit-maximizing output',
    gen: function (g) {
      var c = g.pick([1, 2, 0.5]);
      var qs = g.int(3, 20);
      if (c === 0.5 && qs % 2) qs += 1;
      var b = g.int(0, 10);
      var P = b + 2 * c * qs;
      var vc = b * qs + c * qs * qs;
      var F = Math.round(vc * g.pick([0.3, 0.6, 0.9, 1.2, 1.5]) / 5) * 5 + 5;
      var tr = P * qs, stc = F + vc, pi = tr - stc;
      var STC = U.poly(F, [b, 'q'], [c, 'q^2']);
      var farm = g.pick(['A wheat farm', 'A honey farm', 'A T-shirt printer', 'A strawberry grower']);
      return {
        data: { F: F, b: b, c: c, P: P },
        text: T`${farm} is a price taker. The market price is $${P}, and its short-run total cost is \(STC = ${STC}\).`,
        steps: [
          D.num('q', 'Profit-maximizing output.', qs, {
            post: 'units', hint: T`A price taker's marginal revenue is the price. Set \(P = SMC = ${U.poly(b, [2 * c, 'q'])}\).`,
            mistakes: [[(P - b) / c, T`That sets the price equal to \(${U.poly(b, [c, 'q'])}\), which is AVC (or SMC without its 2). \(SMC = dSTC/dq = ${U.poly(b, [2 * c, 'q'])}\).`]] }),
          D.num('tr', 'Total revenue at that output.', tr, { pre: '$', uses: ['q'], carry: function (v) { return P * v.q; }, hint: T`\(TR = P \times q\).` }),
          D.num('stc', 'Short-run total cost at that output.', stc, {
            pre: '$', uses: ['q'], carry: function (v) { return F + b * v.q + c * v.q * v.q; }, hint: 'Put the output into STC, including the fixed cost.',
            mistakes: [[vc, 'That is variable cost only. STC includes the fixed cost ' + N(F) + '.']] }),
          D.num('pi', 'Profit.', pi, {
            pre: '$', uses: ['tr', 'stc'], carry: function (v) { return v.tr - v.stc; }, hint: T`\(\pi = TR - STC\). A loss is a negative number.`,
            mistakes: [[tr - vc, 'You left out the fixed cost: profit is TR minus all of STC.']] })
        ],
        solution: [
          T`\(SMC = ${U.poly(b, [2 * c, 'q'])}\). Set it equal to \(P = ${P}\): \(q^* = (${P} - ${b})/${N(2 * c)} = ${qs}\).`,
          T`\(TR = ${P} \times ${qs} = ${tr}\). \(STC = ${N(F)} + ${b}(${qs}) + ${N(c)}(${qs})^2 = ${N(stc)}\).`,
          T`\(\pi = ${tr} - ${N(stc)} = ${N(pi)}\).` + (pi < 0 ? T` A loss, but the price covers average variable cost (\(${P} > ${N(b + c * qs)}\)), so producing loses less than shutting down, which would lose the fixed cost ${N(F)}.` : '')
        ]
      };
    }
  });

  /* ---- 2. The shutdown decision (Section 7.4, the chapter's cubic benchmark) ---- */
  D.add(7, {
    id: 'shutdown',
    title: 'Shut down or operate',
    gen: function (g) {
      var B = g.pick([2, 4, 6, 8]);
      var mAVC = g.int(2, 20);
      var a = mAVC + B * B / 4;
      var F = g.pick([16, 32, 48, 64, 100, 120]);
      var operate = g.chance(0.6);
      var qMin = B / 2, P, qs;
      function smc(q) { return a - 2 * B * q + 3 * q * q; }
      function stc(q) { return F + a * q - B * q * q + q * q * q; }
      if (operate) { qs = qMin + g.int(1, 4); P = smc(qs); }
      else { P = mAVC - g.int(1, Math.max(1, Math.min(4, mAVC - 1))); qs = 0; }
      var pi = operate ? P * qs - stc(qs) : -F;
      var disc = 4 * B * B - 12 * (a - P);
      var smallRoot = disc >= 0 ? (2 * B - Math.sqrt(disc)) / 6 : NaN;
      var STC = U.poly(F, [a, 'q'], [-B, 'q^2'], [1, 'q^3']);
      return {
        data: { F: F, a: a, B: B, P: P },
        text: T`A competitive firm has \(STC = ${STC}\). The market price is $${P}.`,
        steps: [
          D.num('qm', 'At what output is average variable cost lowest?', qMin, {
            post: 'units', hint: T`\(AVC = TVC/q = ${U.poly(a, [-B, 'q'], [1, 'q^2'])}\). Set \(dAVC/dq = 0\).` }),
          D.num('pm', 'What is the shutdown price (the lowest AVC)?', mAVC, {
            pre: '$', uses: ['qm'], carry: function (v) { return a - B * v.qm + v.qm * v.qm; }, hint: 'Put your output from step 1 into AVC.',
            mistakes: [[a, 'That is AVC as q goes to zero. AVC falls before it rises; find its minimum.']] }),
          D.pick('op', T`At $${P}, should the firm produce in the short run?`, [['op', 'Yes, produce'], ['shut', 'No, shut down for now']], operate ? 'op' : 'shut', {
            uses: ['pm'], carry: function (v) { return P >= v.pm ? 'op' : 'shut'; },
            hint: 'Compare the price with the shutdown price. Fixed costs are paid either way.',
            mistakes: operate ? [['shut', 'The price is above minimum AVC, so each unit covers its variable cost and adds something toward the fixed cost. Producing beats shutting down even if profit is negative.']] : [['op', 'The price is below minimum AVC: every unit loses money on top of the fixed cost. Shutting down limits the loss to the fixed cost.']] }),
          D.num('q', 'How much does it produce? (Enter 0 if it shuts down.)', qs, {
            post: 'units', uses: ['op'], carry: function (v) { return v.op === 'shut' ? 0 : qs; },
            hint: operate ? T`Set \(P = SMC = ${U.poly(a, [-2 * B, 'q'], [3, 'q^2'])}\) and take the larger root, on the rising part of SMC.` : 'A firm that shuts down produces nothing.',
            mistakes: operate ? [[smallRoot, 'That root is on the falling part of SMC, where profit is at a minimum, not a maximum. Take the larger root.']] : [] }),
          D.num('pi', 'Its profit (negative for a loss).', pi, {
            pre: '$', uses: ['q'], carry: function (v) { return v.q === 0 ? -F : P * v.q - stc(v.q); },
            hint: operate ? T`\(\pi = Pq - STC(q)\).` : 'When it shuts down it earns no revenue but still pays its fixed cost.',
            mistakes: operate ? [[P * qs - (stc(qs) - F), 'Include the fixed cost in STC.']] : [[0, 'A firm that shuts down still pays its fixed costs: its profit is minus TFC.']] })
        ],
        solution: [
          T`\(AVC = ${U.poly(a, [-B, 'q'], [1, 'q^2'])}\); \(dAVC/dq = ${U.poly(-B, [2, 'q'])} = 0\) gives \(q = ${N(qMin)}\) and \(\min AVC = ${N(mAVC)}\).`,
          operate
            ? T`\(P = ${P} \ge ${mAVC}\), so produce. \(P = SMC\): \(3q^2 - ${2 * B}q + ${N(a)} = ${P}\), larger root \(q^* = ${qs}\). Profit \(= ${P}(${qs}) - STC(${qs}) = ${P * qs} - ${N(stc(qs))} = ${N(pi)}\).` + (pi < 0 ? T` A loss, but smaller than the ${F} it would lose by shutting down.` : '')
            : T`\(P = ${P} < ${mAVC}\), so shut down: \(q = 0\) and profit \(= -TFC = ${-F}\). Producing would lose money on every unit on top of that.`
        ]
      };
    }
  });

  /* ---- 3. Long-run competitive equilibrium (Example 7.4) ---- */
  D.add(7, {
    id: 'long-run',
    title: 'Long-run equilibrium',
    gen: function (g) {
      var a = g.pick([4, 6, 8, 10, 12]);
      var qs = a / 2;
      var PLR = g.int(10, 40);
      var b = PLR + qs * qs;
      var d = g.pick([2, 4, 5, 10]);
      var n = g.int(20, 150);
      var Q = n * qs, D0 = Q + d * PLR;
      var dn = g.int(5, 40) * (g.chance(0.7) ? 1 : -1);
      if (n + dn < 5) dn = 5;
      var D1 = D0 + dn * qs, n1 = n + dn;
      var LAC = U.poly([1, 'q^2'], [-a, 'q'], b);
      return {
        data: { a: a, b: b, D0: D0, D1: D1, d: d },
        text: T`Every firm in a competitive industry, existing or potential, has \(LAC = ${LAC}\). Market demand is \(Q^d = ${U.poly(D0, [-d, 'P'])}\).`,
        steps: [
          D.num('qs', "Each firm's output in the long run (its efficient scale).", qs, { post: 'units', hint: T`Set \(dLAC/dq = 2q - ${a} = 0\).`,
            mistakes: [[a, 'Check the derivative: 2q − ' + a + ' = 0.']] }),
          D.num('p', 'The long-run price.', PLR, {
            pre: '$', uses: ['qs'], carry: function (v) { return v.qs * v.qs - a * v.qs + b; }, hint: 'Entry and exit push the price to the minimum of LAC.',
            mistakes: [[b, 'That is the constant term. Put the efficient scale into LAC.']] }),
          D.num('Q', 'Market quantity.', Q, { post: 'units', uses: ['p'], carry: function (v) { return D0 - d * v.p; }, hint: 'Put the long-run price into market demand.' }),
          D.num('n', 'Number of firms.', n, { uses: ['Q', 'qs'], carry: function (v) { return v.Q / v.qs; }, hint: 'Market quantity divided by each firm’s output.',
            mistakes: [[Q * qs, 'Divide the market quantity by each firm’s output.']] }),
          D.num('n1', T`Demand changes to \(Q^d = ${U.poly(D1, [-d, 'P'])}\). How many firms are there in the new long-run equilibrium?`, n1, {
            uses: ['p', 'qs'], carry: function (v) { return (D1 - d * v.p) / v.qs; },
            hint: 'In the long run the price and each firm’s output return to the same values; only the number of firms changes.',
            mistakes: [[n, 'Entry or exit brings the number of firms into line with the new demand.']] })
        ],
        solution: [
          T`\(dLAC/dq = 2q - ${a} = 0\) gives \(q^* = ${qs}\); \(P_{LR} = \min LAC = ${qs * qs} - ${a * qs} + ${b} = \$${PLR}\).`,
          T`\(Q = ${D0} - ${d}(${PLR}) = ${Q}\), so \(n = ${Q}/${qs} = ${n}\) firms, each earning zero economic profit.`,
          T`After the shift: \(Q = ${D1} - ${d}(${PLR}) = ${D1 - d * PLR}\) at the same price, so \(n = ${D1 - d * PLR}/${qs} = ${n1}\). ${dn > 0 ? 'Firms enter' : 'Firms exit'}; the price and each firm's output are unchanged.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
