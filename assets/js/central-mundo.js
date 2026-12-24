// O mundo da Minha Central: seis lugares ligados por uma estrada, um por área da vida.
// Usado na aba Hoje e no painel de TV. Aqui só há desenho e texto genérico: o que ele marca fica no banco.
(() => {
  'use strict';
  const { s } = window.CentralCenas, mq = q => matchMedia(q).matches, calmo = () => mq('(prefers-reduced-motion:reduce)');
  const h = (t, p, ...c) => { const [a, ...k] = t.split('.'), n = document.createElement(a); if (k.length) n.className = k.join(' '); for (const [x, v] of Object.entries(p || {})) { if (v == null || v === false) continue; if (x === 'click' || x === 'submit') n.addEventListener(x, v); else n.setAttribute(x, v === true ? '' : v); } n.append(...c.flat(9).filter(x => x != null && x !== false)); return n; };
  // "de" é a letra antiga do quadro de fábrica: o que já estava marcado continua valendo
  const AREAS = [
    { k: 'corpo', de: 'S', n: 'Corpo', p: 'Mexi o corpo ou descansei de verdade?' },
    { k: 'comida', n: 'Alimentação', p: 'Comi bem na maior parte do dia?' },
    { k: 'saber', de: 'Q', n: 'Conhecimento', p: 'Aprendi algo por 15 minutos?' },
    { k: 'mente', n: 'Inteligência', p: 'Treinei o raciocínio ou decidi com calma?' },
    { k: 'grana', de: 'C', n: 'Dinheiro', p: 'Gastei dentro do combinado?' },
    { k: 'gente', de: 'P', n: 'Relações', p: 'Dei atenção a quem importa?' }
  ];
  const valor = (g, a) => (g ? (g[a.k] ?? (a.de ? g[a.de] : undefined)) : undefined);
  // O que ele já fez na Central acende o lugar sozinho. O toque dele vale mais.
  const LOGICA = ['raciocinio', 'cubo'];
  function sozinho(k, d, M, A) {
    const f = x => !!(M[d + '_' + x] && M[d + '_' + x].ok), app = q => Object.entries(A || {}).some(([n, a]) => q(LOGICA.includes(n)) && a.dias && a.dias[d]), reg = q => Object.entries(M).some(([i, v]) => i.startsWith('r_') && v.ok && v.at === d && q(LOGICA.includes(v.k)));
    if (k === 'corpo') return f('corpo');
    if (k === 'mente') return app(x => x) || reg(x => x);
    if (k === 'saber') return f('t') || f('ler') || !!(M['q_' + d] && M['q_' + d].ok) || app(x => !x) || reg(x => !x);
    return false;
  }
  const estado = (k, d, M, A) => { const v = valor(M['gd_' + d], AREAS.find(a => a.k === k)); return v === 1 ? 'v' : v === 0 ? 'r' : sozinho(k, d, M, A) ? 'v' : ''; };
  // Guarda a marca de um dia e tira a letra antiga da mesma área
  const novo = (g, k, v, d) => { const n = { ...g, at: d }, a = AREAS.find(x => x.k === k); if (a.de) delete n[a.de]; if (v === null) delete n[k]; else n[k] = v; n.ok = AREAS.some(x => valor(n, x) === 1); return n; };
  const quantas = g => AREAS.filter(a => valor(g, a) === 1).length;

  // ---------- Céu: muda com a hora de verdade ----------
  const CEUS = {
    manha: ['#1a3158', '#6d6f9c', '#f8b878', '#6a7ba8', '#48618f', '#2c456f', '#1b2f50'],
    dia: ['#1b538f', '#4c8ccb', '#cfe5f6', '#6f9ac8', '#46719f', '#2b5180', '#1b375c'],
    tarde: ['#182742', '#6b4c70', '#f6963a', '#5c5480', '#3f4570', '#283a60', '#172844'],
    noite: ['#0a1322', '#16264a', '#35548a', '#2d4675', '#21365c', '#182946', '#0f1c32']
  };
  const periodo = (H = new Date().getHours()) => (H < 5 || H >= 19 ? 'noite' : H < 8 ? 'manha' : H < 17 ? 'dia' : 'tarde');
  const ceu = p => { const c = CEUS[p || periodo()]; return '--c1:' + c[0] + ';--c2:' + c[1] + ';--c3:' + c[2] + ';--c4:' + c[6]; };

  // ---------- Desenhos. Origem no chão, no meio de cada lugar ----------
  const R = (x, y, w, a, f, o) => s('rect', { x, y, width: w, height: a, ...(f && { fill: f }), ...o }), P = (d, f, o) => s('path', { d, ...(f && { fill: f }), ...o }), O = (cx, cy, r, f, o) => s('circle', { cx, cy, r, ...(f && { fill: f }), ...o }), G = (o, ...c) => s('g', o, ...c);
  const jz = (x, y, w, a, o) => R(x, y, w, a, null, { class: 'jz', ...o }), LA = '#f28c28', LC = '#f6b066', LE = '#b8611a', W = '#f3f6fb', W2 = '#cbd7e8', N = '#0e1828', N2 = '#22355a';
  const LUGAR = {
    corpo: () => [R(-104, -12, 208, 14, N2), R(-80, -100, 160, 90, W), R(-80, -100, 160, 10, W2), [-66, -21, 24].map(x => [jz(x, -82, 42, 72), P('M' + (x + 14) + ' -82 V-10 M' + (x + 28) + ' -82 V-10 M' + x + ' -58 H' + (x + 42) + ' M' + x + ' -34 H' + (x + 42), 'none', { stroke: N2, 'stroke-width': 2 })]), P('M-122 -102 Q-78 -108 -58 -148 H58 Q78 -108 122 -102 Q104 -92 80 -94 H-80 Q-104 -92 -122 -102Z', LA), P('M-122 -102 Q-104 -92 -80 -94 H80 Q104 -92 122 -102 Q80 -88 0 -88 Q-80 -88 -122 -102Z', LE), P('M-70 -148 Q0 -162 70 -148 L64 -160 Q0 -172 -64 -160Z', N),
      R(100, -84, 6, 74, N), R(84, -86, 40, 6, N), G({ class: 'saco' }, P('M92 -80 V-68', 'none', { stroke: W, 'stroke-width': 2 }), R(83, -68, 18, 42, LA, { rx: 7 }), R(83, -54, 18, 5, LE))],
    comida: () => [R(-88, -104, 7, 104, N), R(81, -104, 7, 104, N), R(-80, -90, 160, 46, N2), jz(-72, -84, 144, 36), [-58, -20, 20, 56].map((x, i) => [P('M' + x + ' -84 V-74', 'none', { stroke: N, 'stroke-width': 2 }), G({ class: 'pend', style: '--i:' + i }, R(x - 7, -74, 14, 20, ['#6fb37a', LA, '#d9553c', LC][i], { rx: 6 }))]), R(-94, -44, 188, 10, W), R(-90, -34, 180, 34, '#8a5a33'), [-84, -26, 32].map((x, i) => [R(x, -30, 52, 24, '#c98d55'), P('M' + x + ' -18 H' + (x + 52), 'none', { stroke: '#8a5a33', 'stroke-width': 3 }), [8, 21, 34, 46].map(c => O(x + c - 1, -33, 8, ['#d9553c', '#6fb37a', LA][i]))]),
      G({ class: 'toldo' }, [...Array(8)].map((_, i) => P('M' + (-104 + i * 26) + ' -104 L' + (-84 + i * 21) + ' -146 H' + (-63 + i * 21) + ' L' + (-78 + i * 26) + ' -104 A13 11 0 0 1 ' + (-104 + i * 26) + ' -104Z', i % 2 ? W : LA)))],
    saber: () => [[[-86, 172, 34, LA], [-74, 154, 30, W], [-82, 160, 32, '#4f78b3'], [-66, 132, 28, LC]].map(([x, w, a, f], i) => { const y = -[34, 64, 96, 124][i]; return [R(x, y, w, a, f, { rx: 5 }), R(x + 14, y + 5, w - 14, a - 10, W2, { rx: 2 }), P('M' + (x + 14) + ' ' + (y + a / 2) + ' H' + (x + w), 'none', { stroke: '#9fb2cd', 'stroke-width': 1.5 }), [0, 1, 2].map(j => jz(x + 30 + j * ((w - 50) / 3), y + 8, 20, a - 16, { rx: 2 }))]; }), P('M-52 -124 A52 50 0 0 1 52 -124Z', W), P('M-52 -124 A52 50 0 0 1 -14 -172 V-124Z', W2), P('M6 -124 V-173 A52 50 0 0 1 26 -167 V-124Z', N), G({ class: 'tele' }, R(8, -198, 16, 66, LA, { rx: 4 }), R(5, -204, 22, 12, N, { rx: 3 }))],
    mente: () => [P('M-96 0 Q-88 -28 -58 -24 Q-44 -44 0 -36 Q44 -46 60 -24 Q90 -26 98 0Z', N2), P('M-96 0 Q-60 -14 0 -10 Q60 -14 98 0Z', N), P('M-34 -34 L-22 -158 H22 L34 -34Z', W), P('M8 -158 H22 L34 -34 H16Z', W2), P('M-31 -66 L-28 -94 H28 L31 -66Z M-25.500 -122 L-23.300 -146 H23.300 L25.500 -122Z', LA), P('M-10 -34 V-52 A10 10 0 0 1 10 -52 V-34Z', N), R(-32, -168, 64, 10, N, { rx: 2 }), R(-20, -200, 40, 32, N2), jz(-16, -197, 32, 27), P('M-26 -200 L0 -222 L26 -200Z', LA), O(0, -225, 4, N),
      G({ class: 'feixe' }, P('M0 -184 L250 -236 V-132Z M0 -184 L-250 -236 V-132Z', '#ffe2ad', { opacity: .42 }))],
    grana: niv => [[-92, -18].map((x, i) => { const w = 66, a = 128, q = Math.max(4, niv * (a - 26)); return [R(x, -a, w, a, W), P('M' + (x + w - 16) + ' ' + -a + ' H' + (x + w) + ' V0 H' + (x + w - 16) + 'Z', W2), P('M' + (x - 4) + ' ' + -a + ' Q' + (x + w / 2) + ' ' + (-a - 40) + ' ' + (x + w + 4) + ' ' + -a + 'Z', i ? '#4f78b3' : LA), R(x + 16, -a + 14, 18, a - 26, N), R(x + 16, -12 - q, 18, q, null, { class: 'nivel' })]; }), R(60, -64, 44, 64, N2), jz(68, -54, 28, 18), R(74, -26, 18, 26, N), P('M60 -64 L82 -82 L104 -64Z', LE), P('M-59 -166 L82 -84', 'none', { stroke: N, 'stroke-width': 7 }), G({ class: 'moedas' }, [0, 1, 2].map(i => G({ style: '--i:' + i }, O(0, 0, 10, LC, { stroke: LE, 'stroke-width': 2.5 }), R(-1.5, -5, 3, 10, LE))))],
    gente: () => [P('M-112 0 Q-124 -58 -94 -84 Q-62 -58 -76 0Z', '#3f7a5c'), R(-96, -20, 6, 20, '#8a5a33'), R(-58, -88, 128, 88, W), R(46, -88, 24, 88, W2), R(34, -140, 18, 40, N2), G({ class: 'fumo' }, [0, 1, 2].map(i => O(43, -148, 8, W, { style: '--i:' + i }))), P('M-76 -84 L6 -144 L88 -84 L80 -76 L6 -128 L-68 -76Z', LA), P('M-56 -86 L6 -130 L68 -86Z', W2), O(6, -98, 10, null, { class: 'jz' }), jz(-44, -66, 40, 34), P('M-24 -66 V-32 M-44 -49 H-4', 'none', { stroke: N2, 'stroke-width': 3 }), R(14, -58, 28, 58, LE), O(36, -28, 2.5, W),
      P('M-104 -74 Q-80 -52 -58 -70 M70 -70 Q92 -50 112 -74', 'none', { stroke: N, 'stroke-width': 2 }), [[-92, -64], [-78, -61], [84, -61], [99, -64]].map(([x, y]) => O(x, y, 4.5, null, { class: 'jz' })), R(110, -76, 4, 76, N), [[84, LA], [102, '#4f78b3']].map(([x, f]) => [O(x, -36, 7, '#c58a63'), P('M' + (x - 9) + ' 0 V-20 Q' + (x - 9) + ' -29 ' + x + ' -29 Q' + (x + 9) + ' -29 ' + (x + 9) + ' -20 V0Z', f)])]
  };
  const carreta = () => G({ class: 'truck' }, G({ class: 'pula' }, R(-54, -40, 72, 32, W, { rx: 3 }), R(-54, -24, 72, 7, LA), P('M20 -34 H36 Q46 -32 48 -18 V-8 H20Z', LA), P('M26 -29 H35 Q41 -27 42 -18 H26Z', '#cfe5f6'), R(-56, -9, 106, 5, N)), [-40, -24, 34].map(x => [O(x, -5, 7.5, N), O(x, -5, 3, W2)]), O(48, -13, 3, '#ffe2ad'));

  // ---------- Dois arranjos: largo (computador e TV) e alto (celular) ----------
  const LARGO = { w: 1600, a: 600, e: 1, p: [[150, 420], [410, 338], [668, 432], [930, 340], [1188, 430], [1446, 338]] }, ALTO = { w: 640, a: 800, e: .84, p: [[170, 208], [468, 268], [172, 452], [468, 512], [172, 690], [468, 750]] };
  let foco = '', etapa = '', recem = '', de = 0, atual = null, relogio = 0;
  const casa = (a, v, dias) => { const g = Math.floor(dias / 3); return { x: 14 + a * 24.6, y: 78 - v * 25, g }; };
  // O mês de cada área é uma carreta: cada dia bom é uma caixa carregada
  function carga(a, o) {
    const [y, m] = o.hoje.split('-'), ult = new Date(+y, +m, 0).getDate(); let n = 0;
    const cx = [...Array(ult)].map((_, i) => { const d = y + '-' + m + '-' + String(i + 1).padStart(2, '0'), e = d > o.hoje ? '' : o.get(a.k, d), c = casa(Math.floor(i / 3), i % 3, i); if (e === 'v') n++; const h1 = d === o.hoje;
      return G({ class: 'cx ' + (e || 'n') + (h1 ? ' h1' : '') + (h1 && recem === a.k && e === 'v' ? ' cai' : '') }, R(c.x, c.y, 22, 22, null, { rx: 2 }), e === 'v' && R(c.x + 9, c.y, 4, 22, LE), e !== 'v' && s('text', { x: c.x + 11, y: c.y + 15.5 }, String(i + 1))); });
    return h('div.carga', null, s('svg', { viewBox: '0 0 352 130', role: 'img', 'aria-label': n + ' dias bons neste mês' }, R(6, 16, 280, 92, N2, { rx: 5 }), cx, P('M292 44 H318 Q340 48 344 78 V106 H292Z', LA), P('M302 52 H316 Q330 55 333 78 H302Z', '#cfe5f6'), R(4, 106, 342, 7, '#07101d'), [40, 66, 236, 262, 318].map(x => [O(x, 115, 12, '#07101d'), O(x, 115, 5, W2)])), h('p', null, n === 1 ? '1 caixa carregada neste mês' : n + ' caixas carregadas neste mês'));
  }
  function mundo(o) {
    clearTimeout(relogio);
    const L = o.alto ?? mq('(max-width:760px)') ? ALTO : LARGO, [pp, c] = [o.periodo || periodo(), CEUS[o.periodo || periodo()]], est = Object.fromEntries(AREAS.map(a => [a.k, o.get(a.k, o.hoje)])), feitas = AREAS.filter(a => est[a.k] === 'v').length;
    const nivel = (() => { const m = o.hoje.slice(0, 8), dia = +o.hoje.slice(8); let n = 0; for (let i = 1; i <= dia; i++) if (o.get('grana', m + String(i).padStart(2, '0')) === 'v') n++; return n / 31; })();
    // Estrada
    const B = L.p.map(([x, y]) => [x, y + 34 * L.e]), via = L === LARGO ? 'M-60 ' + (B[0][1] - 20) + ' C 0 ' + B[0][1] + ' 40 ' + B[0][1] + ' ' + B[0][0] + ' ' + B[0][1] + B.slice(1).map((b, i) => ' C ' + (B[i][0] + 130) + ' ' + B[i][1] + ' ' + (b[0] - 130) + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]).join('') + ' S 1600 ' + (B[5][1] - 6) + ' 1680 ' + (B[5][1] + 6)
      : 'M' + B[0][0] + ' ' + B[0][1] + B.slice(1).map((b, i) => (i % 2 ? ' C 720 ' + (B[i][1] + 24) + ' -80 ' + (b[1] - 60) + ' ' : ' C ' + (B[i][0] + 120) + ' ' + B[i][1] + ' ' + (b[0] - 130) + ' ' + b[1] + ' ') + b[0] + ' ' + b[1]).join('');
    const pv = P(via, 'none'), tot = pv.getTotalLength(), perto = (() => { const r = []; let j = 0; for (const b of B) { let m = 1e9, k = j; for (let i = j; i <= 240; i++) { const q = pv.getPointAtLength(tot * i / 240), z = Math.hypot(q.x - b[0], q.y - b[1]); if (z < m - .01) { m = z; k = i; } } r.push(k / 240); j = k; } return r; })();
    const alvo = feitas ? perto[feitas - 1] : (L === LARGO ? .012 : 0), tr = carreta(), anda = P(via, 'none', { class: 'andou', pathLength: 1, 'stroke-dasharray': alvo + ' 2' });
    const poeT = t => { const q = pv.getPointAtLength(tot * t), r = pv.getPointAtLength(Math.min(tot, tot * t + 6)), g = Math.atan2(r.y - q.y, r.x - q.x), vira = Math.abs(g) > Math.PI / 2; tr.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + (q.y + 5).toFixed(1) + ') scale(' + (vira ? -L.e : L.e) + ' ' + L.e + ') rotate(' + ((vira ? -(g - Math.sign(g) * Math.PI) : g) * 57.3).toFixed(1) + ')'); anda.setAttribute('stroke-dasharray', t + ' 2'); };
    const onda = (y, am, f, k, cl) => { let d = 'M-500 ' + (L.a + 700) + ' V' + y; for (let x = -500; x < L.w + 500; x += k) d += ' q' + k / 4 + ' ' + -am + ' ' + k / 2 + ' 0 t' + k / 2 + ' 0'; return P(d + ' V' + (L.a + 700) + 'Z', f, { class: cl }); };
    const topo = L.p[0][1] - (L === LARGO ? 190 : 120), pr = mq('(hover:hover)') ? 5 : 0;
    const lug = (a, i) => { const [x, y] = L.p[i], e = est[a.k], tx = e === 'v' ? 'feito' : e === 'r' ? 'não deu hoje' : 'toque para marcar', w = a.n.length * 13 + 46;
      return G({ class: 'lug ' + (e || 'n'), id: 'lg-' + a.k, role: 'button', tabindex: 0, 'aria-label': a.n + ': ' + tx, transform: 'translate(' + x + ' ' + y + ') scale(' + L.e + ')' }, s('ellipse', { cx: 0, cy: -80, rx: 175, ry: 140, class: 'brilho' }), s('ellipse', { cx: 0, cy: 4, rx: 122, ry: 15, fill: '#07101d', opacity: .35 }), G({ class: 'obj' }, LUGAR[a.k](nivel)), R(-118, -230, 236, 300, 'transparent', { class: 'anel', rx: 16 }),
        G({ class: 'pl', transform: 'translate(0 ' + (L === LARGO ? 82 : 72) + ')' }, R(-w / 2, -22, w, 34, null, { rx: 17 }), s('text', { x: e ? 10 : 0, y: 3 }, a.n), e && s('path', { d: e === 'v' ? 'M' + (-w / 2 + 14) + ' -5 l5 5 l9 -10' : 'M' + (-w / 2 + 15) + ' -5 h12', class: 'mk' }))); };
    const lugares = AREAS.map(lug); lugares.forEach((g, i) => { const ab = () => { foco = AREAS[i].k; etapa = ''; pinta(true); }; g.addEventListener('click', ab); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ab(); } }); });
    const longe = G({ class: 'longe' }, onda(topo + 60, 46, c[3], 760)), meio = G({ class: 'meio' }, onda(topo + 130, 40, c[4], 560));
    const svg = s('svg', { viewBox: '0 0 ' + L.w + ' ' + L.a, class: 'cenario', role: 'group', 'aria-label': 'Seis áreas da vida. ' + feitas + ' de 6 cuidadas hoje.' }, s('defs', {}, s('radialGradient', { id: 'mbr' }, s('stop', { offset: 0, 'stop-color': '#ffc774', 'stop-opacity': .75 }), s('stop', { offset: 1, 'stop-color': '#ffc774', 'stop-opacity': 0 }))),
      pp === 'noite' && G({ class: 'ests' }, [...Array(36)].map((_, i) => O((i * 397) % (L.w + 40), (i * 151) % Math.max(60, topo + 40), 1.2 + (i % 3) * .7, '#dfe9f8', { style: '--i:' + i }))), longe, meio,
      onda(topo + 215, 30, c[5], 700), L === ALTO && [onda(430, 22, c[4], 620), onda(660, 20, c[5], 700)], onda(L === LARGO ? 520 : 780, 18, c[6], 640),
      P(via, 'none', { class: 'via' }), anda, P(via, 'none', { class: 'eixo' }), lugares.map((g, i) => [i, g]).sort((a, b) => L.p[a[0]][1] - L.p[b[0]][1]).map(x => x[1]), tr);
    const nuv = pp !== 'noite' && h('div.nuvens', { 'aria-hidden': 'true' }, [0, 1, 2].map(i => { const n = s('svg', { viewBox: '0 0 120 44', style: '--i:' + i }, P('M14 42 A14 14 0 0 1 20 15 A22 22 0 0 1 60 10 A18 18 0 0 1 92 18 A12 12 0 0 1 104 42Z', '#fff')); return n; }));
    const placa = h('div.placa', { 'aria-live': 'polite' }), caixa = h('div.mundo' + (L === ALTO ? '.alto' : '') + '.p-' + pp, null, nuv, svg, placa);
    // Câmera: a vista é o próprio viewBox. As serras andam mais devagar, e isso dá a profundidade
    const TOD = [0, 0, L.w, L.a], vista = k => { const i = AREAS.findIndex(a => a.k === k); if (i < 0) return TOD; const [x, y] = L.p[i], w = L === LARGO ? 640 : 440, a = w * L.a / L.w; return L === LARGO ? [x - (i < 3 ? w * .3 : w * .7), y - 195, w, a] : [x - w / 2, y - 125, w, a]; };
    const cam = v => { svg.setAttribute('viewBox', v.map(n => n.toFixed(1)).join(' ')); const z = (v[0] + v[2] / 2 - L.w / 2), q = 1 - v[2] / L.w; longe.setAttribute('transform', 'translate(' + z * .55 + ' ' + q * 70 + ')'); meio.setAttribute('transform', 'translate(' + z * .3 + ' ' + q * 36 + ')'); };
    let quadro = 0;
    const voa = (a, b, ms, fim) => { cancelAnimationFrame(quadro); if (calmo() || !ms) { cam(b); if (fim) fim(); return; } const t0 = performance.now(), f = t => { const u = Math.min(1, (t - t0) / ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; cam(a.map((n, i) => n + (b[i] - n) * e)); if (u < 1 && svg.isConnected) quadro = requestAnimationFrame(f); else if (fim) fim(); }; quadro = requestAnimationFrame(f); };
    const agora = () => svg.getAttribute('viewBox').split(' ').map(Number);
    function volta() { const k = foco; foco = ''; etapa = ''; recem = ''; caixa.classList.remove('perto'); placa.replaceChildren(); voa(agora(), TOD, 850); const b = svg.querySelector('#lg-' + k); if (b) b.focus({ preventScroll: true }); if (o.fechou) o.fechou(); }
    function pinta(mov) {
      const a = AREAS.find(x => x.k === foco), i = AREAS.indexOf(a); if (!a) return; const e = est[a.k];
      caixa.classList.add('perto'); caixa.classList.toggle('esq', L === LARGO && i >= 3);
      const poe = v => { recem = v === 1 ? a.k : ''; etapa = v === 0 ? 'acao' : v === 1 ? 'viva' : ''; o.marca(a.k, v); };
      placa.replaceChildren(...[h('h2', { tabindex: -1, id: 'plT' }, a.n), etapa === 'acao' ? [h('p', null, 'Tudo bem. O que facilita amanhã?'), h('form', { submit: ev => { ev.preventDefault(); ev.stopPropagation(); const t = placa.querySelector('input').value.trim(); volta(); if (t) o.acao(a.n, t); } }, h('input', { id: 'plA', maxlength: 120, autocomplete: 'off', 'aria-label': 'Uma ação pequena para amanhã', placeholder: 'Uma ação pequena' }), h('button.sim', null, 'Guardar'))]
        : etapa === 'viva' ? h('p.viva', null, 'Caixa carregada.') : [h('p', null, a.p), h('div.ops', null, h('button.sim', { type: 'button', id: 'plS', 'aria-pressed': String(e === 'v'), click: () => poe(1) }, e === 'v' ? 'Feito' : 'Sim'), h('button.nao', { type: 'button', id: 'plN', 'aria-pressed': String(e === 'r'), click: () => poe(0) }, 'Hoje não deu'), o.manual(a.k) && h('button.lim', { type: 'button', click: () => poe(null) }, 'Limpar'))], carga(a, o), h('button.volta', { type: 'button', id: 'plV', click: volta }, 'Ver tudo')].flat(9).filter(Boolean));
      voa(mov ? agora() : vista(a.k), vista(a.k), mov ? 1000 : 0); if (mov) { const t = placa.querySelector('#plT'); t.focus({ preventScroll: true }); if (L === ALTO) placa.scrollIntoView({ block: 'nearest', behavior: calmo() ? 'auto' : 'smooth' }); }
      if (etapa === 'viva') relogio = setTimeout(() => { if (atual === caixa) volta(); }, calmo() ? 900 : 1700);
    }
    caixa.addEventListener('keydown', e => { if (e.key === 'Escape' && foco) { e.stopPropagation(); volta(); } });
    // A carreta sai de onde estava e vai até a próxima parada
    const ini = de; de = alvo; if (calmo() || Math.abs(ini - alvo) < .002) poeT(alvo); else { poeT(ini); const t0 = performance.now() + (foco ? 700 : 350), f = t => { const u = Math.max(0, Math.min(1, (t - t0) / 1500)), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; poeT(ini + (alvo - ini) * e); if (u < 1 && svg.isConnected || !svg.isConnected && t < t0) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    // Fora da tela, nada se mexe: poupa bateria e memória
    if (window.IntersectionObserver) new IntersectionObserver(l => caixa.classList.toggle('parado', !l[l.length - 1].isIntersecting)).observe(caixa);
    atual = caixa; if (foco) pinta(false); else cam(TOD);
    return caixa;
  }
  // O sol é um elemento só: ao trocar de aba ele viaja até o lugar dele na outra tela
  const astro = (p = periodo()) => h('i.astro' + (p === 'noite' ? '.lua' : ''), { 'aria-hidden': 'true' });
  // Ilustração de topo das outras abas, com o mesmo céu e os mesmos lugares
  function faixa(quem, titulo) {
    const c = CEUS[periodo()], x0 = [905, 1100];
    return h('div.faixa', { style: ceu() }, astro(), s('svg', { viewBox: '0 0 1200 250', preserveAspectRatio: 'xMaxYMax slice', 'aria-hidden': 'true' }, P('M0 120 Q200 60 420 110 T860 96 T1200 120 V250 H0Z', c[3], { class: 'f1' }), P('M0 165 Q260 110 520 160 T980 150 T1200 160 V250 H0Z', c[4], { class: 'f2' }), P('M0 208 Q300 190 620 206 T1200 200 V250 H0Z', c[6]), quem.map((k, i) => G({ class: 'lug v ent', style: '--i:' + i, transform: 'translate(' + x0[i] + ' 220) scale(.74)' }, k === 'carreta' ? G({ transform: 'scale(2.300)' }, carreta()) : LUGAR[k](.7)))), h('div.ft', null, titulo));
  }
  window.CentralMundo = { AREAS, estado, valor, novo, quantas, mundo, faixa, astro, ceu, periodo, ocupado: () => !!foco, fecha: () => { foco = ''; etapa = ''; recem = ''; } };
})();
