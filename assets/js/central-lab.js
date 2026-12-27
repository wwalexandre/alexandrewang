// Ferramentas: treinos com a cara dos sistemas. Este arquivo joga as missões; o conteúdo fica em central-lab-*.js.
// Progresso no banco: lab_<ferramenta> = { f: { missão: { n: vezes, e: menor número de erros, at } } }. Nenhum dado aqui.
(function () {
  'use strict';
  const P = { estrela: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6L3.4 9.4l6-.8z', mais: 'M12 5v14M5 12h14', sino: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4', pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-6 8-6s7 1 8 6', pasta: 'M3 6h6l2 2h10v11H3z', relogio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', catalogo: 'M4 5h16v14H4zM4 10h16M10 10v9', fluxo: 'M4 5h6v5H4zM14 14h6v5h-6zM7 10v6h7', nuvem: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11 1 3.500 3.500 0 0 0 1 7z', codigo: 'M8 7l-5 5 5 5M16 7l5 5-5 5', grafico: 'M5 20V11M12 20V4M19 20v-6', tabela: 'M4 5h16v14H4zM4 10h16M4 15h16M12 5v14', barras: 'M4 6h14M4 12h9M4 18h6', linha: 'M4 17l5-6 4 3 7-8', pizza: 'M12 3v9h9A9 9 0 1 1 12 3z', cartao: 'M4 7h16v10H4zM8 12h8', pincel: 'M14 4l6 6-9 6-3-3zM8 14c-3 0-3 4-5 6 4 0 7-1 7-4' };
  const L = () => window.LabDados || [], S = { k: '', m: null, i: 0, e: 0, st: {}, dica: false, msg: '', bom: '', ja: '' };
  const ic = n => window.CentralCenas.s('svg', { viewBox: '0 0 24 24', class: 'lb-ic', 'aria-hidden': 'true' }, window.CentralCenas.s('path', { d: P[n] || P.mais }));
  const acha = k => L().find(x => x.k === k), prog = (M, k) => (M['lab_' + k] || {}).f || {}, feitas = (M, k) => { const l = acha(k); return l ? l.M.filter(m => prog(M, k)[m.id]).length : 0; };
  // A próxima missão: a primeira que ainda não foi feita, na ordem das ferramentas
  const proxima = M => { for (const l of L()) { const m = l.M.find(x => !prog(M, l.k)[x.id]); if (m) return [l, m]; } return null; };
  const abre = (k, m) => { Object.assign(S, { k: k || '', m: m || null, i: 0, e: 0, dica: false, msg: '', bom: '', ja: '' }); const x = k && m && acha(k).M.find(y => y.id === m); S.st = x ? { ...x.ini } : {}; };
  // Opções em outra ordem, sempre a mesma para a mesma pergunta
  const ordem = (o, n) => { const g = n % o.length; return [...o.slice(g), ...o.slice(0, g)]; };

  function missao(o, l, m) {
    const { h, bt } = o, p = m.ps[S.i], re = f => { f(); o.desenha(); const a = document.getElementById('lbAgora'); if (a) a.focus({ preventScroll: true }); };
    const anda = d => { S.ja = ''; S.dica = false; S.msg = ''; Object.assign(S.st, d || {}); S.i++; if (S.i >= m.ps.length) { const f = { ...prog(o.M, l.k) }, v = f[m.id]; f[m.id] = { n: (v ? v.n : 0) + 1, e: v ? Math.min(v.e, S.e) : S.e, at: o.hoje }; o.salva('lab_' + l.k, { ok: true, at: o.hoje, f }); } };
    if (!p) { const i = l.M.indexOf(m), px = l.M[i + 1]; return h('section.lb-fim', { id: 'lbAgora', tabindex: '-1' }, h('h1', null, S.e ? 'Feito, com ' + S.e + (S.e === 1 ? ' erro' : ' erros') : 'Feito, sem nenhum erro'), h('p', null, m.fim), S.e > 0 && h('p.g', null, 'Refaça amanhã sem olhar a dica. Repetir em dias separados é o que fixa.'), h('div.row', null, o.volta && bt('Voltar à atividade', o.volta, 'p', { id: 'lbA' }), px && bt('Próxima: ' + px.t, () => re(() => abre(l.k, px.id)), 'p', { id: 'lbPx' }), bt('Refazer', () => re(() => abre(l.k, m.id)), 'o', { id: 'lbRe' }), h('a.b.o', { href: l.real[1], target: '_blank', rel: 'noopener' }, l.real[0])), h('p', null, bt('Voltar às ferramentas', () => re(() => abre()), 'lk', { id: 'lbV' }))); }
    const clica = id => re(() => { if (p.q) { S.msg = 'Agora responda à pergunta acima.'; return; } if (id === p[2]) { S.bom = (l.G[id] || ''); anda(p[3]); } else { S.e++; S.dica = S.dica || S.msg !== ''; S.msg = (l.G[id] ? l.G[id] + ' ' : '') + 'Ainda não é aqui.'; S.bom = ''; } });
    const k = (id, t, c, nome) => h('button' + (c ? '.' + c.trim().split(/\s+/).join('.') : ''), { type: 'button', 'data-lb': id, 'data-u': 'Ferramenta: ' + l.n, 'aria-label': nome || null, title: nome || null, click: () => clica(id) }, t);
    const tela = l.tela({ h, k, ic }, S.st);
    if (S.dica && !p.q) { const a = [...tela.querySelectorAll('[data-lb="' + p[2] + '"]')]; a.forEach(x => x.classList.add('lb-alvo')); }
    return [h('div.lb-guia', { id: 'lbAgora', tabindex: '-1' }, h('div.lb-pr', null, bt('Sair', () => re(() => abre()), 'lk', { id: 'lbS' }), h('span', null, m.t), h('span', null, (S.i + 1) + ' de ' + m.ps.length)), h('div.bar', { 'aria-hidden': 'true' }, h('i', { style: 'width:' + S.i / m.ps.length * 100 + '%' })), l.k === 'neg' && p.q && tela,
      p.q ? [h('h2', null, p.q), S.ja === 'sim' ? [h('p.lb-ok', { role: 'status' }, h('b', null, 'Certo. '), p.p), bt('Continuar', () => re(() => anda()), '', { id: 'lbC' })] : [h('div.lb-q', null, ordem(p.o, S.i + m.id.length).map((x, j) => bt(x, () => re(() => { if (x === p.o[0]) { S.ja = 'sim'; S.msg = ''; } else { S.e++; S.msg = '"' + x + '" não. Olhe a tela de novo e tente outra.'; } }), 'q', { id: 'lbq' + j }))), S.msg && h('p.lb-er', { role: 'status' }, S.msg)]]
        : [h('h2', null, p[0]), S.msg ? h('p.lb-er', { role: 'status' }, S.msg) : S.bom && h('p.lb-ok', { role: 'status' }, S.bom), S.dica ? h('p', null, h('b', null, 'Dica: '), p[1] || 'O lugar está marcado na tela.', ' Está marcado em laranja.') : bt('Mostrar onde é', () => re(() => { S.dica = true; }), 'lk', { id: 'lbD' })]), !(l.k === 'neg' && p.q) && tela,
      h('p.g', null, (['neg', 'pac'].includes(l.k) ? 'Exercício de raciocínio. ' : 'Tela de treino, feita para lembrar a ferramenta. ') + (l.pt ? '' : 'Os botões estão em inglês, como no sistema. ') + 'Projeto independente, com dados ' + (l.k === 'tab' ? 'públicos do SUS, consultados em 26/12/2026.' : 'inventados.'))];
  }
  function tela(o) {
    const { h, bt, M } = o, l = acha(S.k), m = l && l.M.find(x => x.id === S.m), vai = (k, i) => { abre(k, i); o.desenha(); scrollTo(0, 0); };
    if (m) return missao(o, l, m);
    const px = proxima(M);
    return [h('h1.so', { id: 'lbAgora', tabindex: '-1' }, 'Ferramentas'), px && h('section.agora.lb-px', null, h('p', null, 'Sua próxima missão, no ' + px[0].n), h('h1', { id: 'tit' }, px[1].t), h('p', null, px[1].pq), bt('Começar, ' + px[1].min + ' min', () => vai(px[0].k, px[1].id), 'p', { id: 'lbIni' })),
      L().map(x => { const f = prog(M, x.k), n = feitas(M, x.k); return h('section.lb-fer', { style: '--lc:' + x.cor }, h('h2', null, x.n), h('p', null, x.pra), h('div.hb.sm', null, h('span', null, 'Missões feitas'), o.barra(n / x.M.length * 100), h('span', null, n + ' de ' + x.M.length)),
        h('ol.lb-lista', null, x.M.map(y => h('li' + (f[y.id] ? '.fez' : ''), null, bt(y.t, () => vai(x.k, y.id), 'lk tt', { id: 'lb_' + x.k + '_' + y.id }), h('small', null, f[y.id] ? (f[y.id].e ? 'Feita, ' + f[y.id].e + (f[y.id].e === 1 ? ' erro' : ' erros') : 'Feita sem erro') : y.min + ' min')))),
        h('div.row', null, x.sql && bt('Exercícios de SQL (' + o.sqlF + ' de ' + o.sqlN + ')', () => o.sql(), 'q', { id: 'lbSql' }), h('a.b.q', { href: x.real[1], target: '_blank', rel: 'noopener' }, x.real[0]))); })];
  }
  window.CentralLab = { tela, abre, acha, feitas, proxima, ic, na: () => !!S.m, tot: k => (acha(k) || { M: [] }).M.length, nome: k => (acha(k) || {}).n };
})();
