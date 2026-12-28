// Botões de assunto do calendário: um toque muda a tela toda (resumo, semanas, calendário, prazos e fila).
// Arquivo público e sem dado pessoal: os assuntos, os nomes e as palavras que os definem vêm do banco.
(function (raiz) {
  'use strict';
  const PAD = ['#2458b8', '#b04e00', '#0b706b', '#26734a', '#8f2440', '#6a3fa0', '#7d6100', '#35548a'];
  let chave = null, lista = [];
  // Sem assuntos no banco, valem as metas
  function assuntos(D) {
    if (chave === D) return lista; chave = D;
    const l = D.assuntos || (D.metas || []).map(g => ({ id: g.id, n: g.c || g.n, re: g.re, ks: g.ks }));
    lista = l.map((x, i) => { let r = null; try { r = x.re ? new RegExp(x.re, 'i') : null; } catch (e) { /* palavra mal escrita no banco: o assunto fica só com os marcados à mão */ } return { ...x, r, cor: /^#[0-9a-f]{6}$/i.test(x.cor || '') ? x.cor : PAD[i % PAD.length] }; }); return lista;
  }
  // x: { t, k, c, as }. O que ele marcou à mão vale mais do que a palavra.
  const ids = (D, x) => { const m = Array.isArray(x.as) && x.as.length ? x.as : null, l = m || assuntos(D).filter(a => (a.ks || []).includes(x.k) || (a.r && a.r.test(x.t || x.tt || ''))).map(a => a.id); return [...l, ...(x.c === 'fixo' ? ['_ag'] : []), ...(x.c === 'conc' ? ['_conc'] : [])]; };
  const passa = (D, sel, x) => !sel.size || ids(D, x).some(i => sel.has(i));
  const cor = (D, x) => { const i = ids(D, x)[0], a = assuntos(D).find(y => y.id === i); return a ? a.cor : '#6b7687'; };
  // Contas do resumo, com as listas já filtradas
  function conta(o, T, datas) {
    const vivas = T.filter(x => !x.livre), ate = vivas.filter(x => x.d <= o.hoje), feitas = vivas.filter(x => o.ok(x.id)), abertas = vivas.filter(x => !o.fora(x.id) && x.d >= o.hoje);
    return { feitas: ate.filter(x => o.ok(x.id)).length, ate: ate.length, atras: vivas.filter(x => x.d < o.hoje && !o.fora(x.id)), abertas: abertas.length, min: abertas.reduce((a, x) => a + (x.min || 0), 0), todas: feitas.length, prox: datas.filter(x => x.d >= o.hoje).sort((a, b) => (a.d < b.d ? -1 : 1))[0] };
  }
  function tela(o, sel, T, datas, S) {
    const { h, bt, D, M, hoje, soma, dt, br, dura, muda, cel } = o, A = assuntos(D), s = raiz.CentralCenas.s, extra = [['_ag', 'Compromissos', '#0e1828'], ...((D.concursos || []).length ? [['_conc', 'Concursos', '#6a3fa0']] : [])], B = [...A.map(a => [a.id, a.n, a.cor]), ...extra];
    const n = {}; o.tudo().forEach(x => ids(D, x).forEach(i => { n[i] = (n[i] || 0) + 1; }));
    const liga = (i, mais) => muda(() => { const so = sel.has(i) && sel.size === 1; if (S.junta || mais) sel.has(i) ? sel.delete(i) : sel.add(i); else { sel.clear(); if (!so) sel.add(i); } });
    const botoes = h('div.asb', { role: 'group', 'aria-label': 'Filtrar por assunto. Dá para escolher mais de um.' }, B.map(([i, nome, c]) => h('button.as1', { type: 'button', id: 'as' + i, style: '--ac:' + c, 'aria-pressed': String(sel.has(i)), 'data-u': 'Filtro de assunto', click: e => liga(i, e.ctrlKey || e.metaKey) }, nome, h('small', null, String(n[i] || 0)))), sel.size > 0 && bt(S.junta ? 'Juntando assuntos' : 'Juntar com outro', () => muda(() => { S.junta = !S.junta; }), 'lk', { id: 'asJ', 'aria-pressed': String(!!S.junta), 'data-u': 'Juntar assuntos' }));
    // No celular os assuntos correm para o lado: o escolhido fica sempre à vista
    if (cel && sel.size) requestAnimationFrame(() => { const a = document.getElementById('as' + [...sel].pop()); if (a) a.parentElement.scrollLeft = a.offsetLeft - 16; });
    if (!sel.size && S.modo !== 'ano') return { botoes };
    const c = conta(o, T, datas), p = c.ate ? c.feitas / c.ate : 0, um = sel.size === 1 && A.find(a => sel.has(a.id)), nomes = B.filter(b => sel.has(b[0])).map(b => b[1]).join(' + '), k = um ? um.cor : '#1c2f56';
    const nada = !T.length && !datas.length;
    // Semanas: uma barra por semana, altura pelo tempo planejado. Tocar leva para aquela semana.
    const seg = d => soma(d, -((dt(d).getDay() + 6) % 7)), s0 = seg(hoje), qs = cel ? [-2, 6] : [-3, 10], W = []; for (let i = qs[0]; i < qs[1]; i++) { const a = soma(s0, i * 7), b = soma(a, 6), l = T.filter(x => !x.livre && x.d >= a && x.d <= b), f = l.filter(x => o.ok(x.id)); W.push({ a, m: l.reduce((q, x) => q + (x.min || 15), 0), f: f.reduce((q, x) => q + (x.min || 15), 0), n: l.length, nf: f.length }); }
    const mx = Math.max(60, ...W.map(x => x.m)), sg = seg(S.sel);
    const barras = h('div.asw', null, W.map(x => h('button' + (x.a === sg ? '.on' : ''), { type: 'button', id: 'aw' + x.a, 'data-u': 'Semana do filtro', 'aria-label': 'Semana de ' + br(x.a) + ': ' + x.n + ' no plano, ' + x.nf + ' feitas', 'aria-pressed': String(x.a === sg), click: () => muda(() => { S.sel = x.a === s0 ? hoje : x.a; if (S.modo !== 'semana' && S.modo !== 'mes') S.modo = 'semana'; }) }, h('i', { style: '--h:' + x.m / mx }, h('b', { style: '--f:' + (x.m ? x.f / x.m : 0) })), h('small', null, x.a === s0 ? 'agora' : br(x.a)))));
    // Painel: um bloco de cor por medida, um número grande e no máximo uma ação em cada
    const bloco = (cl, nome, num, txt, ...r) => h('article.pb1.' + cl, null, h('h3', null, nome), h('p.pbn', null, num), txt && h('p', null, txt), ...r);
    const regua = l => h('div.reg', { 'aria-hidden': 'true' }, l.map(x => h('i' + (x ? '.' + x : ''))));
    const dias = c.prox ? Math.round((dt(c.prox.d) - dt(hoje)) / 864e5) : 0, vis = T.filter(x => !x.livre).slice(0, 60);
    const CM = raiz.CentralMundo, d28 = Array.from({ length: 28 }, (_, i) => soma(hoje, i - 27));
    // Cuidados do dia: as mesmas respostas do mapa do Hoje, marcadas daqui com um toque
    const cuida = (k, nome) => { const a = CM.AREAS.find(y => y.k === k), v = d28.map(d => CM.estado(k, d, M, o.A || {})), hj = CM.valor(M['gd_' + hoje], a), poe = q => o.salva('gd_' + hoje, CM.novo(M['gd_' + hoje], k, hj === q ? null : q, hoje));
      return bloco(k, nome, String(v.filter(x => x === 'v').length), 'dias bons nos últimos 28', regua(v), h('div.pba', { role: 'group', 'aria-label': a.p }, h('span', null, a.p), bt('Sim', () => poe(1), 'q', { id: 'pb1' + k, 'aria-pressed': String(hj === 1) }), bt('Não', () => poe(0), 'q', { id: 'pb0' + k, 'aria-pressed': String(hj === 0) }))); };
    const sono = () => { const v = d28.slice(-14).map(d => (M['sa_' + d] || {}).sono || 0), n = v.filter(Boolean), hj = (M['sa_' + hoje] || {}).sono, me = n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0;
      return bloco('sono', 'Sono', me ? me.toFixed(1).replace('.', ',').replace(',0', '') + ' h' : 'Sem registro', me ? 'média de ' + n.length + (n.length === 1 ? ' noite' : ' noites') : 'Toque quantas horas você dormiu.', h('div.son', { 'aria-hidden': 'true' }, v.map(x => h('i', { style: '--h:' + Math.min(1, x / 10), class: x && x < 7 ? 'pou' : null }))), h('div.pba', { role: 'group', 'aria-label': 'Quantas horas dormi esta noite' }, [5, 6, 7, 8, 9].map(x => bt(String(x), () => o.salva('sa_' + hoje, { ...(M['sa_' + hoje] || {}), sono: hj === x ? null : x, at: hoje }), 'q', { id: 'so' + x, 'aria-label': x + ' horas', 'aria-pressed': String(hj === x) })))); };
    const sd = um && um.painel === 'saude' && CM, extra2 = sd ? [cuida('corpo', 'Corpo'), cuida('comida', 'Comida'), sono(), h('a.b', { href: 'https://bodyos-saude.vercel.app/', target: '_blank', rel: 'noopener', id: 'asB' }, 'Abrir o BodyOS: exames, arquivos e alimentação')] : um && um.area && CM ? [cuida(um.area, (CM.AREAS.find(a => a.k === um.area) || {}).n)] : [];
    return { botoes, painel: h('section.asp' + (S.anima ? '.troca' : ''), { style: '--ac:' + k, 'aria-label': 'Painel de ' + (nomes || 'tudo') }, sel.size > 0 && h('h2', null, nomes),
      h('div.pbs' + (extra2.length ? '.com' : ''), null, nada ? bloco('p1', 'Plano', 'Vazio', (um && um.vazio) || 'Nada marcado neste assunto. Ponha a primeira atividade em um dia do calendário: ela já entra aqui.')
        : T.length > 0 && bloco('p1', 'Feitas até hoje', c.ate ? c.feitas + ' de ' + c.ate : 'Começando', vis.length < T.length ? null : 'Cada traço é uma atividade do plano.', regua(vis.map(x => (o.ok(x.id) ? 'v' : x.d < hoje && !o.fora(x.id) ? 'r' : ''))), c.atras.length > 0 && bt(c.atras.length === 1 ? 'Resolver 1 atrasada' : 'Resolver ' + c.atras.length + ' atrasadas', () => muda(() => { S.modo = 'fila'; }), '', { id: 'asA' })),
        c.prox && bloco('p2', 'Próxima data', dias === 0 ? 'Hoje' : dias + (dias === 1 ? ' dia' : ' dias'), c.prox.t + ', ' + br(c.prox.d), bt('Ver no calendário', () => muda(() => { S.sel = c.prox.d; if (S.modo === 'ano' || S.modo === 'fila') S.modo = 'semana'; }), 'q', { id: 'asD' })),
        T.length > 0 && bloco('p3', 'Pela frente', c.min ? dura(c.min) : String(c.abertas), c.abertas + (c.abertas === 1 ? ' atividade. ' : ' atividades. ') + 'Toque em uma semana para abrir.', barras), extra2)) };
  }
  const C = { assuntos, ids, passa, cor, conta, tela };
  if (typeof module === 'object' && module.exports) module.exports = C; else raiz.CentralAssuntos = C;
})(typeof window === 'undefined' ? globalThis : window);
