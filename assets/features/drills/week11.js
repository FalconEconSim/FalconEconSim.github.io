/* Week 11 practice problems: public goods and externalities (textbook
 * chapter 11). Public goods: add MBs vertically, voluntary provision stops
 * where the keenest buyer's MB = MC (Example 11.1). Externalities:
 * SMC = PMC + MEC, DWL = 1/2 (QE - Q*)[SMC(QE) - MB(QE)], t* = MEC(Q*) not
 * MEC(QE) (11.6, Example 11.4); subsidy s* = MEB(Q*) (11.6.2); cap-and-trade
 * equalizes MACs at the permit price (Example 11.5). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. A public good and free riding (Example 11.1) ---- */
  D.add(11, {
    id: 'public-good',
    title: 'Public good and free riding',
    gen: function (g) {
      var c, a1, a2, guard = 0;
      do {
        c = g.int(4, 20); a2 = g.int(c, c + 20); a1 = g.int(a2 + 1, a2 + c - 1);
        guard++;
      } while (guard < 300 && ((a1 + a2 - c) % 2 || a1 - c < 1));
      var Qs = (a1 + a2 - c) / 2, QA = a1 - c;
      var mbB = a2 - QA;
      var dwl = 0.5 * (Qs - QA) * (a2 - QA);
      var ev = g.pick(['a holiday fireworks show (minutes)', 'street lighting on their block (lamps)', 'a shared security patrol (hours a week)']);
      return {
        data: { a1: a1, a2: a2, c: c },
        text: T`Two businesses, A and B, share the benefit of ${ev}. Let \(Q\) be the quantity. Their marginal benefits are \(MB_A = ${a1} - Q\) and \(MB_B = ${a2} - Q\), and each unit costs \(MC = ${c}\) (all in hundreds of dollars). Nobody can be kept from enjoying it.`,
        steps: [
          D.num('qs', T`Efficient quantity \(Q^*\).`, Qs, {
            hint: T`Add the marginal benefits vertically: \(\sum MB = ${a1 + a2} - 2Q\) (while both are positive). Set it equal to MC.`,
            mistakes: [[QA, 'That is where A’s own MB equals MC. Efficiency counts both businesses’ benefits.'], [(a1 + a2 - c) / 1, 'Adding vertically doubles the slope too: the sum is ' + (a1 + a2) + ' − 2Q.'], [(a1 + a2 - 2 * c) / 2, 'Add the benefits, not the costs: there is one MC per unit.']] }),
          D.num('qa', 'How much does A buy on its own?', QA, { hint: 'A buys until its own MB equals MC.' }),
          D.num('mbb', T`At that quantity, what is B's marginal benefit from one more unit?`, mbB, {
            uses: ['qa'], carry: function (v) { return a2 - v.qa; }, hint: T`\(MB_B = ${a2} - Q\) at A's quantity.` }),
          D.pick('adds', 'Does B pay for any more?', [['no', 'No: it free-rides'], ['yes', 'Yes']], 'no', {
            uses: ['mbb'], carry: function (v) { return v.mbb > c ? 'yes' : 'no'; }, hint: 'Compare B’s marginal benefit with the cost of a unit.',
            mistakes: [['yes', 'B’s marginal benefit of ' + N(mbB) + ' is below the cost of ' + c + ', so buying more does not pay for B alone.']] }),
          D.num('dwl', 'Deadweight loss of voluntary provision.', dwl, {
            uses: ['qs', 'qa'], carry: function (v) { return 0.5 * (v.qs - v.qa) * (a1 + a2 - 2 * v.qa - c); },
            hint: T`The triangle between \(\sum MB\) and MC from A's quantity to \(Q^*\). Its height at A's quantity is \(\sum MB - MC\).`,
            mistakes: [[(Qs - QA) * (a2 - QA), 'Multiply by 1/2: it is a triangle.']] })
        ],
        solution: [
          T`\(\sum MB = (${a1} - Q) + (${a2} - Q) = ${a1 + a2} - 2Q\). Setting it equal to ${c}: \(Q^* = ${N(Qs)}\).`,
          T`On its own A buys where \(${a1} - Q = ${c}\): \(Q = ${QA}\). There \(MB_B = ${a2} - ${QA} = ${N(mbB)} < ${c}\), so B adds nothing: voluntary provision stops at ${QA}.`,
          T`\(DWL = \tfrac12(${N(Qs)} - ${QA})(${a1 + a2 - 2 * QA} - ${c}) = ${N(dwl)}\), that is $${N(dwl * 100)}.`
        ]
      };
    }
  });

  /* ---- 2. A negative externality and the Pigouvian tax (Examples 11.2, 11.4) ---- */
  D.add(11, {
    id: 'externality',
    title: 'Pollution and the Pigouvian tax',
    gen: function (g) {
      var rising = g.chance(0.4);
      var c = g.int(5, 30), a, e, m, QE, Qs, dwl, t, gap;
      if (!rising) {
        e = g.int(2, 15) * 2;
        a = c + e + g.int(5, 40) * 2;
        QE = (a - c) / 2; Qs = (a - c - e) / 2;
        gap = e; t = e;
      } else {
        m = g.pick([1, 2]);
        var step = m === 1 ? 6 : 4;
        a = c + step * g.int(4, 15);
        QE = (a - c) / 2; Qs = (a - c) / (2 + m);
        gap = m * QE; t = m * Qs;
      }
      dwl = 0.5 * (QE - Qs) * gap;
      var buyer = a - Qs;
      var mecStr = rising ? (m === 1 ? 'MEC = Q' : 'MEC = 2Q') : 'MEC = ' + e;
      var tm = rising ? [[m * QE, T`That is the damage of the last unit at the market quantity \(Q_E\). The tax should equal MEC at the efficient quantity \(Q^*\); a tax this large pushes output below \(Q^*\).`]] : [];
      return {
        data: { a: a, c: c, rising: rising, e: e, m: m },
        text: T`In a steel market, demand is \(P = ${a} - Q\) (so \(MB = ${a} - Q\)) and supply is \(PMC = ${c} + Q\). Each ton also does damage downstream: \(${mecStr}\).`,
        steps: [
          D.num('qe', 'Market quantity, ignoring the damage.', QE, { post: 'tons', hint: 'Set PMC = MB.' }),
          D.num('qs', 'Efficient quantity.', Qs, {
            post: 'tons', hint: T`\(SMC = PMC + MEC = ${rising ? c + ' + ' + (1 + m) + 'Q' : (c + e) + ' + Q'}\). Set SMC = MB.`,
            mistakes: rising ? [] : [[(a - c + e) / 2, 'The damage is a cost, so it adds to PMC: the efficient quantity is below the market quantity.']] }),
          D.num('dwl', 'Deadweight loss at the market quantity.', dwl, {
            pre: '$', uses: ['qe', 'qs'], carry: function (v) { return 0.5 * (v.qe - v.qs) * (rising ? m * v.qe : e); },
            hint: T`\(\tfrac12(Q_E - Q^*)\times[SMC(Q_E) - MB(Q_E)]\).`,
            mistakes: [[(QE - Qs) * gap, 'Multiply by 1/2: it is a triangle.']].concat(rising ? [] : [[e * QE, 'That is the total damage on all units. The deadweight loss is only the triangle between SMC and MB from Q* to QE.']]) }),
          D.num('t', 'Pigouvian tax per ton.', t, {
            pre: '$', uses: rising ? ['qs'] : [], carry: rising ? function (v) { return m * v.qs; } : null,
            hint: T`\(t^* = MEC(Q^*)\), the marginal damage at the efficient quantity.`, mistakes: tm }),
          D.num('pb', 'With the tax in place, what price do buyers pay?', buyer, {
            pre: '$', uses: ['qs'], carry: function (v) { return a - v.qs; }, hint: T`With the tax the market lands on \(Q^*\). Read the buyers' price off demand.`,
            mistakes: [[c + Qs, 'That is what sellers keep after the tax. Buyers pay the demand price.']] })
        ],
        solution: [
          T`Market: \(${c} + Q = ${a} - Q\) gives \(Q_E = ${N(QE)}\).`,
          rising
            ? T`\(SMC = ${c} + Q + ${m === 1 ? '' : m}Q = ${c} + ${1 + m}Q\). Setting it equal to MB: \(${2 + m}Q = ${a - c}\), \(Q^* = ${N(Qs)}\).`
            : T`\(SMC = ${c} + Q + ${e} = ${c + e} + Q\). Setting it equal to MB: \(2Q = ${a - c - e}\), \(Q^* = ${N(Qs)}\).`,
          T`At \(Q_E\): \(SMC - MB = ${N(gap)}\), so \(DWL = \tfrac12(${N(QE)} - ${N(Qs)})(${N(gap)}) = \$${N(dwl)}\).`,
          T`\(t^* = MEC(Q^*) = \$${N(t)}\). Check: \(${c} + Q + ${N(t)} = ${a} - Q\) gives \(Q = ${N(Qs)}\). Buyers pay $${N(buyer)}; sellers keep $${N(buyer - t)}.`
        ]
      };
    }
  });

  /* ---- 3. Cap-and-trade between two plants (Example 11.5) ---- */
  D.add(11, {
    id: 'cap-trade',
    title: 'Cap-and-trade',
    gen: function (g) {
      var al = g.int(1, 10), be;
      do { be = g.int(1, 10); } while (be === al);
      var s = al + be;
      var Tt = s * g.int(2, 12);
      if (Tt % 2) Tt += s;
      var aA = be * Tt / s, aB = al * Tt / s;
      var lam = al * aA;
      var cost = 0.5 * al * aA * aA + 0.5 * be * aB * aB;
      var eq = 0.5 * (al + be) * (Tt / 2) * (Tt / 2);
      return {
        data: { al: al, be: be, T: Tt },
        text: T`Plant A's marginal abatement cost is \(MAC_A = ${al === 1 ? '' : al}a_A\) and plant B's is \(MAC_B = ${be === 1 ? '' : be}a_B\), in dollars per ton, where \(a\) is tons abated. Together they must abate ${Tt} tons, and they can trade permits.`,
        steps: [
          D.num('aA', 'Tons plant A abates after trading.', aA, {
            post: 'tons', hint: T`Trading continues until the two MACs are equal: \(${al}a_A = ${be}a_B\), with \(a_A + a_B = ${Tt}\).`,
            mistakes: [[aB, 'Swapped: the plant with the lower MAC slope is the cheaper cleaner, so it abates more.'], [Tt / 2, 'Equal cuts are what trading moves away from. Set the MACs equal instead.']] }),
          D.num('aB', 'Tons plant B abates.', aB, { post: 'tons', uses: ['aA'], carry: function (v) { return Tt - v.aA; }, hint: 'The two must add up to the cap.' }),
          D.num('lam', 'Permit price.', lam, { pre: '$', uses: ['aA'], carry: function (v) { return al * v.aA; }, hint: 'Each plant’s MAC at its abatement; they should be equal.' }),
          D.num('cost', 'Total abatement cost with trading.', cost, {
            pre: '$', uses: ['aA', 'aB'], carry: function (v) { return 0.5 * al * v.aA * v.aA + 0.5 * be * v.aB * v.aB; },
            hint: T`Each plant's cost is the triangle under its MAC: \(\tfrac12 \times\) slope \(\times a^2\).`,
            mistakes: [[al * aA * aA + be * aB * aB, 'Multiply by 1/2: the cost is the triangle under the MAC line.'], [lam * Tt, 'That prices every ton at the last ton’s cost. Earlier tons are cheaper: use the triangles.']] }),
          D.num('save', 'How much does trading save compared with equal cuts?', eq - cost, {
            pre: '$', uses: ['cost'], carry: function (v) { return eq - v.cost; }, hint: T`Equal cuts: each plant abates ${Tt / 2} tons. Compute that cost and subtract step 4.` })
        ],
        solution: [
          T`\(${al}a_A = ${be}a_B\) and \(a_A + a_B = ${Tt}\) give \(a_A = ${N(aA)}\), \(a_B = ${N(aB)}\).`,
          T`Permit price \(\lambda = ${al}(${N(aA)}) = ${be}(${N(aB)}) = \$${N(lam)}\).`,
          T`Cost \(= \tfrac12(${al})(${N(aA)})^2 + \tfrac12(${be})(${N(aB)})^2 = \$${N(cost)}\). Equal cuts of ${Tt / 2} each cost \(\tfrac12(${al} + ${be})(${Tt / 2})^2 = \$${N(eq)}\), so trading saves $${N(eq - cost)}.`
        ]
      };
    }
  });

  /* ---- 4. A positive externality and the Pigouvian subsidy (11.4.1, 11.6.2) ---- */
  D.add(11, {
    id: 'subsidy',
    title: 'Positive externality and subsidy',
    gen: function (g) {
      var c = g.int(5, 20), s = g.int(2, 15) * 2;
      var a = c + g.int(10, 45) * 2;
      var QE = (a - c) / 2, Qs = (a - c + s) / 2;
      var dwl = 0.5 * (Qs - QE) * s;
      var pay = a - Qs, rec = c + Qs;
      return {
        data: { a: a, c: c, s: s },
        text: T`A flu shot's private benefit to the buyer is \(MB = ${a} - Q\), its supply is \(PMC = ${c} + Q\), and each shot also protects other people, worth \(MEB = ${s}\).`,
        steps: [
          D.num('qe', 'Market quantity.', QE, { hint: 'Buyers count only their own benefit: MB = PMC.' }),
          D.num('qs', 'Efficient quantity.', Qs, { hint: T`\(SMB = MB + MEB = ${a + s} - Q\). Set SMB = PMC.`,
            mistakes: [[(a - c - s) / 2, 'An external benefit adds to the buyers’ benefit, so the efficient quantity is above the market quantity.']] }),
          D.num('dwl', 'Deadweight loss at the market quantity.', dwl, {
            pre: '$', uses: ['qe', 'qs'], carry: function (v) { return 0.5 * (v.qs - v.qe) * s; }, hint: T`\(\tfrac12(Q^* - Q_E)\times[SMB(Q_E) - PMC(Q_E)]\).`,
            mistakes: [[(Qs - QE) * s, 'Multiply by 1/2: it is a triangle.']] }),
          D.num('sub', 'Pigouvian subsidy per shot.', s, { pre: '$', hint: T`\(s^* = MEB(Q^*)\).` }),
          D.num('pay', 'With the subsidy paid to buyers, how much does a buyer pay out of pocket?', pay, {
            pre: '$', uses: ['qs'], carry: function (v) { return a - v.qs; }, hint: T`The market now reaches \(Q^*\). Buyers pay their own MB there; sellers receive PMC.`,
            mistakes: [[rec, 'That is what sellers receive. Buyers pay that minus the subsidy.']] })
        ],
        solution: [
          T`Market: \(${a} - Q = ${c} + Q\) gives \(Q_E = ${N(QE)}\). Efficient: \(${a + s} - Q = ${c} + Q\) gives \(Q^* = ${N(Qs)}\).`,
          T`\(DWL = \tfrac12(${N(Qs)} - ${N(QE)})(${s}) = \$${N(dwl)}\).`,
          T`Subsidy \(s^* = \$${s}\). At \(Q^* = ${N(Qs)}\) buyers pay \(MB = \$${N(pay)}\) out of pocket and sellers receive \(PMC = \$${N(rec)}\); the $${s} gap is the subsidy.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
