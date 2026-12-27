// O caminho: para onde cada atividade leva, quanto falta e quando chega, no plano e no ritmo de verdade.
// Arquivo público e sem nenhum dado: objetivos, metas, prazos e atividades vêm do banco.
(function (raiz) {
  'use strict';
  const DIA = 864e5, dn = d => Math.round(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)) / DIA), iso = n => new Date(n * DIA).toISOString().slice(0, 10), pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  // Paradas de um objetivo: prazos com data, o fim de cada trimestre e a meta do ano
  function paradas(g, hoje) {
    const ano = +(((g.mt || '').match(/20\d\d/) || [])[0] || Math.max(2027, +hoje.slice(0, 4))), tri = ['03-31', '06-30', '09-30', '12-31'];
    const l = [...(g.prazo || []).map(([d, t]) => ({ d, t, k: 'data' })), ...(g.q || []).slice(0, 3).map((t, i) => ({ d: ano + '-' + tri[i], t, k: 'tri' })), { d: ano + '-12-31', t: g.mt || g.n, k: 'meta' }];
    return l.filter(x => x.d >= hoje).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  }
  // tarefas: [{ id, d, ok, em }] deste objetivo. Conta o que leva à próxima parada e prevê a chegada.
  function conta(g, tarefas, hoje) {
    const ps = paradas(g, hoje), p = ps[0], h = dn(hoje), ate = tarefas.filter(t => t.d <= p.d), fez = ate.filter(t => t.ok), falta = ate.filter(t => !t.ok);
    const rec = tarefas.filter(t => t.ok && t.em && h - dn(t.em) >= 0 && h - dn(t.em) < 14), pri = rec.map(t => dn(t.em)).sort((a, b) => a - b)[0], janela = pri == null ? 0 : Math.max(7, Math.min(14, h - pri + 1));
    const r = { p, ps, fez: fez.length, tot: ate.length, falta: falta.length, dias: dn(p.d) - h, plano: falta.length ? falta.map(t => (t.d < hoje ? hoje : t.d)).sort().pop() : hoje, ritmo: null, chega: null };
    // Com menos de 3 feitas em 14 dias, qualquer previsão seria chute
    if (rec.length >= 3) { r.ritmo = rec.length / janela * 7; r.chega = iso(h + Math.ceil(falta.length / (rec.length / janela))); }
    r.precisa = falta.length ? Math.ceil(falta.length / Math.max(1, r.dias / 7)) : 0;
    r.st = !falta.length ? 'pronto' : !r.chega ? 'semdado' : r.chega <= p.d ? 'ok' : 'tarde';
    return r;
  }
  // Uma frase: aonde chega se fizer tudo e aonde chega no ritmo de agora
  function frase(c, br) {
    const tudo = 'Se fizer tudo no dia, fica pronto em ' + br(c.plano) + '.';
    if (c.st === 'pronto') return c.tot ? 'Você já fez tudo o que o plano tinha para esta parada.' : 'O plano ainda não tem atividade até esta parada.';
    if (c.st === 'semdado') return tudo + ' O seu ritmo eu calculo quando houver 3 atividades feitas em 14 dias.';
    if (c.st === 'ok') return tudo + ' No seu ritmo dos últimos dias, chega em ' + br(c.chega) + ', dentro do prazo.';
    const n = dn(c.chega) - dn(c.p.d); return tudo + ' No seu ritmo dos últimos dias, chegaria ' + pl(n, 'dia', 'dias') + ' depois. Para chegar a tempo, faça ' + pl(c.precisa, 'atividade', 'atividades') + ' por semana.';
  }
  // Atividade, próxima parada, meta e objetivo, em uma linha só
  const leva = (g, d, hoje) => (g ? paradas(g, d > hoje ? d : hoje)[0] : null);

  // ---------- Desenho: a trilha sobe a serra até a bandeira ----------
  const NS = 'http://www.w3.org/2000/svg', s = (t, a, ...c) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a || {})) if (v != null) e.setAttribute(k, v); e.append(...c.flat().filter(Boolean)); return e; };
  const PT = [[34, 196], [118, 176], [205, 184], [292, 146], [372, 152], [452, 104], [536, 108], [604, 56]];
  const pos = f => { const x = Math.max(0, Math.min(1, f)) * (PT.length - 1), i = Math.min(PT.length - 2, Math.floor(x)), k = x - i, a = PT[i], b = PT[i + 1], e = k * k * (3 - 2 * k); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * e]; };
  const traco = (a, b) => { let d = ''; for (let i = 0; i <= 60; i++) { const [x, y] = pos(a + (b - a) * i / 60); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  function serra(c, cor) {
    const n = c.ps.length, onde = i => (i + 1) / n, f = c.tot ? c.fez / c.tot : 0, eu = f / n * .92, [x, y] = pos(eu), top = PT[PT.length - 1];
    return s('svg', { viewBox: '0 0 640 230', 'aria-hidden': 'true', focusable: 'false' },
      s('path', { d: 'M0 150 L90 96 160 132 260 60 350 118 440 40 520 86 600 24 640 50 V230 H0Z', fill: '#fff', opacity: .1 }), s('path', { d: 'M0 214 C60 196 100 176 160 182 S250 160 300 148 360 158 400 138 450 96 510 108 575 64 640 56 V230 H0Z', fill: '#0e1828', opacity: .62 }),
      s('path', { d: traco(0, 1), fill: 'none', stroke: '#fff', 'stroke-width': 4, 'stroke-dasharray': '2 11', 'stroke-linecap': 'round', opacity: .75 }), eu > .004 && s('path', { d: traco(0, eu), fill: 'none', stroke: cor, 'stroke-width': 7, 'stroke-linecap': 'round' }),
      c.ps.slice(0, -1).map((p, i) => { const [a, b] = pos(onde(i)); return s('g', null, s('circle', { cx: a, cy: b, r: i ? 9 : 13, fill: i ? '#0e1828' : '#fff', stroke: i ? '#fff' : cor, 'stroke-width': i ? 3 : 5 }), s('text', { x: a, y: b + 5, 'text-anchor': 'middle', 'font-size': i ? 0 : 14, 'font-weight': 700, fill: '#0e1828' }, '1')); }),
      s('g', { class: 'cm-ban' }, s('path', { d: `M${top[0]} ${top[1] + 4} V${top[1] - 44}`, stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }), s('path', { class: 'cm-pano', d: `M${top[0]} ${top[1] - 44} l-38 11 38 12z`, fill: cor })),
      s('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, s('g', { class: 'cm-eu' }, s('circle', { cy: -29, r: 7.5, fill: '#ffd9ae' }), s('path', { d: 'M-8 -2 C-9 -21 9 -21 8 -2Z', fill: cor }), s('path', { d: 'M-4 -2 V7 M4 -2 V7', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }))));
  }
  function tela(o) {
    const { h, bt, metas, sel, troca, tarefas, hoje, br, quandoE, abreT, ceu } = o, g = metas.find(x => x.id === sel) || metas[0], c = conta(g, tarefas(g), hoje), prox = tarefas(g).filter(t => !t.ok && t.d >= hoje).sort((a, b) => (a.d < b.d ? -1 : 1)).slice(0, 3), cor = '#f28c28';
    const falta = d => { const n = dn(d) - dn(hoje); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias'; };
    return h('section.cm', { id: 'caminho' }, h('h2', { 'data-s': 'Caminho' }, 'Para onde isso te leva'),
      h('div.filtro', { role: 'group', 'aria-label': 'Objetivo' }, metas.map(x => bt(x.c || x.n, () => troca(x.id), 'q', { id: 'cm' + x.id, 'aria-pressed': String(x === g), 'data-u': 'Caminho: ' + (x.c || 'objetivo') }))),
      h('div.cm-ceu', { style: ceu }, h('div.cm-tx', null, h('p', null, 'O objetivo'), h('h3', null, g.n)), serra(c, cor)),
      h('p.cm-st.' + c.st, { role: 'status' }, h('b', null, 'Próxima parada: ' + c.p.t + ', ' + br(c.p.d) + '. '), c.tot > 0 && pl(c.fez, 'atividade feita', 'atividades feitas') + ' de ' + c.tot + '. ', frase(c, br)),
      h('ol.cm-l', null,
        h('li.ja', null, h('b', null, 'Agora'), prox.length ? h('div', null, prox.map((t, i) => h('p', null, bt(t.t, () => abreT(t.id), 'lk tt', { id: 'cmt' + i, 'data-u': 'Abrir atividade' }), h('small', null, quandoE(t.d))))) : h('div', null, h('p', null, 'Nenhuma atividade no plano. Sem uma, este caminho não anda.'))),
        c.ps.map((p, i) => h('li' + (i === c.ps.length - 1 ? '.fim' : ''), null, h('b', null, br(p.d), h('small', null, falta(p.d))), h('div', null, h('p', null, p.t))))),
      g.por && h('p.cm-por', null, h('b', null, 'Por que importa: '), g.por));
  }
  // Dentro da atividade: a mesma ligação, do passo de agora até o objetivo
  function fio(o) {
    const { h, g, x, br, quandoE, hoje, tarefas } = o; if (!g) return null;
    const c = conta(g, tarefas(g), hoje), p = leva(g, x.d, hoje), i = c.ps.findIndex(y => y.d === p.d && y.t === p.t);
    return h('ol.cm-l.fio', { 'aria-label': 'Para onde esta atividade leva' }, h('li.ja', null, h('b', null, quandoE(x.d).replace(/^./, q => q.toUpperCase())), h('div', null, h('p', null, 'Esta atividade'))),
      h('li', null, h('b', null, br(p.d)), h('div', null, h('p', null, p.t), i === 0 && c.falta > 0 && h('small', null, c.falta === 1 ? 'Falta só 1 atividade até aqui.' : 'Faltam ' + c.falta + ' atividades até aqui.'))), p.k !== 'meta' && h('li', null, h('b', null, 'Meta'), h('div', null, h('p', null, g.mt || g.m))), h('li.fim', null, h('b', null, 'Objetivo'), h('div', null, h('p', null, g.n), g.por && h('small', null, g.por))));
  }
  const C = { paradas, conta, frase, leva, tela, fio };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralCaminho = C;
})(typeof window === 'undefined' ? globalThis : window);
