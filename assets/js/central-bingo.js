// Mural: o bingo das metas (uma linha por meta, uma coluna por trimestre) e a carta lacrada no envelope.
// Arquivo público e sem nenhum dado: os textos chegam do banco.
(function () {
  'use strict';
  const reduz = () => matchMedia('(prefers-reduced-motion:reduce)').matches, TRI = ['Jan a mar', 'Abr a jun', 'Jul a set', 'Out a dez'];
  let abertaC = '', festa = false, lacrou = false;
  const completas = m => { const o = []; for (let i = 0; i < 4; i++) { if ([0, 1, 2, 3].every(j => m[i + '' + j])) o.push('l' + i); if ([0, 1, 2, 3].every(j => m[j + '' + i])) o.push('c' + i); } return o; };
  const confete = h => h('div.conf', { 'aria-hidden': 'true' }, Array.from({ length: 44 }, (_, i) => h('i', { style: 'left:' + (i * 23 + 7) % 100 + '%;--c:' + ['#f28c28', '#2458b8', '#0b706b', '#8f2440', '#26734a'][i % 5] + ';--g:' + (i * 67 % 360) + 'deg;animation-delay:' + (i % 11 * 60) + 'ms;--x:' + ((i * 31 % 80) - 40) + 'px' })));
  function bingo(o) {
    const { h, bt, D, M, hoje, salva, desenha, br } = o, B = D.bingo; if (!B) return null;
    const m = (M.bingo || {}).m || {}, n = Object.keys(m).length, lin = completas(m), tri = hoje < '2027' ? 0 : Math.floor((+hoje.slice(5, 7) - 1) / 3), f = festa && !reduz(); festa = false;
    const marca = k => { const x = { ...m }; if (x[k]) delete x[k]; else x[k] = hoje; festa = completas(x).length > lin.length; salva('bingo', { m: x, at: hoje }); };
    const det = abertaC && (() => { const [i, j] = abertaC, g = D.metas[i]; return h('div.bgd', { role: 'status' }, h('p', null, h('b', null, (g.c || g.n) + ', ' + TRI[j] + '. '), g.q[j] + '.'), h('div.row', null, bt(m[abertaC] ? 'Desmarcar' : 'Consegui', () => marca(abertaC), '', { id: 'bgM' }), bt('Fechar', () => { abertaC = ''; desenha(); }, 'q', { id: 'bgF' })), m[abertaC] && h('p.g', null, 'Marcado em ' + br(m[abertaC]) + '.')); })();
    return h('section.bg', null, f && confete(h), h('h2', null, 'Bingo de 2027'), h('p', null, 'Cada linha é uma meta. Cada coluna é um trimestre. Fechou uma linha ou uma coluna, comemore.'),
      h('div.bgg', null, h('span', { 'aria-hidden': 'true' }), TRI.map((t, j) => h('span.bgt' + (j === tri ? '.vez' : ''), null, t)), B.map((l, i) => [h('span.bgl', null, D.metas[i].c || D.metas[i].n), l.map((t, j) => { const k = i + '' + j; return h('button.bgc.b' + i + (m[k] ? '.sim' : ''), { type: 'button', id: 'bg' + k, 'aria-pressed': String(!!m[k]), 'aria-label': t + (m[k] ? ', conseguido' : ''), 'data-u': 'Bingo', click: () => { abertaC = abertaC === k ? '' : k; desenha(); } }, t); })])), det,
      h('p.bgn', null, h('b.num', null, String(n)), ' de 16' + (lin.length ? '. ' + lin.length + (lin.length === 1 ? ' linha fechada!' : ' linhas fechadas!') : '')));
  }
  function envelope(h, quando) {
    const c = lacrou && !reduz(); lacrou = false;
    return h('div.env' + (c ? '.fecha' : ''), { role: 'img', 'aria-label': 'Carta lacrada em ' + quando + '. Abre em 20/12/2027.' }, h('div.enp'), h('div.enb'), h('div.ena'), h('div.ens', null, 'AW'), h('p', null, 'Lacrada em ' + quando + '. Abre em 20/12/2027.'));
  }
  window.CentralBingo = { bingo, envelope, lacra: () => { lacrou = true; }, completas };
})();
