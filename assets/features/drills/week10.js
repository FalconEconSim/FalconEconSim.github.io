/* Week 10 practice problems: oligopoly (textbook chapter 10). Cournot with
 * unequal costs by best responses (10.2, Example 10.1); Stackelberg by
 * backward induction, qL = (a-c)/2b, qF = (a-c)/4b (10.4); Bertrand with
 * differentiated products (Example 10.2); Hotelling shares (10.6). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  function dem(a, b) { return 'P = ' + U.poly(a, [-b, 'Q']); }

  /* ---- 1. Cournot duopoly with unequal costs (Example 10.1) ---- */
  D.add(10, {
    id: 'cournot',
    title: 'Cournot duopoly',
    gen: function (g) {
      var b = g.pick([1, 1, 2]);
      var cA, cB, a, X, Y, guard = 0;
      do {
        cA = g.int(0, 30); cB = g.int(0, 30); a = g.int(60, 200);
        X = a - 2 * cA + cB; Y = a - 2 * cB + cA;
        guard++;
      } while (guard < 500 && (X % (3 * b) || Y % (3 * b) || X <= 0 || Y <= 0 || cA === cB || X < 9 * b || Y < 9 * b));
      var qA = X / (3 * b), qB = Y / (3 * b);
      var P = a - b * (qA + qB);
      var piA = (P - cA) * qA, piB = (P - cB) * qB;
      var alpha = (a - cA) / (2 * b);
      var qsym = (a - (cA + cB) / 2) / (3 * b);
      return {
        data: { a: a, b: b, cA: cA, cB: cB },
        text: T`Two firms sell identical products and choose quantities at the same time. Market demand is \(${dem(a, b)}\) with \(Q = q_A + q_B\). Firm A's marginal cost is $${cA} and firm B's is $${cB}.`,
        steps: [
          D.num('al', T`Firm A's best response has the form \(q_A = \alpha - \tfrac12 q_B\). What is \(\alpha\)?`, alpha, {
            hint: T`\(MR_A = ${U.poly(a, [-2 * b, 'q_A'], [-b, 'q_B'])}\). Set it equal to \(MC_A = ${cA}\) and solve for \(q_A\).`,
            mistakes: [[(a - cA) / b, T`Check \(MR_A\): differentiating \((${a} - ${b === 1 ? '' : b}q_A - ${b === 1 ? '' : b}q_B)q_A\) with respect to \(q_A\) gives \(${a} - ${2 * b}q_A - ${b === 1 ? '' : b}q_B\).`]] }),
          D.num('qa', 'Firm A’s equilibrium output.', qA, {
            post: 'units', hint: 'Write B’s best response the same way, substitute it into A’s, and solve.',
            mistakes: [[alpha, 'That is A’s output if B produced nothing: the monopoly output. In the equilibrium B produces too.'], [qsym, 'That uses the average cost for both firms. With unequal costs, solve the two best responses together.']] }),
          D.num('qb', 'Firm B’s equilibrium output.', qB, {
            post: 'units', uses: ['qa'], carry: function (v) { return (a - cB - b * v.qa) / (2 * b); },
            hint: T`B's best response: \(q_B = \dfrac{${a} - ${cB} - ${b === 1 ? '' : b}q_A}{${2 * b}}\).` }),
          D.num('p', 'Market price.', P, { pre: '$', uses: ['qa', 'qb'], carry: function (v) { return a - b * (v.qa + v.qb); }, hint: T`\(P = ${a} - ${b === 1 ? '' : b}(q_A + q_B)\).` }),
          D.num('pia', 'Firm A’s profit.', piA, {
            pre: '$', uses: ['p', 'qa'], carry: function (v) { return (v.p - cA) * v.qa; }, hint: T`\((P - MC_A) q_A\).`,
            mistakes: [[P * qA, 'That is revenue. Subtract marginal cost on each unit.']] }),
          D.num('pib', 'Firm B’s profit.', piB, {
            pre: '$', uses: ['p', 'qb'], carry: function (v) { return (v.p - cB) * v.qb; }, hint: T`\((P - MC_B) q_B\).` })
        ],
        solution: [
          T`\(MR_A = ${U.poly(a, [-2 * b, 'q_A'], [-b, 'q_B'])} = ${cA}\) gives \(q_A = ${N(alpha)} - \tfrac12 q_B\). Likewise \(q_B = ${N((a - cB) / (2 * b))} - \tfrac12 q_A\).`,
          T`Substitute: \(q_A = ${N(alpha)} - \tfrac12\left(${N((a - cB) / (2 * b))} - \tfrac12 q_A\right)\), so \(\tfrac34 q_A = ${N(alpha - (a - cB) / (4 * b))}\) and \(q_A = ${N(qA)}\). Then \(q_B = ${N(qB)}\).`,
          T`\(P = ${a} - ${b === 1 ? '' : b}(${N(qA + qB)}) = \$${N(P)}\). \(\pi_A = (${N(P)} - ${cA})(${N(qA)}) = \$${N(piA)}\), \(\pi_B = (${N(P)} - ${cB})(${N(qB)}) = \$${N(piB)}\). The lower-cost firm produces more and earns more.`
        ]
      };
    }
  });

  /* ---- 2. Stackelberg leader and follower (Section 10.4) ---- */
  D.add(10, {
    id: 'stackelberg',
    title: 'Stackelberg leader',
    gen: function (g) {
      var b = g.pick([1, 1, 2]);
      var c = g.int(0, 20);
      var k = g.int(5, 30);
      var a = c + 4 * b * k;
      var qL = (a - c) / (2 * b), qF = (a - c) / (4 * b);
      var P = a - b * (qL + qF);
      var piL = (P - c) * qL, piF = (P - c) * qF;
      var qC = (a - c) / (3 * b);
      return {
        data: { a: a, b: b, c: c },
        text: T`Market demand is \(${dem(a, b)}\) and both firms have marginal cost $${c}. Firm A (the leader) chooses its output first; firm B (the follower) sees it and then chooses.`,
        steps: [
          D.num('qL', 'The leader’s output.', qL, {
            post: 'units', hint: T`First write B's best response, \(q_B = \dfrac{${a} - ${c} - ${b === 1 ? '' : b}q_A}{${2 * b}}\). Put it into the price, then into A's profit, and maximize over \(q_A\).`,
            mistakes: [[qC, 'That is the Cournot output. The leader knows the follower will cut back, so it produces more.']] }),
          D.num('qF', 'The follower’s output.', qF, {
            post: 'units', uses: ['qL'], carry: function (v) { return (a - c - b * v.qL) / (2 * b); }, hint: 'Put the leader’s output into the follower’s best response.',
            mistakes: [[qL, 'The follower does not copy the leader: it best-responds to the leader’s output.']] }),
          D.num('p', 'Market price.', P, { pre: '$', uses: ['qL', 'qF'], carry: function (v) { return a - b * (v.qL + v.qF); }, hint: 'Total output into the demand curve.' }),
          D.num('piL', 'Leader’s profit.', piL, { pre: '$', uses: ['p', 'qL'], carry: function (v) { return (v.p - c) * v.qL; }, hint: T`\((P - MC)q_A\).` }),
          D.num('piF', 'Follower’s profit.', piF, { pre: '$', uses: ['p', 'qF'], carry: function (v) { return (v.p - c) * v.qF; }, hint: T`\((P - MC)q_B\).` })
        ],
        solution: [
          T`Follower: \(q_B = ${N((a - c) / (2 * b))} - \tfrac12 q_A\).`,
          T`Leader: \(P = ${a} - ${b === 1 ? '' : b}\left(q_A + ${N((a - c) / (2 * b))} - \tfrac12 q_A\right) = ${N((a + c) / 2)} - ${N(b / 2)}q_A\), so \(\pi_A = (${N((a - c) / 2)} - ${N(b / 2)}q_A)q_A\). Setting \(d\pi_A/dq_A = ${N((a - c) / 2)} - ${N(b)}q_A = 0\): \(q_A = ${N(qL)}\).`,
          T`\(q_B = ${N(qF)}\), \(P = \$${N(P)}\), \(\pi_A = \$${N(piL)}\), \(\pi_B = \$${N(piF)}\). Moving first is worth something: in Cournot each would make ${N(qC)} units.`
        ]
      };
    }
  });

  /* ---- 3. Bertrand with differentiated products (Example 10.2) ---- */
  D.add(10, {
    id: 'bertrand',
    title: 'Bertrand with differentiated products',
    gen: function (g) {
      var gam = 0.5;
      var c, al, guard = 0;
      do { c = g.int(0, 20); al = g.int(20, 90); guard++; } while (guard < 200 && (al + c) % 3);
      var P = 2 * (al + c) / 3;
      var q = al - (1 - gam) * P;
      var pi = (P - c) * q;
      var icpt = (al + c) / 2, slope = gam / 2;
      var place = g.pick(['pizza places', 'coffee shops', 'phone carriers', 'barbers']);
      return {
        data: { al: al, c: c },
        text: T`Two ${place} sell similar but not identical products and set prices at the same time. Demand for A is \(q_A = ${al} - P_A + \tfrac12 P_B\), and B's is symmetric. Each has marginal cost $${c}.`,
        steps: [
          D.num('ic', T`A's best response has the form \(P_A = \alpha + \beta P_B\). What is \(\alpha\)?`, icpt, {
            hint: T`\(\pi_A = (P_A - ${c})(${al} - P_A + \tfrac12 P_B)\). Set \(d\pi_A/dP_A = 0\) and solve for \(P_A\).`,
            mistakes: [[al / 2, c === 0 ? null : 'Include marginal cost: profit is (PA − ' + c + ') times quantity.']].filter(function (x) { return x[1]; }) }),
          D.num('sl', T`What is the slope \(\beta\)?`, slope, { hint: T`The \(\tfrac12 P_B\) term, divided by the 2 that comes from \(-2P_A\).`, mistakes: [[gam, 'Divide by 2 as well.']] }),
          D.num('p', 'Equilibrium price.', P, {
            pre: '$', uses: ['ic', 'sl'], carry: function (v) { return v.ic / (1 - v.sl); }, hint: T`The firms are identical, so set \(P_A = P_B = P\) in the best response.`,
            mistakes: [[c, 'Pricing at marginal cost is the Bertrand paradox, which needs identical products. Here the products differ, so prices stay above cost.']] }),
          D.num('q', 'Quantity each firm sells.', q, { post: 'units', uses: ['p'], carry: function (v) { return al - v.p + gam * v.p; }, hint: 'Put P into the demand for A with PB = P.' }),
          D.num('pi', 'Profit of each firm.', pi, { pre: '$', uses: ['p', 'q'], carry: function (v) { return (v.p - c) * v.q; }, hint: T`\((P - MC)q\).` }),
          D.pick('sc', T`If B raises its price, A's best price`, [['up', 'rises: prices are strategic complements'], ['down', 'falls: prices are strategic substitutes']], 'up', {
            hint: 'Look at the sign of the slope of the best response.',
            mistakes: [['down', 'The best response slopes up: when the rival charges more, A can charge more too. Cournot quantities are the strategic substitutes.']] })
        ],
        solution: [
          T`\(d\pi_A/dP_A = ${al} - 2P_A + \tfrac12 P_B + ${c} = 0\), so \(P_A = ${N(icpt)} + \tfrac14 P_B\).`,
          T`Symmetry: \(P = ${N(icpt)} + \tfrac14 P\), so \(\tfrac34 P = ${N(icpt)}\) and \(P = \$${N(P)}\).`,
          T`\(q = ${al} - ${N(P)} + \tfrac12(${N(P)}) = ${N(q)}\), profit \((${N(P)} - ${c})(${N(q)}) = \$${N(pi)}\). The best response slopes up, so prices are strategic complements.`
        ]
      };
    }
  });

  /* ---- 4. Hotelling location (Section 10.6) ---- */
  D.add(10, {
    id: 'hotelling',
    title: 'Hotelling location',
    gen: function (g) {
      var xA = g.int(1, 6) / 10, xB;
      do { xB = g.int(3, 9) / 10; } while (xB <= xA + 0.05);
      var mid = (xA + xB) / 2;
      var sA = 100 * mid, sB = 100 - sA;
      var xB2 = Math.round((xB - g.int(1, Math.max(1, Math.round((xB - xA) * 10) - 1)) * 0.1) * 100) / 100;
      if (xB2 <= xA) xB2 = Math.round((xA + 0.05) * 100) / 100;
      var sB2 = 100 - 100 * (xA + xB2) / 2;
      return {
        data: { xA: xA, xB: xB, xB2: xB2 },
        text: T`Customers are spread evenly along a 1-mile beach, from 0 to 1, and each walks to the nearer ice-cream stand. Prices are fixed and equal. Stand A is at ${N(xA)} and stand B at ${N(xB)}.`,
        steps: [
          D.num('m', 'Where is the customer who is indifferent between the two stands?', mid, { dp: 3, hint: 'Halfway between the two stands.' }),
          D.num('sA', 'Stand A’s market share, in percent.', sA, {
            post: '%', dp: 1, uses: ['m'], carry: function (v) { return 100 * v.m; }, hint: 'Everyone to the left of the indifferent customer goes to A.',
            mistakes: [[100 * xA, 'A also serves the customers between its stand and the midpoint, not just those to its left.']] }),
          D.num('sB2', T`B moves to ${N(xB2)}. What is B's new share, in percent?`, sB2, {
            post: '%', dp: 1, hint: T`New midpoint \((x_A + x_B)/2\); B serves everyone to its right of it.`,
            mistakes: [[sB, 'That is B’s share before the move.'], [100 * (xA + xB2) / 2, 'That is A’s new share. B serves everyone to the right of the midpoint.']] }),
          D.num('eq', 'In the Nash equilibrium, where do both stands locate?', 0.5, { dp: 2, hint: 'Each stand gains by stepping toward the bigger side of its rival. Where does that stop?',
            mistakes: [[0.25, 'The quarter-points minimize walking, but each stand would gain by moving toward the center. The equilibrium is minimum differentiation.']] })
        ],
        solution: [
          T`Midpoint \(= (${N(xA)} + ${N(xB)})/2 = ${N(mid, 3)}\), so A serves \(${N(sA, 1)}\%\) and B \(${N(sB, 1)}\%\).`,
          T`After B moves to ${N(xB2)}: midpoint \(${N((xA + xB2) / 2, 3)}\), so B serves \(${N(sB2, 1)}\%\). Moving toward the rival raises B's share.`,
          'Both stands end up at the center, 0.5, each with half the beach: the principle of minimum differentiation.'
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
