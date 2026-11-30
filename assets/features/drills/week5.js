/* Week 5 practice problems: production (textbook chapter 5). Notation as in
 * the chapter: q = A K^a L^b, bundles written (L, K) with labor on the
 * horizontal axis, MRTS = dK/dL = -MPL/MPK = -(b/a)(K/L); returns to scale by
 * a + b against 1 (5.7.1). */
(function (root) {
  'use strict';
  var D = root.Drills, U = D.util, N = U.n, T = String.raw;
  if (!D) return;

  function aStr(A) { return A === 1 ? '' : String(A); }

  /* ---- 1. Marginal products and the MRTS (Examples 5.1, 5.3) ---- */
  D.add(5, {
    id: 'mp-mrts',
    title: 'Marginal products and the MRTS',
    gen: function (g) {
      var A = g.pick([1, 2, 4, 10]), a, b, L, K, q, mpl, mpk, fstr, solMP;
      if (g.chance(0.6)) {
        a = 0.5; b = 0.5;
        var m = g.int(1, 4), nn = g.int(1, 4), t = g.pick([1, 2]);
        while (nn === m) nn = g.int(1, 4);
        L = t * m * m; K = t * nn * nn;
        q = A * t * m * nn;
        mpl = A / 2 * nn / m; mpk = A / 2 * m / nn;
        fstr = T`q = ${aStr(A)}K^{1/2}L^{1/2}`;
        solMP = T`\(MP_L = \tfrac{${A}}{2}K^{1/2}L^{-1/2} = \tfrac{${A}}{2}\sqrt{K/L} = \tfrac{${A}}{2}\sqrt{${K}/${L}} = ${N(mpl, 4)}\) and \(MP_K = \tfrac{${A}}{2}\sqrt{L/K} = ${N(mpk, 4)}\).`;
      } else {
        a = 1 / 3; b = 2 / 3;
        var m3 = g.int(1, 3), n3 = g.int(1, 3);
        while (n3 === m3) n3 = g.int(1, 3);
        L = m3 * m3 * m3; K = n3 * n3 * n3;
        q = A * n3 * m3 * m3;
        mpl = A * (2 / 3) * n3 / m3;            // (2/3) A (K/L)^(1/3)
        mpk = A * (1 / 3) * (m3 * m3) / (n3 * n3); // (1/3) A (L/K)^(2/3)
        fstr = T`q = ${aStr(A)}K^{1/3}L^{2/3}`;
        solMP = T`\(MP_L = \tfrac23 ${aStr(A)}K^{1/3}L^{-1/3} = \tfrac23 ${aStr(A)}(K/L)^{1/3} = ${N(mpl, 4)}\) and \(MP_K = \tfrac13 ${aStr(A)}K^{-2/3}L^{2/3} = \tfrac13 ${aStr(A)}(L/K)^{2/3} = ${N(mpk, 4)}\).`;
      }
      var mrts = -mpl / mpk;
      var mm = [[-mrts, 'Keep the minus sign: the isoquant slopes down, MRTS = −MPL/MPK.'], [-mpk / mpl, 'Upside down. Labor is on the horizontal axis, so MPL goes on top: MRTS = −MPL/MPK.']];
      if (a !== b) mm.push([-K / L, T`\(-K/L\) holds only when the two exponents are equal. Here \(MRTS = -\dfrac{b}{a}\cdot\dfrac{K}{L}\) with \(b = 2/3\) on \(L\) and \(a = 1/3\) on \(K\).`]);
      return {
        data: { A: A, a: a, b: b, L: L, K: K },
        text: T`A kitchen's production function is \(${fstr}\), with \(L\) cooks and \(K\) oven-hours a day. It uses the bundle \((L, K) = (${L}, ${K})\).`,
        steps: [
          D.num('q', 'Output at this bundle.', q, { post: 'units', hint: T`Put \(L = ${L}\) and \(K = ${K}\) into \(${fstr}\).` }),
          D.num('mpl', T`Marginal product of labor, \(MP_L\), at this bundle.`, mpl, {
            hint: T`\(MP_L = \partial q/\partial L\): hold \(K\) fixed and use the power rule on \(L\).`,
            mistakes: [[b * q, 'The power rule also lowers the exponent on L by one.'], [mpk, 'That is the marginal product of capital. Differentiate with respect to L.'], [q / L, 'That is output per cook, an average. The marginal product is the derivative.']] }),
          D.num('mpk', T`Marginal product of capital, \(MP_K\), at this bundle.`, mpk, {
            hint: T`\(MP_K = \partial q/\partial K\): hold \(L\) fixed.`, mistakes: [[mpl, 'That is the marginal product of labor again.'], [q / K, 'That is output per oven-hour, an average.']] }),
          D.num('mrts', T`The MRTS at this bundle, with its sign (the textbook writes it as a negative number).`, mrts, {
            uses: ['mpl', 'mpk'], carry: function (v) { return -v.mpl / v.mpk; },
            hint: T`\(MRTS = \Delta K/\Delta L = -MP_L/MP_K\).`, mistakes: mm })
        ],
        solution: [
          T`\(q = ${N(q)}\).`,
          solMP,
          T`\(MRTS = -\dfrac{MP_L}{MP_K} = -\dfrac{${N(mpl, 4)}}{${N(mpk, 4)}} = ${N(mrts, 4)}\), the same as \(-\dfrac{b}{a}\cdot\dfrac{K}{L} = -\dfrac{${N(b, 4)}}{${N(a, 4)}}\cdot\dfrac{${K}}{${L}}\). One more cook replaces about ${N(-mrts)} oven-hours.`
        ]
      };
    }
  });

  /* ---- 2. Returns to scale (Section 5.7, Example 5.4) ---- */
  D.add(5, {
    id: 'rts',
    title: 'Returns to scale',
    gen: function (g) {
      var ex = g.pick([[0.5, 0.5], [0.3, 0.7], [0.6, 0.6], [0.4, 0.4], [0.25, 0.5], [0.5, 0.75], [0.2, 0.3], [0.7, 0.5], [0.3, 0.3], [0.6, 0.4], [0.75, 0.5], [0.4, 0.2]]);
      var a = ex[0], b = ex[1], s = a + b;
      var lam = g.pick([2, 3]);
      var q0 = g.pick([100, 200, 400, 500]);
      var f = Math.pow(lam, s);
      var c = Math.abs(s - 1) < 1e-9 ? 'crs' : s > 1 ? 'irs' : 'drs';
      var A = g.pick([1, 2, 5]);
      var opts = [['irs', 'Increasing returns to scale'], ['crs', 'Constant returns to scale'], ['drs', 'Decreasing returns to scale']];
      var times = lam === 2 ? 'doubles' : 'triples';
      return {
        data: { a: a, b: b, lam: lam, q0: q0 },
        text: T`A firm's production function is \(q = ${aStr(A)}K^{${N(a)}}L^{${N(b)}}\). It now makes ${q0} units. It ${times} both inputs.`,
        steps: [
          D.num('s', 'Add the exponents.', s, { hint: 'The Cobb-Douglas test: a + b.' }),
          D.pick('c', 'This technology has', opts, c, {
            uses: ['s'], carry: function (v) { return Math.abs(v.s - 1) < 1e-9 ? 'crs' : v.s > 1 ? 'irs' : 'drs'; },
            hint: 'Compare a + b with 1.',
            mistakes: [[c === 'irs' ? 'drs' : 'irs', 'Check the direction: a + b above 1 means output more than doubles when inputs double (increasing returns); below 1, less than doubles.']] }),
          D.num('f', T`By what factor does output grow? (\(\lambda^{a+b}\))`, f, {
            uses: ['s'], carry: function (v) { return Math.pow(lam, v.s); },
            hint: T`\((\lambda K)^a(\lambda L)^b = \lambda^{a+b}K^aL^b\), with \(\lambda = ${lam}\).`,
            mistakes: [[lam, 'Output grows by the same factor as the inputs only under constant returns, a + b = 1.'], [lam * s, 'Raise lambda to the power a + b; do not multiply them.']] }),
          D.num('q1', 'New output.', q0 * f, {
            post: 'units', uses: ['f'], carry: function (v) { return q0 * v.f; }, dp: 1, hint: 'Multiply the old output by the factor from step 3.' })
        ],
        solution: [
          T`\(a + b = ${N(a)} + ${N(b)} = ${N(s)}\), ${c === 'crs' ? 'equal to 1: constant returns to scale' : c === 'irs' ? 'above 1: increasing returns to scale' : 'below 1: decreasing returns to scale'}.`,
          T`Scaling both inputs by \(\lambda = ${lam}\) scales output by \(\lambda^{a+b} = ${lam}^{${N(s)}} = ${N(f, 4)}\).`,
          T`New output \(= ${q0} \times ${N(f, 4)} = ${N(q0 * f, 1)}\) units.`
        ]
      };
    }
  });

  /* ---- 3. The short run: total and marginal product (Section 5.3, Example 5.2) ---- */
  D.add(5, {
    id: 'short-run',
    title: 'Total and marginal product',
    gen: function (g) {
      var A = g.pick([1, 2, 5]);
      var r = g.int(2, 5), Kb = r * r;
      var s = g.int(2, 6), L0 = s * s;
      var c = A * r;                 // TP(L) = c * sqrt(L)
      var tp = c * s;
      var dtp = tp - c * Math.sqrt(L0 - 1);
      var mpl = c / (2 * s);
      var ap = tp / L0;
      return {
        data: { A: A, Kb: Kb, L0: L0 },
        text: T`A kitchen has \(q = ${aStr(A)}K^{1/2}L^{1/2}\). In the short run its oven time is fixed at \(\bar K = ${Kb}\) hours, so output depends on the number of cooks \(L\) alone.`,
        steps: [
          D.num('tp', T`Total product with \(L = ${L0}\) cooks.`, tp, { post: 'units', hint: T`With \(K = ${Kb}\), \(TP(L) = ${aStr(A)}\sqrt{${Kb}}\sqrt{L} = ${c}\sqrt{L}\).` }),
          D.num('dtp', T`How much does the ${L0}th cook add, \(TP(${L0}) - TP(${L0 - 1})\)?`, dtp, {
            post: 'units', uses: ['tp'], carry: function (v) { return v.tp - c * Math.sqrt(L0 - 1); },
            hint: T`Compute \(TP(${L0 - 1}) = ${c}\sqrt{${L0 - 1}}\) and subtract it from step 1.`,
            mistakes: [[mpl, 'That is the derivative at L = ' + L0 + '. This step asks for the one-unit change, the difference in TP.'], [ap, 'That is output per cook, TP/L, an average. The extra cook adds the difference in total product.']] }),
          D.num('mpl', T`Marginal product of labor (the derivative) at \(L = ${L0}\).`, mpl, {
            hint: T`\(MP_L = \dfrac{d}{dL}\left(${c}L^{1/2}\right) = \tfrac{${c}}{2}L^{-1/2}\).`,
            mistakes: [[ap, 'That is the average product TP/L. The marginal product is the derivative of TP, here half the average.'], [dtp, 'That is the one-unit change from step 2. The derivative is the slope at L = ' + L0 + ' itself; the two are close but not equal.'], [c / 2, T`That is \(\tfrac{${c}}{2}\) without the \(L^{-1/2}\). Put \(L = ${L0}\) into \(\tfrac{${c}}{2}L^{-1/2}\).`]] }),
          D.pick('dim', T`Compared with the ${L0}th cook, does the ${L0 + 1}th cook add more or less output?`, [['less', 'Less: diminishing marginal product'], ['more', 'More'], ['same', 'The same']], 'less', {
            hint: 'With capital fixed, each extra cook has less oven time to work with.',
            mistakes: [['more', 'MPL = ' + c / 2 + '/√L falls as L rises: the law of diminishing marginal product.'], ['same', 'MPL = ' + c / 2 + '/√L depends on L, so it changes. It falls.']] })
        ],
        solution: [
          T`\(TP(${L0}) = ${c}\sqrt{${L0}} = ${tp}\).`,
          T`\(TP(${L0 - 1}) = ${c}\sqrt{${L0 - 1}} \approx ${N(c * Math.sqrt(L0 - 1), 3)}\), so the ${L0}th cook adds about \(${N(dtp, 3)}\) units.`,
          T`\(MP_L = \tfrac{${c}}{2\sqrt{L}} = \tfrac{${c}}{2\times${s}} = ${N(mpl, 4)}\), close to the one-unit change. The average product is \(${tp}/${L0} = ${N(ap, 4)}\), twice as large: do not confuse the two.`,
          'Each extra cook adds less than the one before: diminishing marginal product.'
        ]
      };
    }
  });

  /* ---- 4. Isoquants (Section 5.4) ---- */
  D.add(5, {
    id: 'isoquant',
    title: 'Isoquants',
    gen: function (g) {
      var A = g.pick([1, 2]);
      var m = g.pick([4, 6, 8, 10, 12]);
      var Nn = m * m, q = A * m;
      var dv = []; for (var d = 1; d <= Nn; d++) if (Nn % d === 0 && d !== m) dv.push(d);
      var L1 = g.pick(dv), L2 = g.pick(dv);
      while (L2 === L1) L2 = g.pick(dv);
      var K1 = Nn / L1, K2 = Nn / L2;
      return {
        data: { A: A, q: q, L1: L1, L2: L2 },
        text: T`A firm has \(q = ${aStr(A)}K^{1/2}L^{1/2}\) and wants to make \(q = ${q}\) units.`,
        steps: [
          D.num('k1', T`How much capital does it need if it uses \(L = ${L1}\)?`, K1, {
            hint: T`Set \(${aStr(A)}\sqrt{KL} = ${q}\), so \(KL = ${Nn}\). Solve for \(K\).`,
            mistakes: [[q / L1, T`Square first: \(\sqrt{KL} = ${m}\) means \(KL = ${Nn}\), not \(${q}\).`], [q * q / L1, A === 1 ? null : 'Divide by A before squaring: KL = (q/A)².']].filter(function (x) { return x[1]; }) }),
          D.num('k2', T`And with \(L = ${L2}\)?`, K2, { hint: T`Same isoquant: \(KL = ${Nn}\).` }),
          D.num('mrts', T`MRTS at the bundle \((L, K) = (${L1}, ${N(K1)})\), with its sign.`, -K1 / L1, {
            uses: ['k1'], carry: function (v) { return -v.k1 / L1; },
            hint: T`For \(K^{1/2}L^{1/2}\), \(MRTS = -K/L\).`,
            mistakes: [[K1 / L1, 'Keep the minus sign: the isoquant slopes down.'], [-L1 / K1, 'Upside down: MRTS = −K/L here, with labor on the horizontal axis.']] })
        ],
        solution: [
          T`On this isoquant \(${aStr(A)}\sqrt{KL} = ${q}\), so \(KL = ${Nn}\) and \(K = ${Nn}/L\).`,
          T`\(L = ${L1}\): \(K = ${N(K1)}\). \(L = ${L2}\): \(K = ${N(K2)}\). Both bundles make ${q} units.`,
          T`\(MRTS = -K/L = -${N(K1)}/${L1} = ${N(-K1 / L1, 4)}\): there one cook can replace about ${N(K1 / L1)} units of capital.`
        ]
      };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
