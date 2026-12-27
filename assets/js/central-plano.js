// Tela da atividade: por que fazer, passo a passo, link, como saber que terminou, e editar, mover ou tirar.
// Também a escada objetivo, meta e atividade. Arquivo público e sem nenhum dado: tudo vem do banco.
(function () {
  'use strict';
  const CT = window.CentralTarefas;
  // Os três níveis, do mais longe ao mais perto. l = [[nível, o que é, texto]]
  const escada = (h, l) => h('ol.niveis', null, l.map(([n, q, t], i) => h('li.nv' + i, null, h('b', null, n), q && h('small', null, q), h('span', null, t))));
  function tela(o) {
    const { h, bt, det, x, M, salva, marca, ok, url, copia, hoje, soma, quandoE, metas, g, dura } = o, id = x.id, gi = CT.guia(o.D, x) || {}, ps = gi.ps || [], fs = ((M['pp_' + id] || {}).f || []), feito = ok(id), pode = !x.treino && !x.livre;
    const muda = v => (x.nova ? salva('tn_' + id.slice(2), { ...M['tn_' + id.slice(2)], ...v, at: hoje }) : salva('ed_' + id, { ...M['ed_' + id], ...v, at: hoje }));
    const links = (gi.li || []).concat(x.u && /^https/.test(x.u) ? [['o treino', x.u]] : []), aqui = x.nova && x.u;
    const mc = gi.fim || (ps.length ? 'Você passou por todos os passos.' : 'Você consegue dizer em uma frase o que mudou depois de fazer.');
    return [bt('Voltar', o.volta, 'lk', { id: 'tVolta' }),
      h('h1', { 'data-s': 'Título da atividade' }, x.tt), h('p.g', null, [quandoE(x.d).replace(/^./, c => c.toUpperCase()), x.min && dura(x.min), x.ed && x.de !== x.d && 'era para ' + quandoE(x.de)].filter(Boolean).join('. ') + '.'),
      feito && h('p.okk', null, h('b', null, 'Feita.'), ' ', bt('Desfazer', () => marca(id, false), 'lk', { id: 'tDz' })),
      h('div.row', null, aqui && h('a.b', { href: aqui, 'data-u': 'Abrir treino em voz alta' }, 'Abrir o treino'), gi.sql && bt('Abrir os exercícios (' + window.CentralSQL.feitos(M, gi.sql) + ' de ' + gi.sql.length + ')', () => o.sql(gi.sql), '', { id: 'tSql' }), gi.lab && bt('Abrir o treino: ' + window.CentralLab.nome(gi.lab[0]), () => o.lab(gi.lab), '', { id: 'tLab' }), gi.ir && bt(gi.ir[1], () => o.vai(gi.ir[0]), '', { id: 'tIr' }),
        links.map(([n, u], i) => h('a.b' + (i || gi.sql || gi.ir || gi.lab ? '.q' : ''), { href: url(u), target: '_blank', rel: 'noopener', 'data-u': 'Abrir link da atividade' }, 'Abrir ' + n)), !feito && bt('Já fiz', () => marca(id, true), 'q', { id: 'tOk' }), bt('Não entendi, me explique', () => window.CentralIA.pergunta('Não entendi esta atividade: "' + x.tt + '". Me explique do zero, com um exemplo pequeno, e diga o primeiro passo.'), 'lk', { id: 'tIa' })),
      h('h2', { 'data-s': 'Para onde leva' }, 'Para onde isso te leva'), gi.pq && h('p', null, gi.pq), g ? window.CentralCaminho.fio({ h, g, x, br: o.br, quandoE, hoje, tarefas: o.tarefas }) : !gi.pq && h('p', null, 'Ela não puxa uma meta. Se for descanso, cuidado ou pendência, está certo. Se não for, veja se precisa mesmo ser feita.'),
      ps.length > 0 && [h('h2', null, 'Passo a passo'), h('p.g', null, 'Marque cada um. Se parar no meio, você volta de onde estava.'), h('div.pps', null, ps.map((t, i) => h('label.t' + (i === ps.findIndex((_, j) => !fs.includes(j)) && !feito ? '.vez' : ''), null, h('input', { type: 'checkbox', id: 'pp' + i, checked: feito || fs.includes(i), disabled: feito, click: () => salva('pp_' + id, { f: fs.includes(i) ? fs.filter(y => y !== i) : [...fs, i], at: hoje }) }), h('span', null, h('b.npp', null, String(i + 1)), t))))],
      gi.tx && [h('h2', null, 'Texto pronto para copiar'), h('pre', null, gi.tx), bt('Copiar', e => copia(e.currentTarget, gi.tx, 'Copiado'), 'q')],
      !ps.length && !x.treino && !aqui && h('div.vazio', null, h('p', null, 'Esta atividade ainda não tem passo a passo. Toque em "Não entendi, me explique" para ver por onde começar.')),
      h('h2', null, 'Terminou quando'), h('p', null, mc),
      pode && det('tEd', 'Mudar esta atividade', h('form', { id: 'fedt' }, h('p', null, h('label', { for: 'etT' }, 'O que fazer'), h('textarea', { id: 'etT', rows: 2, maxlength: 200 }, x.tt)),
        h('div.duo', null, h('p', null, h('label', { for: 'etM' }, 'Minutos'), h('input', { type: 'text', id: 'etM', inputmode: 'numeric', maxlength: 3, value: x.min || '' })), h('p', null, h('label', { for: 'etD' }, 'Dia'), h('input', { type: 'date', id: 'etD', value: x.d })), x.nova && h('p', null, h('label', { for: 'etG' }, 'Meta'), h('select', { id: 'etG' }, h('option', { value: '' }, 'Nenhuma'), metas.map(y => h('option', { value: y.id, selected: y.id === x.g }, y.n)))), window.CentralAssuntos && h('p', null, h('label', { for: 'etS' }, 'Assunto no calendário'), h('select', { id: 'etS' }, h('option', { value: '' }, 'Pelo texto'), window.CentralAssuntos.assuntos(o.D).map(y => h('option', { value: y.id, selected: (x.as || [])[0] === y.id }, y.n))))),
        h('div.row', null, h('button', null, 'Salvar mudança'), bt('Passar para ' + quandoE(o.prox), () => { muda({ d: o.prox }); o.volta(); }, 'q', { id: 'etA', 'data-u': 'Passar para outro dia' }), x.d !== hoje && bt('Trazer para hoje', () => muda({ d: hoje }), 'q', { id: 'etH' }), bt('Tirar do plano', () => { muda({ del: true }); o.volta(); }, 'lk', { id: 'etX' }), x.ed && bt('Voltar ao original', () => salva('ed_' + id, { at: hoje }), 'lk', { id: 'etO' }))),
        h('p.g', null, 'O que você tira fica guardado em Progresso, Semana e ajustes, e dá para trazer de volta.'))];
  }
  // Os seis lugares do mapa em lista: o que está marcado, de onde veio, e trocar ou limpar
  function lugares(o) {
    const { h, bt, CM, M, A, d, hoje, br, salva, muda } = o, g = M['gd_' + d] || {};
    const poe = (k, v) => salva('gd_' + d, CM.novo(g, k, v, d)), tem = CM.AREAS.some(a => CM.valor(g, a) != null);
    return h('div.lugs', null, h('div.row.entre', null, h('b', null, d === hoje ? 'Hoje' : br(d)), h('div.row', null, bt('Dia anterior', () => muda(1), 'lk', { id: 'lgA', disabled: o.atras >= 13 }), d !== hoje && bt('Dia seguinte', () => muda(-1), 'lk', { id: 'lgP' }))),
      CM.AREAS.map(a => { const v = CM.valor(g, a), e = CM.estado(a.k, d, M, A), so = v == null && e === 'v';
        return h('div.lgr', null, h('div', null, h('b', null, a.n), h('small', null, so ? 'Contou sozinho: você treinou neste dia.' : a.p)), h('div.lgb', { role: 'group', 'aria-label': a.n }, bt('Sim', () => poe(a.k, 1), 'q', { id: 'ls' + a.k, 'aria-pressed': String(v === 1), 'data-u': 'Mapa: sim' }), bt('Não deu', () => poe(a.k, 0), 'q', { id: 'ln' + a.k, 'aria-pressed': String(v === 0), 'data-u': 'Mapa: não deu' }), bt('Limpar', () => poe(a.k, null), 'lk', { id: 'll' + a.k, disabled: v == null, 'aria-label': 'Limpar: ' + a.n }))); }),
      tem && h('p', null, bt('Limpar tudo ' + (d === hoje ? 'de hoje' : 'deste dia'), () => salva('gd_' + d, { ok: false, at: d }), 'lk', { id: 'lgX' })));
  }
  window.CentralPlano = { tela, escada, lugares };
})();
