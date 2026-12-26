// Cenas do site de Dados: sete quadros lado a lado, com o mesmo chão e a mesma esteira, para a câmera andar sem corte.
// Desenho próprio, sem logo de nenhuma empresa. Arquivo público, sem dado pessoal.
(function () {
  'use strict';
  const { s } = window.CentralCenas, N = '#0e1828', A = '#1c2f56', L = '#f28c28', C = '#ffd08a', B = '#dfe7f5', Z = '#8fb4dc', V = '#c22f35';
  const r = (x, y, w, h, f, p) => s('rect', { x, y, width: w, height: h, fill: f, ...p }), c = (x, y, q, f, p) => s('circle', { cx: x, cy: y, r: q, fill: f, ...p }), d = (t, f, p) => s('path', { d: t, fill: f || 'none', ...p });
  // Uma luz por missão: acende da esquerda para a direita
  const luz = (i, n, el) => { el.setAttribute('class', 'lz' + (i < n ? ' on' : '')); el.style.setProperty('--n', i); return el; };
  const roda = (x, y) => [c(x, y, 19, N), c(x, y, 8, Z)], arv = (x, y, k) => [r(x - 5, y - 44, 10, 44, '#3b2d2a'), c(x, y - 78 * k, 40 * k, '#1f5a45')];
  const cenas = [
    // 0. A cidade à noite, com uma janela só acesa
    () => [...[[40, 200], [150, 290], [275, 230], [390, 340], [520, 250], [640, 310], [770, 380], [900, 260], [1030, 330]].flatMap(([x, a], i) => [r(x, 560 - a, 96, a, i % 2 ? A : '#16243f'), ...Array.from({ length: Math.floor(a / 62) }, (_, j) => [r(x + 18, 582 - a + j * 58, 20, 26, '#0b1424'), r(x + 58, 582 - a + j * 58, 20, 26, '#0b1424')])]), r(790, 298, 26, 32, C, { class: 'pisca' })],
    // 1. O hospital: três janelas, três missões
    (n) => [r(330, 230, 540, 330, B), r(330, 206, 540, 30, '#2458b8'), r(520, 120, 160, 96, '#fff'), r(586, 134, 28, 68, V), r(566, 154, 68, 28, V), ...[0, 1, 2].map(i => [r(372 + i * 166, 268, 124, 96, '#5b6f92'), luz(i, n, r(372 + i * 166, 268, 124, 96, C)), r(432 + i * 166, 268, 4, 96, B)]), r(540, 412, 120, 148, '#2458b8'), r(597, 412, 6, 148, B), r(372, 412, 124, 80, '#5b6f92'), r(704, 412, 124, 80, '#5b6f92'), r(910, 440, 190, 90, '#fff'), r(910, 480, 190, 14, L), d('M1100 460h44l26 38v32h-70z', '#fff'), d('M1108 468h32l17 26h-49z', Z), r(950, 420, 26, 20, V, { class: 'pisca' }), ...roda(955, 540), ...roda(1120, 540), ...arv(210, 560, 1.200), ...arv(120, 560, .9)],
    // 2. A visita: o escritório de vendas, sete janelas
    (n) => [r(250, 150, 420, 410, '#24406f'), r(250, 150, 420, 22, L), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const x = 284 + (i % 3) * 124, y = 200 + Math.floor(i / 3) * 92; return [r(x, y, 104, 62, '#122036'), luz(i, n, r(x, y, 104, 62, C))]; }), r(420, 470, 236, 90, '#122036'), r(536, 470, 5, 90, L), d('M770 500q14-62 74-64h92q42 6 64 60l62 14q14 6 12 34H756q-4-34 14-44z', L), d('M800 494q14-42 48-44h34v48h-84zM896 450h36q30 8 42 48h-78z', B), ...roda(820, 544), ...roda(1010, 544), c(714, 446, 17, '#8a5a3b'), d('M694 556v-58q0-30 20-30t20 30v58z', N), r(728, 492, 30, 22, Z, { transform: 'rotate(-14 743 503)' }), ...arv(1130, 560, 1)],
    // 3. O armazém: tudo entra e ganha lugar. Cinco vãos
    (n) => [d('M150 270L600 120l450 150v290H150z', '#b04e00'), d('M150 270L600 120l450 150v26L600 146 150 296z', '#7c3600'), ...[0, 1, 2, 3, 4].map(i => { const x = 196 + i * 166; return [r(x, 318, 142, 242, '#3a1c08'), luz(i, n, r(x, 318, 142, 242, C, { opacity: .94 })), ...[0, 1, 2].map(j => [r(x, 390 + j * 74, 142, 8, '#7c3600'), r(x + 14, 356 + j * 74, 34, 34, j % 2 ? '#2458b8' : L), r(x + 56, 364 + j * 74, 26, 26, '#0b706b'), r(x + 92, 350 + j * 74, 36, 40, j % 2 ? L : '#2458b8')])]; }), r(560, 200, 80, 44, '#3a1c08'), c(600, 222, 14, C)],
    // 4. A máquina de perguntar: vinte lâmpadas, uma por exercício
    (n) => [d('M330 130h540l-150 150v90H480v-90z', '#6a3fa0'), d('M330 130h540l-26 26H356z', '#8f66c4'), r(420, 370, 360, 190, '#43257a'), r(450, 398, 300, 60, N), ...Array.from({ length: 20 }, (_, i) => { const x = 466 + (i % 10) * 30, y = 414 + Math.floor(i / 10) * 28; return [c(x, y, 9, '#26345a'), luz(i, n, c(x, y, 9, C))]; }), s('g', { class: 'gira' }, c(886, 440, 62, L), ...[0, 45, 90, 135].map(a => r(876, 366, 20, 148, L, { transform: 'rotate(' + a + ' 886 440)' })), c(886, 440, 26, '#43257a')), s('g', { class: 'gira ao' }, c(314, 470, 44, Z), ...[0, 60, 120].map(a => r(306, 416, 16, 108, Z, { transform: 'rotate(' + a + ' 314 470)' })), c(314, 470, 18, '#43257a')), r(480, 480, 240, 80, N), r(500, 500, 200, 60, '#0b1424')],
    // 5. O painel: quatro barras, quatro missões
    (n) => [r(300, 540, 600, 20, A), r(560, 460, 80, 90, A), r(210, 110, 780, 360, N, { rx: 14 }), r(232, 132, 736, 316, '#f4f6fa'), r(262, 158, 260, 20, A), r(262, 190, 150, 12, Z), ...[90, 140, 116, 206].map((a, i) => { const x = 276 + i * 112; return [r(x, 424 - a, 72, a, '#d5dbe6'), luz(i, n, r(x, 424 - a, 72, a, i === 3 ? L : '#2458b8'))]; }), c(852, 292, 74, '#d5dbe6'), d('M852 292V218A74 74 0 1 1 790 332z', '#0b706b'), r(760, 390, 184, 14, Z), r(760, 414, 120, 14, Z)],
    // 6. A decisão: o caminhão sai e o dia nasceu. Seis bandeirolas, uma por passo do caso
    (n) => [d('M0 560Q260 380 560 470T1200 400V560Z', '#2f7a55'), r(700, 330, 230, 200, '#fff'), r(700, 312, 230, 24, '#0b706b'), r(790, 346, 50, 14, V), r(808, 328, 14, 50, V), r(785, 440, 60, 90, '#0b706b'), d('M120 190Q600 270 1080 170', 'none', { stroke: N, 'stroke-width': 4 }), ...[0, 1, 2, 3, 4, 5].map(i => { const x = 180 + i * 152, y = 205 + 46 * Math.sin((i + .6) / 6 * Math.PI) - i * 6; return [d('M' + x + ' ' + y + 'h84l-42 74z', '#ffffff66'), luz(i, n, d('M' + x + ' ' + y + 'h84l-42 74z', [L, V, '#2458b8'][i % 3]))]; }), r(180, 420, 250, 116, '#fff'), r(180, 462, 250, 22, L), d('M430 446h70l40 48v42H430z', '#2458b8'), d('M446 460h46l24 32h-70z', B), ...roda(236, 542), ...roda(350, 542), ...roda(490, 542)]
  ];
  // O dado: a mesma coisa em sete formas
  const dado = () => s('svg', { viewBox: '-90 -90 180 180', class: 'dado', 'aria-hidden': 'true' },
    ...[[r(-14, -14, 28, 28, L, { rx: 4 })],
      [r(-34, -34, 68, 68, L, { rx: 8 }), r(-6, -22, 12, 44, '#fff'), r(-22, -6, 44, 12, '#fff')],
      [r(-56, -38, 112, 76, '#fff', { rx: 8 }), c(-32, -8, 13, L), r(-10, -20, 52, 9, N), r(-10, -3, 38, 9, Z), r(-44, 16, 86, 9, Z)],
      [r(-60, -46, 120, 92, '#fff', { rx: 6 }), r(-60, -46, 120, 24, L), ...[-22, 1, 24].map(y => r(-60, y, 120, 2, Z)), r(-22, -46, 2, 92, Z), r(18, -46, 2, 92, Z)],
      [r(-60, -46, 120, 92, '#ffffff55', { rx: 6 }), r(-68, -14, 136, 32, '#fff', { rx: 6 }), r(-58, -4, 40, 12, N), r(-8, -4, 28, 12, Z), r(30, -4, 28, 12, L)],
      [r(-58, -50, 116, 100, '#fff', { rx: 8 }), r(-42, 8, 20, 28, Z), r(-12, -10, 20, 46, Z), r(18, -34, 20, 70, L)],
      [c(0, 0, 56, L), d('M-26 2l18 20 36-42', 'none', { stroke: '#fff', 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]
    ].map((g, i) => s('g', { 'data-f': i }, g)));
  const cena = (i, n) => s('svg', { viewBox: '0 0 1200 700', preserveAspectRatio: 'xMidYMax slice', class: 'cn', 'aria-hidden': 'true' }, r(0, 556, 1200, 144, '#0e1828'), s('g', { class: 'dir' }, ...cenas[i](n).flat(3)), r(0, 556, 1200, 10, L), r(0, 566, 1200, 22, '#26345a'), ...Array.from({ length: 20 }, (_, j) => c(30 + j * 60, 577, 6, '#8fa3c7')));
  const morros = () => s('svg', { viewBox: '0 0 4200 700', preserveAspectRatio: 'none', class: 'mor', 'aria-hidden': 'true' }, d('M0 560V430Q300 300 620 420T1240 380T1900 420T2500 340T3200 420T4200 330V560Z', '#0b142455'), d('M0 560V500Q400 400 800 480T1600 460T2500 500T3300 430T4200 480V560Z', '#0b142466'));
  window.DadosArte = { cena, dado, morros };
})();
