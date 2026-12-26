// Desenhos do site da viagem. Tudo feito em formas simples, sem foto e sem dado pessoal.
(() => {
  'use strict';
  const { s } = window.CentralCenas;
  const r = (x, y, w, h, f, o) => s('rect', { x, y, width: w, height: h, fill: f, ...o }), c = (x, y, q, f, o) => s('circle', { cx: x, cy: y, r: q, fill: f, ...o }), d = (p, f, o) => s('path', { d: p, fill: f, ...o }), l = (p, k, w, o) => s('path', { d: p, fill: 'none', stroke: k, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
  const N = '#0e1828', O = '#f28c28', B = '#fff', C = '#ffd08a', P = '#d9c7a6', Q = '#b89f78';
  const onibus = cl => s('g', { class: cl || '' }, r(0, 0, 58, 32, '#c22f35', { rx: 4 }), r(5, 5, 48, 8, C, { rx: 1 }), r(5, 18, 36, 7, C, { rx: 1 }), r(45, 17, 8, 13, N, { rx: 1 }), c(13, 32, 5, N), c(43, 32, 5, N));
  // A ponte: as duas metades baixam conforme o preparo avança. Com tudo pronto, o ônibus atravessa.
  function ponte(pct) {
    const a = Math.round((1 - pct) * 52), torre = x => s('g', null, r(x, 86, 54, 168, P), r(x + 6, 94, 42, 6, Q), r(x, 146, 54, 7, Q), r(x, 200, 54, 7, Q), d('M' + x + ' 86L' + (x + 27) + ' 34L' + (x + 54) + ' 86z', '#54708f'), [0, 46].map(k => s('g', null, r(x + k, 66, 8, 24, P), d('M' + (x + k - 2) + ' 67l6-17l6 17z', '#54708f'))), [110, 164].map(y => [14, 32].map(k => d('M' + (x + k) + ' ' + (y + 24) + 'v-15a4 5 0 0 1 8 0v15z', C))), d('M' + (x + 14) + ' 254v-28a13 15 0 0 1 26 0v28z', N, { opacity: .55 }));
    return s('svg', { viewBox: '0 0 1200 360', class: 'ponte', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' },
      c(900, 150, 58, O, { class: 'sol' }), d('M0 236H120V206h34v30h40v-54h26v54h70v-22h50v22h96v-40l14-18l14 18v40h110v-16h56v16h90v-74l20-26l20 26v74h70v-30h44v30h86v-60h30v60h70v-26h60v26h104v40H0z', '#33476f'),
      s('g', null, r(196, 170, 26, 66, '#4c5f86'), r(190, 124, 38, 48, '#4c5f86'), c(209, 148, 13, C), l('M209 148v-8M209 148h6', N, 2), d('M188 125l21-52l21 52z', '#4c5f86')),
      r(0, 262, 1200, 98, '#16325a'), [[60, 292, 90], [330, 318, 130], [690, 300, 110], [930, 330, 150], [540, 340, 80]].map(([x, y, w], i) => r(x, y, w, 4, i % 2 ? '#f6b066' : '#3d6192', { rx: 2, opacity: .7 })),
      l('M0 240L420 120', '#8fb4dc', 5), l('M780 120L1200 240', '#8fb4dc', 5), [60, 130, 200, 270, 340].map(x => [l('M' + x + ' ' + (240 - x * .2857) + 'V252', '#8fb4dc', 2), l('M' + (1200 - x) + ' ' + (240 - x * .2857) + 'V252', '#8fb4dc', 2)]),
      r(0, 250, 430, 13, '#dfe7f5'), r(770, 250, 430, 13, '#dfe7f5'), r(420, 118, 360, 9, '#54708f'), r(420, 132, 360, 5, '#54708f'),
      s('g', { class: 'aba e', style: '--a:' + -a + 'deg' }, r(474, 250, 126, 13, '#dfe7f5')), s('g', { class: 'aba d', style: '--a:' + a + 'deg' }, r(600, 250, 126, 13, '#dfe7f5')),
      pct >= 1 ? s('g', { class: 'passa' }, s('g', { transform: 'translate(0 214)' }, onibus())) : s('g', { transform: 'translate(300 214)' }, onibus()),
      torre(420), torre(726), r(408, 252, 78, 40, Q), r(714, 252, 78, 40, Q), s('g', { class: 'barco' }, d('M560 300h84l-12 20h-60z', B), r(584, 284, 36, 16, O)));
  }
  const CENA = {
    edim: ['#0b706b', () => [d('M0 150L60 88L96 104L128 70H186L200 90V150z', '#084f4b'), r(122, 44, 62, 34, P), r(116, 34, 16, 44, P), r(174, 30, 16, 48, P), [116, 122, 128, 174, 180, 186].map(x => r(x, 28, 4, 8, P)), l('M182 30V8', B, 3), d('M182 8h18v11h-18z', '#2458b8'), l('M182 8l18 11M200 8l-18 11', B, 2), r(146, 58, 13, 20, N, { rx: 6 }), c(44, 38, 15, O)]],
    tech: ['#2458b8', () => [r(30, 26, 140, 74, N, { rx: 4 }), r(48, 72, 14, 18, O), r(70, 58, 14, 32, C), r(92, 44, 14, 46, B), l('M122 46h32M122 58h24M122 70h30', '#8fb4dc', 5), [30, 64, 98, 132, 166].map((x, i) => s('g', null, c(x + 2, 122, 10, i % 2 ? P : '#8a5a3c'), r(x - 11, 132, 26, 18, i % 2 ? '#8f2440' : '#26734a', { rx: 8 })))]],
    livro: ['#8f2440', () => [r(20, 118, 160, 7, C), [[26, 58, 16, 60, O], [44, 48, 13, 70, B], [59, 62, 18, 56, '#2458b8'], [79, 44, 14, 74, '#26734a'], [95, 56, 12, 62, C], [146, 52, 15, 66, '#7d6100']].map(([x, y, w, h, f]) => [r(x, y, w, h, f), r(x, y + 9, w, 4, N, { opacity: .35 })]), r(112, 54, 14, 66, P, { transform: 'rotate(12 118 118)' }), r(20, 26, 160, 6, C)]],
    dino: ['#26734a', () => [l('M34 124C52 78 96 74 118 92C138 104 146 74 142 48', B, 13), d('M134 30h36a7 7 0 0 1 7 8l-2 9h-22l-4 9h-12a8 8 0 0 1-8-8V36z', B), c(147, 39, 3, N), [62, 78, 94, 108].map((x, i) => l('M' + x + ' ' + [92, 84, 82, 86][i] + 'q-6 20 2 36', B, 5)), l('M66 118v22M112 110v30', B, 8), c(30, 28, 11, C), r(0, 140, 200, 10, '#174c30')]],
    trem: ['#6a3fa0', () => [r(46, 48, 84, 46, '#c22f35', { rx: 6 }), r(120, 32, 40, 62, N, { rx: 4 }), r(128, 42, 24, 20, C), r(58, 30, 13, 20, N), c(65, 20, 9, '#dfe7f5'), c(80, 11, 11, '#dfe7f5'), [62, 92, 142].map(x => c(x, 102, 13, C, { stroke: N, 'stroke-width': 5 })), r(16, 118, 168, 6, P), [26, 56, 86, 116, 146, 172].map(x => r(x, 124, 9, 12, '#4c2c78')), d('M36 94l14-26v26z', O)]],
    fala: ['#b04e00', () => [d('M28 26h90a10 10 0 0 1 10 10v34a10 10 0 0 1-10 10H66L46 98V80H28a10 10 0 0 1-10-10V36a10 10 0 0 1 10-10z', B), l('M64 46a9 9 0 1 1 12 9q-4 2-4 7', '#b04e00', 6), c(72, 70, 3.500, '#b04e00'), d('M112 62h60a9 9 0 0 1 9 9v28a9 9 0 0 1-9 9h-8v16l-18-16h-34a9 9 0 0 1-9-9V71a9 9 0 0 1 9-9z', N), l('M120 78h42M120 92h26', C, 5)]],
    novo: ['#35548a', () => [d('M100 22l13 36l38 2l-30 24l10 37l-31-21l-31 21l10-37l-30-24l38-2z', C), c(36, 36, 4, B), c(168, 116, 5, B), c(160, 28, 3, C)]]
  };
  const cena = k => { const x = CENA[k] || CENA.novo; return s('svg', { viewBox: '0 0 200 150', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, r(0, 0, 200, 150, x[0]), x[1]()); };
  const IC = { inicio: 'M3 17h18M5 17V9m14 8V9M5 11q7-7 14 0M9 17v-6m6 6v-6', sonhos: 'M12 4l2.300 5.200L20 10l-4.200 3.800L17 20l-5-3l-5 3l1.200-6.200L4 10l5.700-.8z', preparar: 'M9 6h11M9 12h11M9 18h11M4 6l1 1l2-2M4 12l1 1l2-2M4 18l1 1l2-2', lugares: 'M12 21c5-6 7-8.500 7-12a7 7 0 1 0-14 0c0 3.500 2 6 7 12zM12 11.500a2.500 2.500 0 1 0 0-5a2.500 2.500 0 0 0 0 5', dinheiro: 'M17 7a4.500 4.500 0 0 0-8.500 2v3c0 3-1 5-2.500 7h12M6 13h8', seguranca: 'M12 3l7 3v5c0 5-3 8-7 10c-4-2-7-5-7-10V6zM12 8v6M9 11h6' };
  const icone = k => s('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, s('path', { d: IC[k], fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  // Mapa em escala: rio desenhado por pontos de latitude e longitude
  const RIO = [[-.24, 51.4835], [-.2310, 51.4790], [-.2217, 51.4722], [-.2060, 51.4655], [-.1900, 51.4665], [-.1780, 51.4775], [-.1630, 51.4838], [-.1500, 51.4852], [-.1350, 51.4845], [-.1262, 51.4885], [-.1235, 51.4960], [-.1217, 51.5030], [-.1165, 51.5080], [-.1050, 51.5097], [-.0950, 51.5090], [-.0850, 51.5066], [-.0750, 51.5046], [-.0620, 51.5020], [-.0500, 51.5058], [-.0300, 51.5075]];
  const W = 720, ox = -.236, oy = 51.538, k = W / (.196 * .6225), X = lo => (lo - ox) * .6225 * k, Y = la => (oy - la) * k, H = Math.round(Y(51.4645));
  const curva = q => q.reduce((a, [x, y], i) => { if (!i) return 'M' + X(x) + ' ' + Y(y); const [px, py] = q[i - 1], mx = (X(px) + X(x)) / 2, my = (Y(py) + Y(y)) / 2; return a + (i === 1 ? 'L' + mx + ' ' + my : 'Q' + X(px) + ' ' + Y(py) + ' ' + mx + ' ' + my); }, '');
  window.LondresArte = { s, ponte, cena, icone, mapa: { X, Y, W, H, rio: curva(RIO) } };
})();
