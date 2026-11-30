/* Week 8 practice problems: welfare, monopoly and price discrimination
 * (textbook chapter 8). DWL is the triangle between demand and supply from
 * the traded quantity to Q* (8.2.2); a binding floor trades the quantity
 * demanded, a binding ceiling the quantity supplied (8.2.3); tariff areas as
 * in Example 8.4; monopoly in two steps, MR = MC then read P off demand
 * (Example 8.5); third-degree discrimination MR_i = MC (Example 8.6). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. Surplus and a price control (Examples 8.1, 8.2) ---- */
  D.add(8, {
    id: 'controls',
    title: 'Surplus and price controls',
    gen: function (g) {
      var b = g.pick([1, 2, 0.5]), d = g.pick([1, 2, 0.5]);
      var Qs = g.int(4, 16) * 2;
      var c = g.int(1, 10);
      var Ps = c + d * Qs, a = Ps + b * Qs;
      var floor = g.chance(0.5), Pc, Qt, gap;
      if (floor) {
        var kf = g.int(1, Math.max(1, Math.floor(b * Qs * 0.6)));
        Pc = Ps + kf; Qt = (a - Pc) / b; gap = Pc - (c + d * Qt);
      } else {
        var kc = g.int(1, Math.max(1, Math.floor(d * Qs * 0.6)));
        Pc = Ps - kc; Qt = (Pc - c) / d; gap = (a - b * Qt) - Pc;
      }
      var CS = 0.5 * Qs * (a - Ps), PS = 0.5 * Qs * (Ps - c);
      var dwl = 0.5 * (Qs - Qt) * gap;
      var other = floor ? (Pc - c) / d : (a - Pc) / b;
      var mkt = g.pick(['wheat', 'apartments', 'milk', 'parking spaces']);
      return {
        data: { a: a, b: b, c: c, d: d, Pc: Pc, floor: floor },
        text: T`In the market for ${mkt}, demand is \(P = ${U.poly(a, [-b, 'Q'])}\) and supply is \(P = ${U.poly(c, [d, 'Q'])}\). The government then sets a price ${floor ? 'floor' : 'ceiling'} of $${Pc}.`,
        steps: [
          D.num('q', 'Equilibrium quantity without the control.', Qs, { post: 'units', hint: 'Set the demand price equal to the supply price.' }),
          D.num('p', 'Equilibrium price.', Ps, { pre: '$', uses: ['q'], carry: function (v) { return c + d * v.q; }, hint: 'Put Q* into either curve.' }),
          D.num('cs', 'Consumer surplus at the equilibrium.', CS, {
            pre: '$', uses: ['q', 'p'], carry: function (v) { return 0.5 * v.q * (a - v.p); }, hint: T`Triangle under demand, above \(P^*\): \(\tfrac12 Q^*(${N(a)} - P^*)\).`,
            mistakes: [[Qs * (a - Ps), 'Multiply by 1/2: it is a triangle.']] }),
          D.num('ps', 'Producer surplus at the equilibrium.', PS, {
            pre: '$', uses: ['q', 'p'], carry: function (v) { return 0.5 * v.q * (v.p - c); }, hint: T`Triangle above supply, below \(P^*\): \(\tfrac12 Q^*(P^* - ${N(c)})\).`,
            mistakes: [[Qs * (Ps - c), 'Multiply by 1/2: it is a triangle.']] }),
          D.num('qt', T`Quantity traded under the $${Pc} ${floor ? 'floor' : 'ceiling'}.`, Qt, {
            post: 'units', hint: floor ? 'A binding floor leaves sellers wanting to sell more than buyers will buy, so the quantity traded is the quantity demanded.' : 'A binding ceiling leaves buyers wanting more than sellers supply, so the quantity traded is the quantity supplied.',
            mistakes: [[other, floor ? 'That is what sellers would like to sell at the floor. Only what buyers demand gets sold.' : 'That is what buyers want at the ceiling. Sellers supply less, and that is what is traded.'], [Qs, 'The control binds, so the quantity traded is no longer Q*.']] }),
          D.num('dwl', 'Deadweight loss of the control.', dwl, {
            pre: '$', uses: ['q', 'qt'], carry: function (v) { var gp = (a - b * v.qt) - (c + d * v.qt); return 0.5 * (v.q - v.qt) * gp; },
            hint: T`Triangle between demand and supply from the traded quantity to \(Q^*\): base \(Q^* - Q_1\), height = demand price minus supply price at \(Q_1\).`,
            mistakes: [[0.5 * (Qs - Qt) * Math.abs(Pc - Ps), T`The height of the triangle is the whole gap between the demand price and the supply price at \(Q_1\), not the gap between the control price and \(P^*\).`], [(Qs - Qt) * gap, 'Multiply by 1/2: it is a triangle.']] })
        ],
        solution: [
          T`\(${U.poly(a, [-b, 'Q'])} = ${U.poly(c, [d, 'Q'])}\) gives \(Q^* = ${Qs}\), \(P^* = \$${N(Ps)}\). \(CS = \tfrac12(${Qs})(${N(a)} - ${N(Ps)}) = \$${N(CS)}\), \(PS = \tfrac12(${Qs})(${N(Ps)} - ${c}) = \$${N(PS)}\).`,
          floor
            ? T`The floor $${Pc} is above $${N(Ps)}, so it binds. Buyers want \((${N(a)} - ${Pc})/${N(b)} = ${N(Qt)}\) units; sellers would offer ${N(other)}. Trade is ${N(Qt)}.`
            : T`The ceiling $${Pc} is below $${N(Ps)}, so it binds. Sellers supply \((${Pc} - ${c})/${N(d)} = ${N(Qt)}\) units; buyers want ${N(other)}, a shortage. Trade is ${N(Qt)}.`,
          T`At \(Q_1 = ${N(Qt)}\) the demand price is $${N(a - b * Qt)} and the supply price $${N(c + d * Qt)}. \(DWL = \tfrac12(${Qs} - ${N(Qt)})(${N(gap)}) = \$${N(dwl)}\).`
        ]
      };
    }
  });

  /* ---- 2. A tariff (Examples 8.3, 8.4) ---- */
  D.add(8, {
    id: 'tariff',
    title: 'Trade and a tariff',
    gen: function (g) {
      var d = g.pick([0.5, 1]);
      var c = g.int(2, 10);
      var Pw, t, a, qd, qs, guard = 0;
      do {
        Pw = c + g.int(2, 8); t = g.int(1, 4); a = Pw + g.int(10, 30);
        qd = function (P) { return a - P; };
        qs = function (P) { return (P - c) / d; };
        guard++;
      } while (guard < 200 && qd(Pw + t) - qs(Pw + t) <= 1);
      var Pr = Pw + t;
      var m0 = qd(Pw) - qs(Pw), m1 = qd(Pr) - qs(Pr);
      var rev = t * m1;
      var dcs = -t * (qd(Pw) + qd(Pr)) / 2, dps = t * (qs(Pw) + qs(Pr)) / 2;
      var dwl = 0.5 * t * (qs(Pr) - qs(Pw)) + 0.5 * t * (qd(Pw) - qd(Pr));
      var Pa = (a * d + c) / (1 + d);
      return {
        data: { a: a, c: c, d: d, Pw: Pw, t: t },
        text: T`A small country's domestic demand is \(P = ${a} - Q\) and domestic supply is \(P = ${U.poly(c, [d, 'Q'])}\). The world price is $${Pw}, below the no-trade price, and the country can import any amount at that price. The government adds a tariff of $${t} per unit.`,
        steps: [
          D.num('m0', 'Imports with free trade, before the tariff.', m0, { post: 'units', hint: T`At $${Pw}: quantity demanded minus domestic quantity supplied.` }),
          D.num('m1', 'Imports with the tariff.', m1, {
            post: 'units', hint: T`The domestic price becomes $${Pr}. Recompute both quantities.`,
            mistakes: [[m0, 'The tariff raises the domestic price, so imports fall.']] }),
          D.num('rev', 'Tariff revenue.', rev, {
            pre: '$', uses: ['m1'], carry: function (v) { return t * v.m1; }, hint: 'Tariff times imports after the tariff.',
            mistakes: [[t * m0, 'Use the imports after the tariff, not before.']] }),
          D.num('dcs', 'Change in consumer surplus (negative for a loss).', dcs, {
            pre: '$', hint: T`The band between $${Pw} and $${Pr} under demand: a trapezoid with height ${t} and parallel sides equal to the quantities bought at the two prices.`,
            mistakes: [[-t * qd(Pr), 'That is only the rectangle on the units still bought. Add the triangle for the units buyers give up.'], [-dcs, 'Buyers pay more, so their surplus falls: the change is negative.']] }),
          D.num('dwl', 'Deadweight loss of the tariff.', dwl, {
            pre: '$', hint: 'Two triangles: one for domestic production that costs more than the world price, one for purchases buyers give up.',
            mistakes: [[0.5 * t * (qs(Pr) - qs(Pw)), 'That is only the production triangle. Add the consumption triangle.'], [0.5 * t * (qd(Pw) - qd(Pr)), 'That is only the consumption triangle. Add the production triangle.'], [-dcs - rev, 'The gain to domestic producers is part of the accounting too: DWL = loss in CS − gain in PS − tariff revenue.']] })
        ],
        solution: [
          T`No trade: \(${a} - Q = ${U.poly(c, [d, 'Q'])}\), price $${N(Pa)}. At $${Pw}: \(Q^d = ${N(qd(Pw))}\), \(Q^s = ${N(qs(Pw))}\), imports \(${N(m0)}\).`,
          T`With the tariff the price is $${Pr}: \(Q^d = ${N(qd(Pr))}\), \(Q^s = ${N(qs(Pr))}\), imports \(${N(m1)}\). Revenue \(= ${t} \times ${N(m1)} = \$${N(rev)}\).`,
          T`\(\Delta CS = -${t} \times \tfrac{${N(qd(Pw))} + ${N(qd(Pr))}}{2} = ${N(dcs)}\). \(\Delta PS = +${t} \times \tfrac{${N(qs(Pw))} + ${N(qs(Pr))}}{2} = ${N(dps)}\).`,
          T`\(DWL = \tfrac12(${t})(${N(qs(Pr) - qs(Pw))}) + \tfrac12(${t})(${N(qd(Pw) - qd(Pr))}) = \$${N(dwl)}\), which equals \(${N(-dcs)} - ${N(dps)} - ${N(rev)}\). The revenue is a transfer, not a gain that cancels the loss.`
        ]
      };
    }
  });

  /* ---- 3. Monopoly (Example 8.5, 8.4.3) ---- */
  D.add(8, {
    id: 'monopoly',
    title: 'Monopoly pricing',
    gen: function (g) {
      var b = g.pick([1, 2, 0.5]);
      var QM = g.int(3, 20);
      if (b === 0.5 && QM % 2) QM += 1;
      var c = g.int(2, 20);
      var a = c + 2 * b * QM;
      var PM = a - b * QM;
      var F = g.chance(0.5) ? 0 : g.pick([5, 10, 20, 25, 50]);
      var pi = (PM - c) * QM - F;
      var Qpc = (a - c) / b;
      var dwl = 0.5 * (Qpc - QM) * (PM - c);
      var L = (PM - c) / PM;
      return {
        data: { a: a, b: b, c: c, F: F },
        text: T`A monopolist faces demand \(P = ${U.poly(a, [-b, 'Q'])}\) and has constant marginal cost $${c}` + (F ? T`, plus a fixed cost of $${F}.` : ', with no fixed cost.'),
        steps: [
          D.num('q', 'Profit-maximizing quantity.', QM, {
            post: 'units', hint: T`For a straight-line demand \(P = a - bQ\), \(MR = a - 2bQ\). Set \(MR = MC\).`,
            mistakes: [[Qpc, T`That is where \(P = MC\), the competitive quantity. A monopolist sets \(MR = MC\), and \(MR = ${U.poly(a, [-2 * b, 'Q'])}\) falls twice as fast as demand.`]] }),
          D.num('p', 'Monopoly price.', PM, {
            pre: '$', uses: ['q'], carry: function (v) { return a - b * v.q; }, hint: 'Read the price off the demand curve at that quantity.',
            mistakes: [[c, 'Stopping at step 3: MR = MC gives the quantity, but the price comes from the demand curve. Charging MC is the competitive price.'], [a - 2 * b * QM, 'That is MR at the monopoly quantity, which equals MC. The price is read off demand.']] }),
          D.num('pi', 'Profit.', pi, {
            pre: '$', uses: ['q', 'p'], carry: function (v) { return (v.p - c) * v.q - F; }, hint: T`\(\pi = (P - MC) \times Q\)${F ? ' minus the fixed cost' : ''}.`,
            mistakes: F ? [[pi + F, 'Subtract the fixed cost.']] : [] }),
          D.num('dwl', 'Deadweight loss compared with the competitive outcome.', dwl, {
            pre: '$', uses: ['q', 'p'], carry: function (v) { return 0.5 * (Qpc - v.q) * (v.p - c); },
            hint: T`The triangle between demand and MC from \(Q_M\) to the competitive quantity \(${N(Qpc)}\).`,
            mistakes: [[(Qpc - QM) * (PM - c), 'Multiply by 1/2: it is a triangle.'], [(PM - c) * QM, 'That rectangle is the monopoly’s profit, a transfer from buyers. The deadweight loss is the triangle beyond it.']] }),
          D.num('L', T`Lerner index \((P - MC)/P\).`, L, {
            uses: ['p'], carry: function (v) { return (v.p - c) / v.p; }, hint: 'Markup as a share of the price.',
            mistakes: [[(PM - c) / c, 'Divide the markup by the price, not by marginal cost.']] })
        ],
        solution: [
          T`\(MR = ${U.poly(a, [-2 * b, 'Q'])} = ${c}\) gives \(Q_M = ${QM}\). Then \(P_M = ${a} - ${N(b)}(${QM}) = \$${N(PM)}\).`,
          T`Profit \(= (${N(PM)} - ${c}) \times ${QM}${F ? ' - ' + F : ''} = \$${N(pi)}\).${F ? ' The fixed cost changes neither MR nor MC, so it does not move the price.' : ''}`,
          T`Competition would produce where \(P = MC\): \(Q = ${N(Qpc)}\). \(DWL = \tfrac12(${N(Qpc)} - ${QM})(${N(PM)} - ${c}) = \$${N(dwl)}\).`,
          T`\(L = (${N(PM)} - ${c})/${N(PM)} = ${N(L, 4)}\), which equals \(1/|e_d|\) at the monopoly point.`
        ]
      };
    }
  });

  /* ---- 4. Third-degree price discrimination (Example 8.6) ---- */
  D.add(8, {
    id: 'third-degree',
    title: 'Third-degree price discrimination',
    gen: function (g) {
      var c = g.int(2, 30);
      var m1 = g.int(10, 40) * 2, m2;          // choke price minus MC, even
      do { m2 = g.int(4, 30) * 2; } while (m2 === m1);
      var P1max = c + m1, P2max = c + m2;
      var b1 = g.pick([1, 2, 3, 4]), b2 = g.pick([1, 2, 3, 4]);
      var A1 = b1 * P1max, A2 = b2 * P2max;
      var P1 = (P1max + c) / 2, P2 = (P2max + c) / 2;
      var Q1 = A1 - b1 * P1, Q2 = A2 - b2 * P2;
      var pi = (P1 - c) * Q1 + (P2 - c) * Q2;
      var less = P1 > P2 ? 'g1' : 'g2';
      function inv(A, bb) { return 'P = ' + (bb === 1 ? U.poly(A, [-1, 'Q']) : N(A / bb) + ' - Q/' + bb); }
      var mp1 = [[c, 'Charging marginal cost leaves all the surplus with buyers. Set MR = MC for this group, then read its price off its demand.']];
      if (b1 !== 1) mp1.push([(A1 + c) / 2, T`Invert the demand first: \(Q_1 = ${A1} - ${b1}P\) means \(P = ${N(P1max)} - Q/${b1}\), not \(P = ${A1} - ${b1}Q\).`]);
      var mp2 = [[c, 'Charging marginal cost leaves all the surplus with buyers.']];
      if (b2 !== 1) mp2.push([(A2 + c) / 2, T`Invert the demand first: \(Q_2 = ${A2} - ${b2}P\) means \(P = ${N(P2max)} - Q/${b2}\).`]);
      return {
        data: { A1: A1, b1: b1, A2: A2, b2: b2, c: c },
        text: T`A firm sells to two groups it can tell apart and keep from reselling. Group 1's demand is \(Q_1 = ${U.poly(A1, [-b1, 'P_1'])}\) and group 2's is \(Q_2 = ${U.poly(A2, [-b2, 'P_2'])}\). Marginal cost is $${c} for both.`,
        steps: [
          D.num('p1', 'Price charged to group 1.', P1, { pre: '$', hint: T`Inverse demand \(${inv(A1, b1)}\); MR has twice the slope. Set \(MR_1 = ${c}\), then read \(P_1\) off demand.`, mistakes: mp1 }),
          D.num('q1', 'Quantity sold to group 1.', Q1, { post: 'units', uses: ['p1'], carry: function (v) { return A1 - b1 * v.p1; }, hint: 'Put the price into group 1’s demand.' }),
          D.num('p2', 'Price charged to group 2.', P2, { pre: '$', hint: T`Inverse demand \(${inv(A2, b2)}\). Set \(MR_2 = ${c}\).`, mistakes: mp2 }),
          D.num('q2', 'Quantity sold to group 2.', Q2, { post: 'units', uses: ['p2'], carry: function (v) { return A2 - b2 * v.p2; }, hint: 'Put the price into group 2’s demand.' }),
          D.num('pi', 'Total profit.', pi, {
            pre: '$', uses: ['p1', 'q1', 'p2', 'q2'], carry: function (v) { return (v.p1 - c) * v.q1 + (v.p2 - c) * v.q2; }, hint: T`\((P_1 - MC)Q_1 + (P_2 - MC)Q_2\).`,
            mistakes: [[P1 * Q1 + P2 * Q2, 'That is revenue. Subtract marginal cost on every unit.']] }),
          D.pick('less', 'Which group has the less elastic demand at its price?', [['g1', 'Group 1'], ['g2', 'Group 2']], less, {
            uses: ['p1', 'p2'], carry: function (v) { return v.p1 > v.p2 ? 'g1' : 'g2'; },
            hint: T`The Lerner rule: \((P - MC)/P = 1/|e_d|\). The group with the bigger markup is the less elastic one.` })
        ],
        solution: [
          T`Group 1: \(${inv(A1, b1)}\), so \(MR_1 = ${N(P1max)} - ${b1 === 1 ? '2Q' : '2Q/' + b1}\). Setting it equal to ${c}: \(Q_1 = ${N(Q1)}\), \(P_1 = \$${N(P1)}\).`,
          T`Group 2: \(${inv(A2, b2)}\), so \(MR_2 = ${N(P2max)} - ${b2 === 1 ? '2Q' : '2Q/' + b2}\). Setting it equal to ${c}: \(Q_2 = ${N(Q2)}\), \(P_2 = \$${N(P2)}\).`,
          T`Profit \(= (${N(P1)} - ${c})(${N(Q1)}) + (${N(P2)} - ${c})(${N(Q2)}) = \$${N(pi)}\).`,
          T`Elasticities at these prices: group 1 \(${N(-b1 * P1 / Q1, 3)}\), group 2 \(${N(-b2 * P2 / Q2, 3)}\). The less elastic group pays the higher price.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
