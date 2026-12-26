// Dados: o espaço próprio para Salesforce, DataSUS, Databricks, SQL e Power BI.
// Mostra o caminho do dado até a decisão, o progresso de cada ferramenta e um caso que atravessa todas.
// Arquivo público. Exemplo inventado, sem nome de empresa.
(function () {
  'use strict';
  const { s } = window.CentralCenas;
  const PAR = [
    { k: 'nasce', t: 'Onde o dado nasce', x: 'Venda registrada pelo time e cirurgia registrada pelo SUS.', f: ['sf', 'tab'] },
    { k: 'guarda', t: 'Onde ele é guardado', x: 'As duas fontes entram como tabelas, no mesmo lugar.', f: ['dbx'] },
    { k: 'pergunta', t: 'Onde você pergunta', x: 'Filtra, junta e soma. É a base de tudo aqui.', f: ['sql'] },
    { k: 'mostra', t: 'Onde vira decisão', x: 'O painel mostra uma resposta, e alguém age.', f: ['pbi'] }
  ];
  const CASO = [
    ['tab', 'Baixe do TabNet as internações por estado, em CSV.', 'Um arquivo com 27 linhas, uma por estado.'],
    ['sf', 'Na conta de treino do Salesforce, exporte um relatório de contas por estado.', 'Um arquivo com estado e número de clientes.'],
    ['dbx', 'Suba os dois arquivos no Databricks Free como tabelas.', 'As duas aparecem no Catalog, com as colunas certas.'],
    ['sql', 'Junte as duas pelo estado e calcule internações por cliente.', 'A consulta devolve 27 linhas, sem estado repetido nem vazio.'],
    ['pbi', 'Monte uma página com um ranking e um cartão.', 'Alguém entende em dez segundos, sem você explicar.'],
    ['dec', 'Escreva a decisão em uma frase, com um dono e um prazo.', 'Exemplo: visitar os três estados com mais internações e menos clientes, até sexta.']
  ];
  const COR = { sf: '#0b5cab', tab: '#26734a', dbx: '#b3341f', sql: '#6a3fa0', pbi: '#7d6100', dec: '#b04e00' }, CURSO = {
    sf: ['Trilhas grátis no Trailhead', 'https://trailhead.salesforce.com/pt-BR/'], tab: ['TabNet de verdade', 'http://tabnet.datasus.gov.br/cgi/deftohtm.exe?sih/cnv/qiuf.def'],
    dbx: ['Curso grátis em português', 'https://www.databricks.com/br/training/catalog'], pbi: ['Plano grátis da Microsoft', 'https://learn.microsoft.com/pt-br/training/career-paths/data-analyst'] };
  function tela(o) {
    const { h, bt, M, CL } = o, L = window.LabDados, c = (M.caso_dados || {}).f || {};
    const F = k => { if (k === 'sql') return { n: 'SQL', f: o.sqlF, t: o.sqlN, x: o.sqlPx, vai: o.sql }; const l = L.find(x => x.k === k), px = l.M.find(m => !((M['lab_' + k] || {}).f || {})[m.id]); return { n: l.n, f: CL.feitas(M, k), t: l.M.length, x: px ? px.t : 'Missões feitas', min: px && px.min, vai: () => o.abreLab(k, px ? px.id : null) }; };
    const T = ['sf', 'tab', 'dbx', 'sql', 'pbi'].map(k => ({ k, ...F(k) })), ft = T.reduce((a, x) => a + x.f, 0), tt = T.reduce((a, x) => a + x.t, 0), px = T.find(x => x.f < x.t), nome = k => (k === 'dec' ? 'Decisão' : T.find(x => x.k === k).n);
    const anel = (v, cor) => s('svg', { viewBox: '0 0 60 60', class: 'dan', 'aria-hidden': 'true' }, s('circle', { cx: 30, cy: 30, r: 25 }), v > 0 && s('circle', { cx: 30, cy: 30, r: 25, class: 'f', pathLength: 100, 'stroke-dasharray': v * 100 + ' 100', transform: 'rotate(-90 30 30)', style: 'stroke:' + cor }));
    const fz = CASO.filter((_, i) => c[i]).length, vez = CASO.findIndex((_, i) => !c[i]);
    return [h('section.dhero', null, h('div', null, h('h1', { id: 'tit' }, 'Do dado à decisão'), h('p', null, 'Cinco ferramentas, um caminho só. Você já fez ' + ft + ' de ' + tt + ' exercícios.'), px && h('div.dpx', null, h('p', null, 'Continue em ' + px.n + ':'), h('b', null, px.x), bt('Continuar' + (px.min ? ', ' + px.min + ' min' : ''), px.vai, '', { id: 'ddC', 'data-u': 'Dados: continuar' })), h('p', null, h('a', { href: '/dados/' }, 'Abrir o site de Dados, a viagem completa'))),
      s('svg', { viewBox: '0 0 520 230', class: 'dfl', role: 'img', 'aria-label': 'Salesforce e DataSUS alimentam o Databricks. O SQL pergunta ao Databricks. O Power BI mostra a resposta.' },
        ['M96 60C160 60 150 115 210 115', 'M96 170C160 170 150 115 210 115', 'M250 115H346', 'M386 115H440'].flatMap((p, i) => [s('path', { d: p, class: 'fio' }), s('path', { d: p, class: 'corre', style: 'animation-delay:' + i * -.4 + 's' })]),
        [['sf', 62, 60], ['tab', 62, 170], ['dbx', 228, 115], ['sql', 366, 115], ['pbi', 466, 115]].map(([k, x, y]) => { const t = T.find(z => z.k === k), g = s('g', { class: 'no', 'data-k': k }, s('circle', { cx: x, cy: y, r: 36, fill: COR[k] }), s('circle', { cx: x, cy: y, r: 36, class: 'pr', pathLength: 100, 'stroke-dasharray': (t.f / t.t * 100) + ' 100', transform: 'rotate(-90 ' + x + ' ' + y + ')' }), s('text', { x, y: y - 2 }, k === 'pbi' ? 'Power' : k === 'sf' ? 'Sales' : k === 'dbx' ? 'Data' : k === 'tab' ? 'Data' : 'SQL'), k !== 'sql' && s('text', { x, y: y + 15 }, { pbi: 'BI', sf: 'force', dbx: 'bricks', tab: 'SUS' }[k])); g.addEventListener('click', t.vai); return g; }))),
    h('h2', null, 'O caminho, em ordem'), h('ol.dpar', null, PAR.map(p => h('li', null, h('div.dtx', null, h('h3', null, p.t), h('p', null, p.x)), h('div.dfs', null, p.f.map(k => { const t = T.find(x => x.k === k); return h('article', { style: '--dc:' + COR[k] }, anel(t.f / t.t, COR[k]), h('div', null, h('h4', null, t.n), h('p', null, t.f + ' de ' + t.t + '. ' + (t.f < t.t ? 'Próximo: ' + t.x : 'Tudo feito.')), h('div.row', null, bt(t.f ? (t.f < t.t ? 'Continuar' : 'Refazer') : 'Começar', t.vai, 'q', { id: 'dd' + k, 'aria-label': 'Treinar ' + t.n, 'data-u': 'Dados: ' + t.n }), CURSO[k] && h('a', { href: CURSO[k][1], target: '_blank', rel: 'noopener' }, CURSO[k][0])))); }))))),
    h('section.dcaso', null, h('h2', null, 'O caso que junta tudo'), h('p.dper', null, 'Em quais estados há muita internação e pouco cliente?'), h('p', null, 'Faça com dados públicos e clientes inventados. Quem termina este caso já sabe explicar as cinco ferramentas em uma conversa.'),
      h('ol', null, CASO.map((x, i) => h('li' + (c[i] ? '.fez' : i === vez ? '.vez' : ''), { style: '--dc:' + COR[x[0]] }, h('label', null, h('input', { type: 'checkbox', id: 'dc' + i, checked: !!c[i], click: () => { const f = { ...c }; if (f[i]) delete f[i]; else f[i] = o.hoje; o.salva('caso_dados', { f, at: o.hoje }); } }), h('span', null, h('b', null, nome(x[0])), x[1], h('small', null, 'Pronto quando: ' + x[2])))))),
      h('p', { role: 'status' }, fz === CASO.length ? 'Caso completo. Escreva em cinco linhas o que descobriu e guarde como projeto.' : fz + ' de ' + CASO.length + ' passos.')),
    bt('Ver todas as missões', () => o.abreLab(), 'lk', { id: 'ddT' })];
  }
  window.CentralDados = { tela };
})();
