// Mural: um mês por quadro, cada um com desenho e um objetivo só. E o Ateliê, que treina criatividade em cinco minutos.
// Hoje: "Escolha por mim", um ponto de processo por semana e o concurso que pede decisão.
// Arquivo público e sem nenhum dado pessoal: objetivos, metas e concursos chegam do banco.
(function () {
  'use strict';
  const { s } = window.CentralCenas, p2 = n => String(n).padStart(2, '0'), reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const S = { mes: -1, a: '', b: '', tr: [], gira: false, min: 0, n: 0, guardou: '' };

  // ---------- Doze desenhos, formas simples e uma cor de fundo por mês ----------
  const r = (x, y, w, h, f, o) => s('rect', { x, y, width: w, height: h, fill: f, ...o }), c = (x, y, q, f, o) => s('circle', { cx: x, cy: y, r: q, fill: f, ...o }), d = (p, f, o) => s('path', { d: p, fill: f, ...o }), l = (p, k, w, o) => s('path', { d: p, fill: 'none', stroke: k, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...o });
  const N = '#0e1828', L = '#f28c28', B = '#fff', C = '#ffd08a';
  const ARTE = [
    ['#2458b8', () => [c(150, 96, 34, L), r(0, 96, 200, 54, '#1b448f'), d('M58 150L92 96h16l34 54z', '#35548a'), l('M100 104v8M100 122v10', C, 4), r(62, 30, 52, 62, B, { rx: 6, transform: 'rotate(-8 88 60)' }), c(84, 54, 10, '#1b448f'), l('M72 76l30-4', '#1b448f', 5), l('M82 30L70 0M92 28L112 0', L, 4)]],
    ['#8f2440', () => [d('M36 66C36 44 74 40 100 60C126 40 164 44 164 66C164 98 128 106 100 84C72 106 36 98 36 66z', L), c(72, 70, 11, N), c(128, 70, 11, N), l('M164 64L186 132', C, 5), d('M100 52l-8-34l8 10l8-18l2 20l10-6z', '#2f9f8f'), c(30, 26, 5, C), c(176, 28, 6, '#4f7fd0'), r(24, 112, 9, 9, '#4f7fd0', { transform: 'rotate(20 28 116)' }), r(140, 122, 9, 9, B, { transform: 'rotate(40 144 126)' }), c(66, 126, 5, B)]],
    ['#b04e00', () => [d('M40 58L100 32L160 58L100 84z', '#ffd9a6'), d('M40 58V112L100 138V84z', '#f2a552'), d('M160 58V112L100 138V84z', '#d9822b'), d('M70 45L130 71V88L118 92V76L58 50z', B), c(150, 36, 21, '#26734a'), l('M140 36l7 8l14-15', B, 5)]],
    ['#0b706b', () => [r(0, 112, 200, 38, '#084f4b'), l('M20 112C60 40 140 40 180 112', C, 7), l('M20 112H180', B, 7), l('M52 112V80M84 112V62M116 112V62M148 112V80', C, 4), c(34, 102, 9, L), d('M156 104V76l18 7l-18 8', L), l('M156 104V74', B, 4)]],
    ['#7d6100', () => [d('M52 92C52 62 84 50 112 54C120 46 132 44 138 46L136 60C146 68 150 74 152 82H164V102H150C146 112 140 116 134 118V132H118V122H92V132H76V118C60 112 52 104 52 92z', '#f7b6b0'), c(134, 76, 4, N), l('M92 60h22', N, 5), c(104, 32, 14, L), l('M104 26v12', B, 4), c(150, 22, 9, C), l('M52 88c-10 0-12-10-6-14', '#f7b6b0', 5)]],
    ['#35548a', () => [r(0, 124, 200, 26, '#1c2f56'), r(66, 40, 34, 84, '#c98a3a'), d('M62 40h42L83 8z', '#8f5f22'), c(83, 58, 13, B), l('M83 50v8l6 4', N, 3), r(112, 88, 74, 36, '#c22f35', { rx: 5 }), r(118, 94, 16, 11, C), r(138, 94, 16, 11, C), r(158, 94, 16, 11, C), c(128, 126, 8, N), c(170, 126, 8, N), c(28, 34, 12, '#dfe7f5'), c(42, 38, 15, '#dfe7f5')]],
    ['#26734a', () => [r(34, 28, 58, 42, '#8fc2a5', { rx: 4, transform: 'rotate(-14 60 50)' }), r(48, 36, 58, 42, '#bfe0cd', { rx: 4, transform: 'rotate(-6 76 56)' }), r(74, 48, 92, 66, B, { rx: 6 }), r(88, 86, 12, 18, L), r(108, 74, 12, 30, '#2458b8'), r(128, 62, 12, 42, '#26734a'), l('M84 106h66', N, 3), l('M156 34l18-18M170 40l16-4', C, 5)]],
    ['#c9591a', () => [d('M30 34H120a10 10 0 0 1 10 10V80a10 10 0 0 1-10 10H70L48 110V90H30a10 10 0 0 1-10-10V44a10 10 0 0 1 10-10z', B), d('M104 72h64a9 9 0 0 1 9 9v28a9 9 0 0 1-9 9h-6v18l-20-18h-38a9 9 0 0 1-9-9V81a9 9 0 0 1 9-9z', N), l('M42 54h60M42 70h38', '#c9591a', 6), l('M112 90h46M112 104h28', C, 5)]],
    ['#6a3fa0', () => [r(46, 22, 80, 106, B, { rx: 5, transform: 'rotate(-6 86 75)' }), l('M62 50l6 6l10-12M64 74l6 6l10-12M66 98l6 6l10-12', '#26734a', 5), l('M90 48l22-2M92 72l22-2M94 96l22-2', '#b9a5d6', 5), d('M126 118L166 52L180 60L140 126L124 132z', L), d('M126 118L140 126L124 132z', N)]],
    ['#1c2f56', () => [r(50, 66, 100, 12, '#dfe7f5', { rx: 4 }), r(34, 44, 20, 56, L, { rx: 5 }), r(146, 44, 20, 56, L, { rx: 5 }), r(20, 54, 14, 36, C, { rx: 4 }), r(166, 54, 14, 36, C, { rx: 4 }), l('M52 126h26l8-16l12 26l8-10h42', '#ff9d8a', 5)]],
    ['#4c6f8f', () => [d('M10 150L82 42L118 96L138 70L192 150z', '#1c2f56'), d('M82 42L62 72L76 66L86 78L98 66z', B), l('M82 42V12', B, 4), d('M82 12L108 20L82 30z', L), l('M30 138c22-4 18-20 36-24s14-20 20-28', C, 4, { 'stroke-dasharray': '2 9' })]],
    ['#0e1828', () => [r(44, 58, 112, 72, '#34538c', { rx: 5 }), r(58, 30, 84, 58, '#fffdf6'), l('M70 46h58M70 58h40', '#b9c3d6', 4), d('M44 60L100 98L156 60V130H44z', '#26406f'), c(100, 104, 12, '#b04e00'), d('M168 14l4 10l10 4l-10 4l-4 10l-4-10l-10-4l10-4z', C), c(28, 28, 3, C), c(20, 90, 3, B)]]
  ];
  const desenho = i => s('svg', { viewBox: '0 0 200 150', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, [r(0, 0, 200, 150, ARTE[i][0]), ...ARTE[i][1]()]);

  function meses(o) {
    const { h, bt, D, M, hoje, desenha, br } = o, obj = i => (M['mo_' + p2(i + 1)] || {}).t || (D.mesObj || [])[i] || '';
    const abre = i => { S.mes = S.mes === i ? -1 : i; desenha(); const e = document.getElementById('mesD'); if (e) e.scrollIntoView({ block: 'nearest', behavior: reduz() ? 'auto' : 'smooth' }); };
    const cart = MES.map((n, i) => { const m = '2027-' + p2(i + 1), q = [...o.ativos].filter(x => x.startsWith(m)).length, sim = q >= 12, vez = hoje.startsWith(m) || (hoje < '2027' && !i);
      return h('button.mz' + (sim ? '.sim' : '') + (vez ? '.vez' : '') + (S.mes === i ? '.ab' : ''), { type: 'button', id: 'mz' + i, 'aria-expanded': String(S.mes === i), 'data-u': 'Mês do Mural', click: () => abre(i) }, desenho(i), sim && h('i.selo27', { 'aria-hidden': 'true' }, 'Valeu'), h('b', null, n), h('span', null, obj(i) || 'Escolha um objetivo'), h('span.so', null, sim ? 'Mês carimbado' : q + ' de 12 dias com algo feito')); });
    const i = S.mes, datas = i < 0 ? [] : o.chegadas.filter(x => x.d.startsWith('2027-' + p2(i + 1)) && !x.tri), qd = i < 0 ? 0 : [...o.ativos].filter(x => x.startsWith('2027-' + p2(i + 1))).length;
    const det = i >= 0 && h('section.mzd', { id: 'mesD', style: '--mc:' + ARTE[i][0] }, h('div.mzf', null, desenho(i)), h('div', null, h('h3', null, MES[i]), h('p.mzo', null, obj(i) || 'Um objetivo só. O que faria este mês valer?'),
      datas.length > 0 && h('ul', null, datas.map(x => h('li', null, h('b', null, br(x.d)), ' ' + x.t))),
      h('div.bol', { role: 'img', 'aria-label': qd + ' de 12 dias com algo feito' }, Array.from({ length: 12 }, (_, k) => h('i' + (k < qd ? '.f' : '')))), h('p.g', null, qd >= 12 ? 'Carimbado.' : 'Doze dias com algo feito valem o carimbo.'),
      h('form.l', { id: 'fmo_' + p2(i + 1) }, h('input', { type: 'text', id: 'moT', maxlength: 80, autocomplete: 'off', value: obj(i), 'aria-label': 'Objetivo de ' + MES[i] }), h('button', null, 'Mudar')), bt('Fechar', () => abre(i), 'lk', { id: 'mzX' })));
    // O detalhe abre logo abaixo da fileira tocada
    const cel = matchMedia('(max-width:760px)').matches ? 2 : matchMedia('(max-width:1000px)').matches ? 3 : 4; if (det) cart.splice(Math.min(12, (Math.floor(i / cel) + 1) * cel), 0, det);
    return h('section', null, h('h2', null, 'Um mês, um objetivo'), h('p.g', null, 'Toque em um mês para ver as datas ou mudar o objetivo.'), h('div.mzs', null, cart));
  }

  // ---------- Ateliê: junta duas coisas que não combinam. Restrição e mistura são o treino ----------
  const PA = ['Farmácia', 'Caminhão', 'Estoque', 'Reunião', 'Planilha', 'Hospital', 'Etiqueta', 'Previsão', 'Fila', 'Crachá', 'Relatório', 'Embalagem', 'Fábrica', 'Prazo'];
  const PB = ['jogo de tabuleiro', 'padaria', 'orquestra', 'aeroporto', 'horta', 'história em quadrinhos', 'elevador', 'feira livre', 'trilha na mata', 'mágica', 'metrô', 'receita de bolo', 'time de futebol', 'farol'];
  const JEITO = ['O que nasce daí?', 'Como isso pouparia dez minutos de alguém?', 'E se não pudesse usar tela?', 'Como uma criança explicaria?', 'O que você tiraria?', 'Como ficaria se fosse bonito de olhar?'];
  const dia = d => Math.floor(new Date(d + 'T12:00').getTime() / 864e5);
  function atelie(o) {
    const { h, bt, M, hoje, desenha, br } = o, k = dia(hoje); if (!S.a) { S.a = PA[k % PA.length]; S.b = PB[(k * 5) % PB.length]; }
    const j = JEITO[(k + S.n) % JEITO.length], meus = Object.entries(M).filter(([q, v]) => q.startsWith('fa_') && v && (v.t || v.tr)).sort((a, b) => (a[0] < b[0] ? 1 : -1)), W = 320, H = 200;
    const cam = tr => tr.map(q => l('M' + q.map(p => p.join(' ')).join('L'), 'currentColor', 4)), pad = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'pad', role: 'img', 'aria-label': 'Área de desenho. Use o dedo ou o mouse. O texto abaixo também vale.' }, cam(S.tr));
    let at = null; const pt = e => { const b = pad.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * W), Math.round((e.clientY - b.top) / b.height * H)]; };
    pad.addEventListener('pointerdown', e => { if (S.tr.length > 60) return; at = [pt(e)]; S.tr.push(at); pad.setPointerCapture(e.pointerId); at.el = pad.appendChild(l('M' + at[0].join(' ') + 'l0.1 0', 'currentColor', 4)); });
    pad.addEventListener('pointermove', e => { if (!at || at.length > 400) return; const p = pt(e), u = at[at.length - 1]; if (Math.hypot(p[0] - u[0], p[1] - u[1]) < 3) return; at.push(p); at.el.setAttribute('d', 'M' + at.map(q => q.join(' ')).join('L')); });
    ['pointerup', 'pointercancel'].forEach(n => pad.addEventListener(n, () => { at = null; }));
    const gira = () => { S.n++; S.a = PA[(k + S.n * 3) % PA.length]; S.b = PB[(k * 5 + S.n * 9) % PB.length]; S.gira = true; const t = document.getElementById('faT'); S.t = t ? t.value : ''; desenha(); }; const g = S.gira && !reduz(); S.gira = false;
    return h('section.ate', null, h('h2', null, 'Ateliê: cinco minutos para criar'), h('p', null, 'Ideia nova quase sempre é mistura. Junte as duas palavras. Não precisa ser boa.'),
      h('div.rol' + (g ? '.gira' : ''), { 'aria-live': 'polite' }, h('b', null, h('span', null, S.a)), h('i', { 'aria-hidden': 'true' }, '+'), h('b', null, h('span', null, S.b)), bt('Girar', gira, 'q', { id: 'faG', 'data-u': 'Ateliê: girar' })), h('p.fj', null, j),
      h('form', { id: 'ffa' }, pad, S.tr.length > 0 && bt('Apagar o desenho', () => { S.tr = []; desenha(); }, 'lk', { id: 'faA' }), h('p', null, h('label', { for: 'faT' }, 'A ideia em uma frase')), h('div.l', null, h('input', { type: 'text', id: 'faT', maxlength: 200, autocomplete: 'off', value: S.t || '' }), h('button', null, 'Guardar'))), S.guardou && h('p', { role: 'status' }, S.guardou),
      meus.length > 0 && [h('h3', null, meus.length + (meus.length === 1 ? ' ideia guardada' : ' ideias guardadas')), h('div.fas', null, meus.slice(0, 12).map(([q, v]) => h('figure', null, s('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, v.tr ? cam(v.tr) : [c(160, 100, 44, 'none', { stroke: 'currentColor', 'stroke-width': 5 }), l('M145 150h30M150 164h20', 'currentColor', 5)]), h('figcaption', null, h('b', null, v.a + ' + ' + v.b), v.t, h('small', null, br(q.slice(3, 13))))))) ]);
  }

  // ---------- Hoje ----------
  // Escolha por mim: ele diz o tempo, sai uma atividade só, com o porquê
  function escolhe(o) {
    const { h, bt, desenha } = o, T = S.min, l1 = T ? o.lista().filter(x => x.min && x.min <= T * 1.15).sort((a, b) => a.quando - b.quando || b.min - a.min) : [], x = l1[(S.pula || 0) % (l1.length || 1)];
    return h('section.esc', null, h('h2', null, 'Não sabe o que fazer?'), h('p', null, 'Diga quanto tempo tem. A Central escolhe uma coisa só.'), h('div.row', null, [[10, '10 min'], [30, '30 min'], [60, '1 hora']].map(([m, n]) => bt(n, () => { S.min = S.min === m ? 0 : m; S.pula = 0; desenha(); }, 'q', { id: 'es' + m, 'aria-pressed': String(T === m), 'data-u': 'Escolha por mim' }))),
      T > 0 && h('div.esr', { role: 'status' }, x ? [h('b', null, x.t), h('p', null, x.pq), h('div.row', null, bt('Fazer esta', x.vai, '', { id: 'esV' }), l1.length > 1 && bt('Outra', () => { S.pula = (S.pula || 0) + 1; desenha(); }, 'q', { id: 'esO' }))] : h('p', null, 'Nada do plano cabe nesse tempo. Descanse ou gire uma ideia no Ateliê, no Mural.')));
  }
  // Um ponto de processo por semana, com ação pequena; e o concurso com prazo mais perto que ainda não tem resposta
  function melhora(o) {
    const { h, bt, D, M, hoje, br, vai } = o, P = D.melhorar || [], sem = Math.floor((dia(hoje) + 3) / 7), x = P.length && P[sem % P.length], id = hoje + '_mel', ini = dia(hoje) - (dia(hoje) + 3) % 7, fz = Array.from({ length: 7 }, (_, i) => new Date((ini + i) * 864e5 + 432e5).toISOString().slice(0, 10)).filter(q => o.ok(q + '_mel')).length;
    const cs = (D.concursos || []).filter(q => !(M['cc_' + q.id] || {}).v && (!q.fecha || q.fecha >= hoje)).sort((a, b) => ((a.fecha || '9') < (b.fecha || '9') ? -1 : 1)), q = cs[0], falta = q && q.fecha ? dia(q.fecha) - dia(hoje) : null, poe = v => o.decide(q, v);
    if (!x && !q) return null;
    return h('section.mlh', null, x && h('article', null, h('h2', null, 'Melhorar um ponto por semana'), h('b.mlt', null, x[0]), h('p', null, x[2]), h('p.g', null, 'No trabalho: ' + x[4]), h('div.row', null, bt(o.ok(id) ? 'Desfazer' : 'Pratiquei hoje', () => o.marca(id, !o.ok(id)), o.ok(id) ? 'q' : '', { id: 'mlF', 'data-u': 'Melhorar: pratiquei' }), h('span', null, fz + (fz === 1 ? ' vez' : ' vezes') + ' nesta semana'))),
      q && h('article', null, h('h2', null, 'Concurso: decida'), h('b.mlt', null, q.n), h('p', null, q.sal + '. ' + (falta === null ? 'Edital ainda não saiu.' : falta === 0 ? 'Inscrição acaba hoje.' : 'Inscrição até ' + br(q.fecha) + ', ' + falta + (falta === 1 ? ' dia.' : ' dias.'))), q.op && h('p.g', null, 'Minha opinião: ' + q.op), h('div.row', null, bt('Vou fazer', () => poe('sim'), '', { id: 'coS', 'data-u': 'Concurso: vou' }), bt('Não vou', () => poe('nao'), 'q', { id: 'coN', 'data-u': 'Concurso: não vou' }), bt(cs.length > 1 ? 'Ver os ' + cs.length : 'Ver tudo', () => vai('cal'), 'lk', { id: 'coV' }))));
  }
  // Formulários destas telas
  function envia(id, o) {
    if (id.startsWith('fmo_')) { const t = document.getElementById('moT').value.trim(); if (t) o.salva('mo_' + id.slice(4), { t, at: o.hoje }); return true; }
    if (id === 'ffa') { const t = document.getElementById('faT').value.trim(); if (!t && !S.tr.length) { S.guardou = 'Desenhe ou escreva qualquer coisa. Vale ideia ruim.'; o.desenha(); return true; } const tr = S.tr.map(q => q.map(p => [p[0], p[1]])); S.tr = []; S.t = ''; S.guardou = 'Guardada. Volte amanhã: a mistura muda.'; let n = 0; while (o.M['fa_' + o.hoje + (n ? '_' + n : '')]) n++; o.salva('fa_' + o.hoje + (n ? '_' + n : ''), { a: S.a, b: S.b, t, ...(tr.length ? { tr } : {}), at: o.hoje }); return true; }
    return false;
  }
  window.CentralIdeias = { meses, atelie, escolhe, melhora, envia, desenho };
})();
