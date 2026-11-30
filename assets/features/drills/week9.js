/* Week 9 practice problems: two-part pricing, natural monopoly, game theory
 * (textbook chapter 9). Two-part pricing sets the usage price at MC and the
 * fee at the consumer surplus (9.2, Table 9.1); with two types and one fee,
 * the fee is CS_L (keep both) or CS_H (keep only H) (Example 9.1); natural
 * monopoly regulation by P = MC (loss = FC) or P = AC, larger root
 * (Example 9.2); Nash equilibrium by best responses (Example 9.4). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  /* ---- 1. Two-part pricing with identical consumers (Section 9.2) ---- */
  D.add(9, {
    id: 'two-part',
    title: 'Two-part pricing',
    gen: function (g) {
      var c = g.int(1, 10), m = g.int(2, 10) * 2;
      var a = c + m;
      var q = m, fee = 0.5 * m * m, piM = (m / 2) * (m / 2);
      var place = g.pick(['A golf club', 'A gym', 'A water park', 'A climbing wall']);
      return {
        data: { a: a, c: c },
        text: T`${place} has many identical customers, each with demand \(P = ${a} - q\) for visits a month. Each visit costs the club $${c}. It charges a usage price \(p\) per visit plus a monthly fee \(F\).`,
        steps: [
          D.num('p', 'Profit-maximizing usage price per visit.', c, {
            pre: '$', hint: 'Every visit worth more than it costs should happen, and the fee then collects the surplus.',
            mistakes: [[0, 'A zero usage price makes the fee as large as possible, but the club loses its cost on every visit. The fee is not the profit. Set p = MC.'], [(a + c) / 2, 'That is the single-price monopoly price. With a fee the club does better pricing visits at marginal cost.']] }),
          D.num('q', 'Visits per customer at that price.', q, { post: 'visits', uses: ['p'], carry: function (v) { return a - v.p; }, hint: 'Read the quantity off the demand curve.' }),
          D.num('F', 'The largest monthly fee the customer will pay.', fee, {
            pre: '$', uses: ['p'], carry: function (v) { return 0.5 * (a - v.p) * (a - v.p); }, hint: 'Her consumer surplus at the usage price: the triangle under demand and above p.',
            mistakes: [[m * m, 'Multiply by 1/2: consumer surplus is a triangle.']] }),
          D.num('pi', 'Profit per customer.', fee, {
            pre: '$', uses: ['p', 'F'], carry: function (v) { return v.F + (v.p - c) * (a - v.p); }, hint: 'The fee plus the margin (p − MC) on every visit.' }),
          D.num('piM', 'For comparison: profit per customer with a single price and no fee.', piM, {
            pre: '$', hint: T`Set \(MR = ${a} - 2q = ${c}\), read the price off demand, then profit \(= (P - MC)q\).`,
            mistakes: [[fee, 'That is the two-part profit. With one price the monopolist sets MR = MC.']] })
        ],
        solution: [
          T`Usage price \(p = MC = \$${c}\), so each customer makes \(${a} - ${c} = ${q}\) visits.`,
          T`Fee \(= CS = \tfrac12(${q})(${a} - ${c}) = \$${N(fee)}\), and with no margin on visits the profit per customer is the fee, $${N(fee)}.`,
          T`A single price: \(MR = ${a} - 2q = ${c}\) gives \(q = ${m / 2}\), \(P = \$${a - m / 2}\), profit \((${a - m / 2} - ${c})(${m / 2}) = \$${N(piM)}\). Two-part pricing doubles it and leaves no deadweight loss.`
        ]
      };
    }
  });

  /* ---- 2. One fee, two types (Example 9.1) ---- */
  D.add(9, {
    id: 'two-types',
    title: 'One fee, two types',
    gen: function (g) {
      var c, mH, mL, guard = 0;
      do {
        c = g.int(1, 6); mH = g.int(8, 24); mL = g.int(3, mH - 2);
        guard++;
      } while (guard < 200 && Math.abs(2 * mL * mL - mH * mH) < 4);
      var aH = c + mH, aL = c + mL;
      var csH = 0.5 * mH * mH, csL = 0.5 * mL * mL;
      var pA = csH + csL, pB = 2 * csL, pC = csH;
      var best = pB > pC ? 'B' : 'C';
      var val = pA - Math.max(pB, pC);
      return {
        data: { aH: aH, aL: aL, c: c },
        text: T`A gym has two kinds of potential members, half of each. A fitness fan has demand \(P_H = ${aH} - Q_H\) for visits a month and a casual exerciser \(P_L = ${aL} - Q_L\). Each visit costs the gym $${c}. It sets the visit price at $${c} and chooses a monthly fee. Work with one pair of members, one of each type.`,
        steps: [
          D.num('csH', 'Surplus of a fitness fan at a visit price of $' + c + '.', csH, { pre: '$', hint: T`\(\tfrac12 \times\) visits \(\times\) (\(${aH} - ${c}\)).`, mistakes: [[mH * mH, 'Multiply by 1/2: it is a triangle.']] }),
          D.num('csL', 'Surplus of a casual exerciser.', csL, { pre: '$', hint: T`\(\tfrac12 \times\) visits \(\times\) (\(${aL} - ${c}\)).`, mistakes: [[mL * mL, 'Multiply by 1/2: it is a triangle.']] }),
          D.num('pB', 'Profit per pair with one fee low enough to keep both types.', pB, {
            pre: '$', uses: ['csL'], carry: function (v) { return 2 * v.csL; }, hint: 'The fee can be at most the casual exerciser’s surplus, and both pay it.',
            mistakes: [[csL + csH, 'The gym cannot tell the types apart, so it cannot charge each its own surplus. One fee for both: at most CS_L.'], [csL, 'Both members pay the fee, so count it twice.']] }),
          D.num('pC', 'Profit per pair with one fee high enough that only fitness fans join.', pC, {
            pre: '$', uses: ['csH'], carry: function (v) { return v.csH; }, hint: 'The fee equals the fan’s surplus; casual exercisers stay home.' }),
          D.pick('best', 'If the gym cannot tell the types apart, which fee does it choose?', [['B', 'The low fee: keep both types'], ['C', 'The high fee: fitness fans only']], best, {
            uses: ['pB', 'pC'], carry: function (v) { return v.pB > v.pC ? 'B' : 'C'; }, hint: 'Compare your answers to steps 3 and 4.' }),
          D.num('val', 'How much per pair would it be worth to the gym to tell the types apart?', val, {
            pre: '$', uses: ['csH', 'csL', 'pB', 'pC'], carry: function (v) { return v.csH + v.csL - Math.max(v.pB, v.pC); },
            hint: 'With separate fees it collects both surpluses. Subtract the best single-fee profit.' })
        ],
        solution: [
          T`At $${c} a visit: a fan makes ${mH} visits, \(CS_H = \tfrac12(${mH})(${mH}) = \$${N(csH)}\); a casual member makes ${mL}, \(CS_L = \$${N(csL)}\).`,
          T`Keep both: fee $${N(csL)}, profit \(2 \times ${N(csL)} = \$${N(pB)}\) per pair (the fan keeps $${N(csH - csL)} of information rent). Fans only: profit $${N(pC)}.`,
          T`So the gym picks the ${best === 'B' ? 'low fee and keeps both types' : 'high fee and serves only fans; casual members are shut out'}. Separate fees would earn $${N(pA)}, so knowing the types is worth $${N(val)} per pair.`
        ]
      };
    }
  });

  /* ---- 3. Regulating a natural monopoly (Example 9.2) ---- */
  D.add(9, {
    id: 'nat-mono',
    title: 'Natural monopoly regulation',
    gen: function (g) {
      var r1, r2;
      do { r1 = g.int(1, 8); r2 = g.int(r1 + 2, 16); } while ((r1 + r2) % 2);
      var c = g.int(2, 10);
      var a = c + r1 + r2, F = r1 * r2;
      var QA = (r1 + r2) / 2, PA = a - QA, piA = (PA - c) * QA - F;
      var Qmc = a - c;
      return {
        data: { a: a, c: c, F: F },
        text: T`A water utility faces market demand \(P = ${a} - Q\) and has total cost \(TC = ${F} + ${c}Q\): a fixed network cost of ${F} and a marginal cost of $${c}. (Money in thousands of dollars a month.)`,
        steps: [
          D.num('qa', 'Unregulated quantity.', QA, { post: 'units', hint: T`An unregulated monopoly sets \(MR = ${a} - 2Q = ${c}\).`, mistakes: [[Qmc, 'That is where P = MC. An unregulated monopoly sets MR = MC.']] }),
          D.num('pa', 'Unregulated price.', PA, { pre: '$', uses: ['qa'], carry: function (v) { return a - v.qa; }, hint: 'Read it off demand.', mistakes: [[c, 'The price comes from the demand curve, not from MC.']] }),
          D.num('pia', 'Unregulated profit.', piA, {
            pre: '$', uses: ['qa', 'pa'], carry: function (v) { return (v.pa - c) * v.qa - F; }, hint: 'Revenue minus total cost, including the fixed cost.',
            mistakes: [[piA + F, 'Subtract the fixed network cost.']] }),
          D.num('pimc', 'Profit if the regulator requires P = MC (negative for a loss).', -F, {
            pre: '$', hint: T`At \(P = ${c}\) every unit covers its own cost, but nothing pays for the network.`,
            mistakes: [[0, 'Each unit covers its marginal cost, but the fixed cost is not covered: the loss equals the fixed cost.'], [F, 'It is a loss, so the answer is negative.']] }),
          D.num('qac', 'Quantity if the regulator requires P = AC (break-even).', r2, {
            post: 'units', hint: T`Set \(${a} - Q = ${F}/Q + ${c}\). Multiply by \(Q\): \(Q^2 - ${a - c}Q + ${F} = 0\). Take the larger root.`,
            mistakes: [[r1, 'That root also breaks even, but at a higher price and less output. The regulator picks the larger root.']] }),
          D.num('pac', 'Price under P = AC.', a - r2, { pre: '$', uses: ['qac'], carry: function (v) { return a - v.qac; }, hint: 'Read it off demand; check that it equals AC there.' })
        ],
        solution: [
          T`Unregulated: \(${a} - 2Q = ${c}\) gives \(Q = ${N(QA)}\), \(P = \$${N(PA)}\), profit \(${N(PA)}(${N(QA)}) - (${F} + ${c} \times ${N(QA)}) = ${N(piA)}\).`,
          T`\(P = MC\): \(Q = ${Qmc}\) at \(P = ${c}\), profit \(${c}(${Qmc}) - (${F} + ${c}(${Qmc})) = -${F}\). The loss is the fixed cost.`,
          T`\(P = AC\): \(Q^2 - ${a - c}Q + ${F} = (Q - ${r1})(Q - ${r2}) = 0\). The larger root, \(Q = ${r2}\), gives \(P = \$${a - r2}\); check \(AC = ${F}/${r2} + ${c} = ${N(F / r2 + c)}\).`
        ]
      };
    }
  });

  /* ---- 4. Best responses and Nash equilibrium (Section 9.4) ---- */
  D.add(9, {
    id: 'nash',
    title: 'Nash equilibrium',
    gen: function (g) {
      var sc = g.pick([
        { who: 'Two gas stations on the same corner', A: 'Station A', B: 'Station B', s: ['High', 'Low'], what: 'charge a High or a Low price', unit: 'daily profit in dollars' },
        { who: 'Two coffee chains', A: 'Chain A', B: 'Chain B', s: ['Advertise', 'Don’t'], what: 'advertise or not', unit: 'monthly profit in thousands of dollars' },
        { who: 'Two airlines on one route', A: 'Airline A', B: 'Airline B', s: ['Expand', 'Hold'], what: 'expand capacity or hold it', unit: 'profit in millions of dollars' },
        { who: 'Two stores', A: 'Store A', B: 'Store B', s: ['Open Sunday', 'Close Sunday'], what: 'open on Sunday or not', unit: 'weekly profit in hundreds of dollars' }
      ]);
      var pa, pb, guard = 0, ne;
      function brA(pa, col) { return pa[0][col] > pa[1][col] ? 0 : 1; }
      function brB(pb, row) { return pb[row][0] > pb[row][1] ? 0 : 1; }
      do {
        pa = [[g.int(0, 12), g.int(0, 12)], [g.int(0, 12), g.int(0, 12)]];
        pb = [[g.int(0, 12), g.int(0, 12)], [g.int(0, 12), g.int(0, 12)]];
        ne = [];
        for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) if (brA(pa, c) === r && brB(pb, r) === c) ne.push([r, c]);
        guard++;
      } while (guard < 500 && (pa[0][0] === pa[1][0] || pa[0][1] === pa[1][1] || pb[0][0] === pb[0][1] || pb[1][0] === pb[1][1] || ne.length !== 1));
      var S = sc.s, cell = ne[0];
      var cellId = function (r, c) { return 'r' + r + 'c' + c; };
      var opts = [[cellId(0, 0), sc.A + ' ' + S[0] + ', ' + sc.B + ' ' + S[0]], [cellId(0, 1), sc.A + ' ' + S[0] + ', ' + sc.B + ' ' + S[1]], [cellId(1, 0), sc.A + ' ' + S[1] + ', ' + sc.B + ' ' + S[0]], [cellId(1, 1), sc.A + ' ' + S[1] + ', ' + sc.B + ' ' + S[1]]];
      var table = '<div class="dr-tablewrap"><table class="dr-game"><caption>Payoffs: ' + sc.A + ' first, ' + sc.B + ' second (' + sc.unit + ')</caption>' +
        '<tr><td></td><th scope="col">' + sc.B + ': ' + S[0] + '</th><th scope="col">' + sc.B + ': ' + S[1] + '</th></tr>' +
        [0, 1].map(function (r) { return '<tr><th scope="row">' + sc.A + ': ' + S[r] + '</th><td>' + pa[r][0] + ', ' + pb[r][0] + '</td><td>' + pa[r][1] + ', ' + pb[r][1] + '</td></tr>'; }).join('') + '</table></div>';
      var rowOpts = [['0', S[0]], ['1', S[1]]];
      var bA0 = String(brA(pa, 0)), bA1 = String(brA(pa, 1)), bB0 = String(brB(pb, 0)), bB1 = String(brB(pb, 1));
      var cmpA = 'Compare ' + sc.A + '’s payoffs (the first numbers) down that column.';
      var cmpB = 'Compare ' + sc.B + '’s payoffs (the second numbers) across that row.';
      return {
        data: { pa: pa, pb: pb },
        text: sc.who + ' each choose at the same time whether to ' + sc.what + '.' + table,
        steps: [
          D.pick('a0', sc.A + '’s best response if ' + sc.B + ' plays ' + S[0] + ':', rowOpts, bA0, { hint: cmpA, mistakes: [[bA0 === '0' ? '1' : '0', 'Use ' + sc.A + '’s own payoffs, the first number in each cell, in the ' + S[0] + ' column.']] }),
          D.pick('a1', sc.A + '’s best response if ' + sc.B + ' plays ' + S[1] + ':', rowOpts, bA1, { hint: cmpA }),
          D.pick('b0', sc.B + '’s best response if ' + sc.A + ' plays ' + S[0] + ':', rowOpts, bB0, { hint: cmpB, mistakes: [[bB0 === '0' ? '1' : '0', 'Use ' + sc.B + '’s payoffs, the second number in each cell, along the ' + S[0] + ' row.']] }),
          D.pick('b1', sc.B + '’s best response if ' + sc.A + ' plays ' + S[1] + ':', rowOpts, bB1, { hint: cmpB }),
          D.pick('ne', 'The Nash equilibrium is', opts, cellId(cell[0], cell[1]), {
            uses: ['a0', 'a1', 'b0', 'b1'], carry: function (v) {
              var f = []; for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) if (String(r) === v['a' + c] && String(c) === v['b' + r]) f.push(cellId(r, c));
              return f.length === 1 ? f[0] : null; },
            hint: 'The cell where each player’s strategy is a best response to the other’s. Neither wants to change on its own.' }),
          D.num('pay', sc.A + '’s payoff in the equilibrium.', pa[cell[0]][cell[1]], { dp: 0, hint: 'The first number in the equilibrium cell.',
            mistakes: [[pb[cell[0]][cell[1]], 'That is ' + sc.B + '’s payoff, the second number.']] })
        ],
        solution: [
          sc.A + ': against ' + S[0] + ' the best reply is ' + S[+bA0] + ' (' + pa[+bA0][0] + ' > ' + pa[1 - bA0][0] + '); against ' + S[1] + ' it is ' + S[+bA1] + ' (' + pa[+bA1][1] + ' > ' + pa[1 - bA1][1] + ').' + (bA0 === bA1 ? ' So ' + S[+bA0] + ' is dominant for ' + sc.A + '.' : ''),
          sc.B + ': against ' + S[0] + ' the best reply is ' + S[+bB0] + ' (' + pb[0][+bB0] + ' > ' + pb[0][1 - bB0] + '); against ' + S[1] + ' it is ' + S[+bB1] + ' (' + pb[1][+bB1] + ' > ' + pb[1][1 - bB1] + ').' + (bB0 === bB1 ? ' So ' + S[+bB0] + ' is dominant for ' + sc.B + '.' : ''),
          'Only (' + S[cell[0]] + ', ' + S[cell[1]] + ') has both players at a best response, so it is the Nash equilibrium, with payoffs ' + pa[cell[0]][cell[1]] + ' and ' + pb[cell[0]][cell[1]] + '.'
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
