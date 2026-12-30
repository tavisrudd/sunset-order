'use strict';
// Working figures for "The Picard-Fuchs Order of the Two-Dimensional Sunset Pencil".
// levels: the Jordan chains of the product system and the two cuts D, D - b, D - b - c (after Theorem 1.1).
// edges:  two edges, with the first-order operator, its polynomial source and the logarithm (after Theorem 1.2).
// All counts are integers. The second figure uses the closed formulas for two edges.
function createPlateControls($, element) {
  const SVG = 'http://www.w3.org/2000/svg', SUBS = '₀₁₂₃₄₅₆';
  let current = null;

  const signed = n => (n < 0 ? '−' : '') + Math.abs(n);
  function drawn(name, attributes, text) {
    const el = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  // The elements of a control stay in place, so the keyboard focus does too.
  function slider(row, name, label, min, max, get, set) {
    const input = element('input', ''), text = element('label', label), shown = element('span', '');
    Object.assign(input, { type: 'range', step: 1, min, max, id: 'sun-' + name });
    input.dataset.control = name;
    text.htmlFor = input.id;
    input.oninput = () => { set(Number(input.value)); current.draw(); };
    row.append(text, input, shown);
    return value => {
      input.value = get();
      shown.textContent = value;
      input.setAttribute('aria-valuetext', value);
    };
  }
  function choice(row, items, get, set) {
    const buttons = items.map(([value, label]) => {
      const b = element('button', label);
      b.type = 'button';
      b.dataset.value = value;
      b.onclick = () => { set(value); current.draw(); };
      return b;
    });
    row.append(...buttons);
    return () => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.value === get())); };
  }
  function rows(body, data) {
    body.replaceChildren(...data.map(cells => {
      const row = element('tr', '');
      row.append(...cells.map(cell => element('td', cell)));
      return row;
    }));
  }

  // The coefficients of B(z), one factor 1 + z + ... + z^m for each distinct mass of multiplicity m.
  function levelSizes(multiplicities) {
    return multiplicities.reduce((sizes, m) => {
      const next = Array(sizes.length + m).fill(0);
      sizes.forEach((size, k) => { for (let i = 0; i <= m; i++) next[k + i] += size; });
      return next;
    }, [1]);
  }
  const PRESETS = { balanced: [1, 2, 3, 4], shifted: [1, 2, 3, 5], repeated: [1, 1, 3, 5], equal: [1, 1, 1, 1] };
  function levels(box) {
    box.innerHTML =
      '<svg viewBox="0 0 360 250" role="img"></svg>' +
      '<div class="figure-controls" data-row="stage" role="group" aria-label="Laplace transforms applied"></div>' +
      '<p class="figure-result" role="status"></p>' +
      '<div class="figure-controls" data-row="preset" role="group" aria-label="Mass lists to start from"></div>' +
      '<div class="figure-controls" data-row="count" role="group" aria-label="Number of edges"></div>' +
      '<div class="masses">' + [1, 2, 3, 4, 5, 6].map(i => '<div class="figure-controls" data-row="m' + i + '"></div>').join('') + '</div>' +
      '<table><thead><tr><th>For this mass list</th><th></th></tr></thead><tbody></tbody></table>';
    let masses = [1, 2, 3, 4, 6, 7], n = 4, stage = '0';
    const q = part => box.querySelector(part);
    const named = () => Object.keys(PRESETS).find(key => n === 4 && PRESETS[key].join() === masses.slice(0, 4).join()) || '';
    const update = [
      choice(q('[data-row=stage]'), [['0', 'Before'], ['1', 'One transform'], ['2', 'Two transforms']], () => stage, v => { stage = v; }),
      choice(q('[data-row=preset]'), Object.entries(PRESETS).map(([key, list]) => [key, list.join(', ')]), named,
        key => { n = 4; masses = [...PRESETS[key], ...masses.slice(4)]; }),
      choice(q('[data-row=count]'), ['2', '3', '4', '5', '6'].map(v => [v, v + ' edges']), () => String(n), v => { n = Number(v); }),
    ];
    const sliders = masses.map((_, i) => slider(q('[data-row=m' + (i + 1) + ']'), 'm' + (i + 1), 'm' + SUBS[i + 1], 1, 9, () => masses[i], v => { masses[i] = v; }));

    function draw() {
      update.forEach(f => f());
      sliders.forEach((f, i) => { f(String(masses[i])); q('[data-row=m' + (i + 1) + ']').hidden = i >= n; });
      const list = masses.slice(0, n), times = new Map();
      for (const m of list) times.set(m, (times.get(m) || 0) + 1);
      const multiplicities = [...times.values()].sort((x, y) => y - x), sizes = levelSizes(multiplicities);
      const D = sizes.reduce((x, y) => x + y), b = sizes[Math.floor(n / 2)], c = sizes[Math.floor((n - 1) / 2)], d = D - b - c;
      // A chain runs from level k to level n - k. As many begin at level k as the level size grows there.
      const chains = [];
      for (let k = 0; 2 * k <= n; k++) for (let i = 0; i < sizes[k] - (k ? sizes[k - 1] : 0); i++) chains.push(k);
      const gap = Math.min(26, 210 / chains.length), top = 12 + gap / 2, radius = Math.min(5.5, gap * .38), base = top + gap * (chains.length - 1);
      const x = k => 180 + (k - n / 2) * 46, cut = Number(stage), svg = q('svg');
      svg.setAttribute('viewBox', '0 0 360 ' + (base + 58));
      svg.replaceChildren();
      chains.forEach((k, i) => {
        const y = top + gap * i, last = n - k - cut;
        if (last > k) svg.append(drawn('line', { x1: x(k), y1: y, x2: x(last), y2: y, class: 'chain' }));
        // The image of the nilpotent map loses the highest remaining level of each chain.
        for (let level = k; level <= n - k; level++) {
          if (level <= last) svg.append(drawn('circle', { cx: x(level), cy: y, r: radius, class: 'kept' }));
          else if (level === n - k) svg.append(drawn('path', { class: 'first',
            d: 'M' + (x(level) - radius * .8) + ' ' + (y - radius * .8) + 'l' + radius * 1.6 + ' ' + radius * 1.6 + 'm0 ' + -radius * 1.6 + 'l' + -radius * 1.6 + ' ' + radius * 1.6 }));
          else svg.append(drawn('circle', { cx: x(level), cy: y, r: radius * .85, class: 'second' }));
        }
      });
      for (let k = 0; k <= n; k++) svg.append(drawn('text', { x: x(k), y: base + 24, class: 'quiet' }, String(k)));
      svg.append(drawn('text', { x: 180, y: base + 46, class: 'quiet' }, 'level'));
      const left = [D, D - b, d][cut];
      svg.setAttribute('aria-label', chains.length + ' chains of dots over the levels 0 to ' + n + '. ' + left + ' of ' + D + ' dots remain.');
      const out = q('.figure-result');
      out.classList.toggle('figure-cool', cut === 2);
      out.classList.toggle('figure-warm', cut === 1);
      out.textContent = [
        'The product system has rank D = ' + D + ', in ' + b + (b === 1 ? ' chain.' : ' chains.'),
        'The first transform takes one dot from every chain, b = ' + b + ' in all. The rank is ' + (D - b) + '.',
        'The second takes one dot from every chain that had at least two, c = ' + c + ' in all. The closed order is d = ' + d + '.',
      ][cut];
      const sums = [];
      for (let signs = 0; signs < 2 ** (n - 1); signs++)
        sums.push(list.reduce((sum, m, i) => sum + (i && signs >> (i - 1) & 1 ? -m : m), 0) ** 2);
      const different = new Set(sums).size;
      rows(q('tbody'), [
        ['Multiplicities', multiplicities.join(', ')],
        ['Level sizes', sizes.join(', ')],
        ['Closed order d', D + ' − ' + b + ' − ' + c + ' = ' + d],
        ['Least linear order of I, homogeneous and with a polynomial source', (d + 1) + ' and ' + d],
        ['Different squares of signed sums, with a common change of sign left out', different + ' from ' + sums.length + ' sign choices' + (sums.includes(0) ? ', one of them 0' : '')],
      ]);
    }
    return { draw, save: () => ({ masses: [...masses], n, stage }), restore: v => { masses = [...v.masses]; n = v.n; stage = v.stage; draw(); } };
  }

  const LOW = -4, HIGH = 10;
  function edges(box) {
    box.innerHTML =
      '<svg viewBox="0 0 360 224" role="img"></svg>' +
      '<div class="masses"><div class="figure-controls" data-row="m1"></div><div class="figure-controls" data-row="m2"></div></div>' +
      '<div class="figure-controls" data-row="far"></div>' +
      '<p class="operator"></p>' +
      '<table><thead><tr><th></th><th>Uncut integral I</th><th>Closed period G</th></tr></thead><tbody></tbody></table>' +
      '<p class="figure-result" role="status"></p>';
    let m = [1, 2], far = 4;
    const q = part => box.querySelector(part), fixed = v => (v.toFixed(4) === '-0.0000' ? '0.0000' : v.toFixed(4)).replace('-', '−');
    const update = [0, 1].map(i => slider(q('[data-row=m' + (i + 1) + ']'), 'm' + (i + 1), 'm' + SUBS[i + 1], 1, 6, () => m[i], v => { m[i] = v; }));
    const place = slider(q('[data-row=far]'), 'far', 'Squared momentum s', LOW, HIGH, () => far, v => { far = v; });

    function draw() {
      const a = (m[0] + m[1]) ** 2, below = (m[0] - m[1]) ** 2, middle = m[0] ** 2 + m[1] ** 2, half = 2 * m[0] * m[1];
      // For s below both branch points: C = middle - s, the square root of (s - a)(s - below), and the angle arcosh(C / half).
      // The integral is I = 2 angle / root and the branch of G that is 1/s at infinity is -1/root.
      const at = distance => {
        const s = below - distance, C = middle - s, root = Math.sqrt((s - a) * (s - below));
        // The angle through its half, sinh^2(angle/2) = distance / (2 half), keeps its digits near the branch point.
        const angle = 2 * Math.asinh(Math.sqrt(distance / (2 * half)));
        return { s, C, root, angle };
      };
      const { s, C, root, angle } = at(2 ** far), I = 2 * angle / root, G = -1 / root;
      update.forEach((f, i) => f(String(m[i])));
      const shown = signed(s);
      place(shown);

      const X = k => 40 + (k - LOW) * 300 / (HIGH - LOW), Y = v => 186 - v * 11.5, svg = q('svg');
      let path = '';
      for (let i = 0; i <= 112; i++) {
        const k = LOW + i / 8;
        path += (i ? 'L' : 'M') + X(k).toFixed(2) + ' ' + Y(2 * at(2 ** k).angle).toFixed(2);
      }
      svg.replaceChildren(
        drawn('path', { d: 'M40 14V186H344', class: 'axis' }),
        drawn('line', { x1: X(far), y1: 186, x2: X(far), y2: Y(Math.max(1, 2 * angle)), class: 'here' }),
        drawn('path', { d: path, class: 'uncut' }),
        drawn('path', { d: 'M40 ' + Y(1) + 'H340', class: 'closed' }),
        drawn('circle', { cx: X(far), cy: Y(2 * angle), r: 4.5, class: 'spot' }),
        drawn('circle', { cx: X(far), cy: Y(1), r: 4.5, class: 'spot other' }),
        ...[0, 5, 10].map(v => drawn('text', { x: 32, y: Y(v), class: 'right quiet' }, String(v))),
        drawn('text', { x: 52, y: 20, class: 'left' }, 'size, divided by the size of G'),
        drawn('text', { x: 296, y: Y(2 * at(2 ** 8).angle) - 18, class: 'curve' }, 'I'),
        drawn('text', { x: 326, y: Y(1) - 14, class: 'curve' }, 'G'),
        drawn('text', { x: 192, y: 208, class: 'quiet' }, 's moves to −∞ in doubling steps →'));
      svg.setAttribute('aria-label', 'The quotient of I by the size of G rises like a logarithm as s goes to minus infinity. The line for G stays at 1, since G is divided by its own size. At s = ' +
        shown + ' the quotient is ' + fixed(2 * angle) + '.');

      const factor = v => v ? '(s − ' + v + ')' : 's';
      q('.operator').textContent = 'The operator is P = ' + factor(a) + factor(below) + ' ∂ₛ + s − ' + middle + '. The coefficient of ∂ₛ vanishes at s = ' + a + ' and s = ' + below + '.';
      rows(q('tbody'), [
        ['Value at s', fixed(I), fixed(G)],
        [factor(a) + factor(below) + ' × derivative', fixed(C * I - 2), fixed(C * G)],
        ['(s − ' + middle + ') × value', fixed(-C * I), fixed(-C * G)],
        ['Sum, exactly', '−2', '0'],
      ]);
      const out = q('.figure-result');
      out.classList.add('figure-cool');
      out.textContent = 'At s = ' + shown + ' the integral I has ' + fixed(2 * angle) + ' times the size of G. Still PI = −2 and PG = 0.';
    }
    return { draw, save: () => ({ m: [...m], far }), restore: v => { m = [...v.m]; far = v.far; draw(); } };
  }

  const scenes = { levels, edges };
  const captions = {
    levels: 'Each dot is one dimension of the product system, and each row is a chain of the matrix N, which moves every dot one level down. Each transform passes to the image of N, so a chain loses the dot at its highest level. A cross marks a dimension lost in the first transform, a ring one lost in the second. The masses are positive. They enter the count only through their multiplicities. Equal signed sums do not change it. The figure counts dimensions. That no smaller equation exists is proved in Sections 2 to 4, and that the order also holds for the projective form in Sections 5 and 6.',
    edges: 'Two edges, for s below both zeros of the coefficient of ∂ₛ in P. The values are rounded to four decimals, and the two sums are exact. Here d = 1. The equation PI = −2 has order one, and one more derivative removes its right side, so I satisfies a homogeneous equation of order two. The rising curve is the extra logarithm. The figure does not show algebraic independence, and it says nothing about three or more edges.',
  };
  return {
    show(scene) {
      current = null;
      if (!scenes[scene]) return;
      const box = element('div', '', 'figure-body sun');
      $('model').replaceChildren(box);
      $('caption').textContent = captions[scene];
      current = scenes[scene](box);
      current.scene = scene;
      current.draw();
    },
    save: () => current ? { scene: current.scene, state: current.save() } : null,
    restore(scene, saved) { if (current && saved?.scene === scene) current.restore(saved.state); },
  };
}
