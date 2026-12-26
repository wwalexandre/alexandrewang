// Calendário da Central: ano, mês e semana, com compromissos, passos do plano e chegada das metas.
// Arquivo público e sem nenhum dado: tudo vem do banco, pela Central.
(function () {
  'use strict';
  const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], TRI = ['03-31', '06-30', '09-30', '12-31'];
  const S = { sel: '', modo: '', vira: 0, anima: 0 }, AS = new Set();
  // Chegadas: datas marcadas em cada meta, o fim de cada trimestre e as datas do plano, sem repetir o mesmo assunto no mesmo dia
  function chegadas(D) {
    const o = [], N = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), pal = t => N(t).split(/[^a-z0-9]+/).filter(x => x.length > 1 && !/^(n[ao]|d[aeo]|em|um|os|as|ao|dia|primeir[ao]|inicio|entrevista|prova)$/.test(x));
    D.metas.forEach(g => { (g.prazo || []).forEach(p => o.push({ d: p[0], t: p[1], g: g.id })); (g.q || []).forEach((t, i) => o.push({ d: '2027-' + TRI[i], t, g: g.id, tri: i + 1 })); });
    (D.marcos || []).forEach(m => { if (!o.some(x => x.d === m[0] && !x.tri && pal(x.t).some(p => pal(m[1]).includes(p)))) o.push({ d: m[0], t: m[1], g: '' }); });
    return o.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  }
  const LEG = [['fixo', 'Compromisso'], ['plano', 'Atividade'], ['cheg', 'Prazo da meta'], ['conc', 'Concurso'], ['feito', 'Feito']];
  // Datas dos concursos: sem resposta, só o último dia para decidir; com "vou fazer", todas; com "não vou", nenhuma
  const datasConc = (D, M) => (D.concursos || []).flatMap(c => { const v = (M['cc_' + c.id] || {}).v; return v === 'nao' ? [] : [v === 'sim' && c.abre && [c.abre, 'Abre a inscrição'], c.fecha && [c.fecha, 'Último dia de inscrição'], v === 'sim' && c.pagar && c.pagar !== c.fecha && [c.pagar, 'Último dia para pagar'], v === 'sim' && c.prova && [c.prova, 'Prova']].filter(Boolean).map(x => ({ d: x[0], t: x[1] + ': ' + c.n, c: 'conc' })); });
  // As três da semana: enquanto ele não mexer, saem do plano, uma por meta. Depois vale a lista dele.
  function tres(o, seg) {
    const g = o.M['tw_' + seg]; if (g && g.l) return g.l;
    const fim = o.soma(seg, 6), l = o.todas().filter(x => x.d >= seg && x.d <= fim && !x.livre), v = new Set(), r = [];
    l.forEach(x => { const m = o.metaId(x); if (m && r.length < 3 && !v.has(m)) { v.add(m); r.push({ id: x.id }); } });
    l.forEach(x => { if (r.length < 3 && !r.some(y => y.id === x.id)) r.push({ id: x.id }); }); return r;
  }
  const poeTres = (o, seg, t) => o.salva('tw_' + seg, { l: [...tres(o, seg), { t, ok: false }].slice(-5), at: o.hoje });
  // O ano em quadradinhos: um por dia. No celular os meses ficam em colunas, para caber o dedo.
  function quadros(o) {
    const { h, hoje, dt, iso } = o, s = window.CentralCenas.s, cel = o.cel, n = {}, pz = {}, tm = {}, W0 = cel ? 26 : 23, H0 = cel ? 17 : 23, mg = cel ? 26 : 46, tp = cel ? 22 : 6;
    o.todas().forEach(x => { if (o.ok(x.id)) n[x.d] = (n[x.d] || 0) + 1; else if (o.datas && !x.livre) tm[x.d] = 1; }); (o.datas || chegadas(o.D)).forEach(x => { if (!x.tri) pz[x.d] = x.t; });
    const ms = Array.from({ length: 12 }, (_, i) => '2027-' + String(i + 1).padStart(2, '0')), g = []; let feitos = 0, cheios = 0;
    ms.forEach((m, a) => { g.push(cel ? s('text', { x: mg + a * W0 + W0 / 2 - 1, y: 14, class: 'qm' }, MES[a][0]) : s('text', { x: mg - 8, y: tp + a * H0 + 16, class: 'qm fim' }, MES[a].slice(0, 3)));
      const ult = new Date(2027, a + 1, 0).getDate(); for (let d = 1; d <= ult; d++) { const k = m + '-' + String(d).padStart(2, '0'), q = n[k] || (o.ativo(k) ? 1 : 0); if (q) { feitos += q; cheios++; } g.push(s('rect', { x: mg + (cel ? a : d - 1) * W0, y: tp + (cel ? d - 1 : a) * H0, width: W0 - 3, height: H0 - 3, rx: 3, 'data-d': k, class: 'q' + Math.min(3, q) + (pz[k] ? ' pz' : '') + (tm[k] ? ' tm' : '') + (o.tipo(k) ? ' fo' : '') + (k === hoje ? ' hj' : '') + (k < hoje ? ' ps' : '') }, s('title', {}, o.br(k) + (pz[k] ? ': ' + pz[k] : '') + (q ? ', ' + q + (q === 1 ? ' feita' : ' feitas') : '')))); } });
    if (cel) [1, 10, 20, 31].forEach(d => g.push(s('text', { x: mg - 6, y: tp + d * H0 - 5, class: 'qm fim' }, d)));
    const L = cel ? [mg + 12 * W0, tp + 31 * H0] : [mg + 31 * W0, tp + 12 * H0], svg = s('svg', { viewBox: '0 0 ' + L[0] + ' ' + L[1], class: 'qds', role: 'img', 'aria-label': 'O ano de 2027 em quadradinhos: ' + cheios + ' dias com algo feito e ' + Object.keys(pz).length + ' datas marcadas. A lista está logo abaixo, na aba Calendário.' }, g);
    svg.addEventListener('click', e => { const d = e.target.getAttribute && e.target.getAttribute('data-d'); if (d) o.vaiDia(d); });
    const falta = Math.round((dt('2027-01-01') - dt(hoje)) / 864e5);
    return h('div.qdx', null, svg, h('p.cleg', null, [['q1', '1 feita'], ['q2', '2'], ['q3', '3 ou mais'], ['pz', 'Data marcada'], ['fo', 'Folga ou viagem'], ...(o.datas ? [['tm', 'Planejado neste filtro']] : [])].map(x => h('span', null, h('i.' + x[0], { 'aria-hidden': 'true' }), x[1]))), h('p', null, falta > 0 ? 'Começa a encher em ' + falta + (falta === 1 ? ' dia.' : ' dias.') + ' Toque em um dia para abrir.' : cheios + (cheios === 1 ? ' dia' : ' dias') + ' com algo feito. Toque em um dia para abrir.'));
  }
  // Arrastar com o mouse, pegando em qualquer ponto do cartão. No celular, mudar de dia continua dentro da atividade.
  function arrasta(e, o) {
    const li = e.target.closest('li.mv'); if (!li || e.button || e.pointerType === 'touch' || e.target.closest('input')) return;
    const x0 = e.clientX, y0 = e.clientY, y1 = scrollY; let vai = false, alvo = null;
    const larga = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', solta); document.removeEventListener('pointercancel', larga); document.removeEventListener('keydown', tecla); li.classList.remove('indo'); li.style.transform = ''; document.body.classList.remove('arrastando'); if (alvo) alvo.classList.remove('alvo'); };
    const move = m => { const dx = m.clientX - x0, dy = m.clientY - y0; if (!vai && Math.hypot(dx, dy) < 6) return; if (!vai) { vai = true; li.classList.add('indo'); document.body.classList.add('arrastando'); } m.preventDefault(); li.style.transform = 'translate(' + dx + 'px,' + (dy + scrollY - y1) + 'px)'; const c = document.elementFromPoint(m.clientX, m.clientY), n = c && c.closest('.pcd[data-solta]'); if (n !== alvo) { if (alvo) alvo.classList.remove('alvo'); alvo = n; if (n) n.classList.add('alvo'); } };
    const solta = () => { const d = alvo && alvo.dataset.dia, x = o.todas().find(y => y.id === li.dataset.mv); larga(); if (!vai) return; addEventListener('click', q => { q.stopPropagation(); q.preventDefault(); }, { capture: true, once: true }); setTimeout(() => { if (d && x && x.d !== d) o.move(x, d); }, 0); };
    const tecla = k => { if (k.key === 'Escape') { vai = false; larga(); } };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', larga); document.addEventListener('keydown', tecla);
  }
  function tela(o) {
    const { h, bt, D, M, hoje, soma, dt, iso, br, dura, desenha, cel } = o, W = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], WL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'], dif = d => Math.round((dt(d) - dt(hoje)) / 864e5);
    if (!S.sel) S.sel = hoje; if (!S.modo) S.modo = 'semana';
    const muda = f => { f(); desenha(); }, CX = window.CentralAssuntos, so = AS.size > 0, P = x => CX.passa(D, AS, x), C0 = chegadas(D), Q0 = datasConc(D, M), T0 = o.todas(), C = C0.filter(P), T = T0.filter(P), Q = Q0.filter(P);
    const filtra = f => { S.anima = 1; f(); desenha(); S.anima = 0; }, AG0 = d => o.agenda(d).map(e => ({ ...e, c: 'fixo' })).filter(P);
    const sel = dt(S.sel), seg = d => soma(d, -((dt(d).getDay() + 6) % 7)), hm = x => +x.slice(0, 2) + 'h' + (x.slice(3) === '00' ? '' : x.slice(3)), nomeDia = d => (dif(d) === 0 ? 'Hoje, ' : dif(d) === 1 ? 'Amanhã, ' : '') + (Math.abs(dif(d)) < 2 && dif(d) >= 0 ? WL[dt(d).getDay()].toLowerCase() : WL[dt(d).getDay()]) + ' ' + br(d);
    // O prazo some do dia quando a agenda já mostra o mesmo compromisso com hora
    const jaTem = x => o.agenda(x.d).some(e => new RegExp('\\b' + (e.t.match(/^[^\s:,]+/) || ['-'])[0].replace(/[^\wÀ-ÿ]/g, '') + '\\b', 'i').test(x.t));
    const doDia = d => [...C.filter(x => x.d === d && (so || x.tri || !jaTem(x))).map(x => ({ t: x.t, c: 'cheg', tri: x.tri })), ...Q.filter(x => x.d === d), ...(AG0(d).filter(e => !(D.concursos || []).some(c => c.fecha === e.d && e.t.startsWith(c.n.split(',')[0]))).map(e => ({ t: e.t, c: 'fixo', h: e.dia || e.d < d ? '' : e.h, a: e.dia || e.f > d ? '' : e.a })).sort((x, y) => (x.h < y.h ? -1 : 1))), ...T.filter(x => x.d === d).map(x => ({ t: x.tt, c: o.ok(x.id) ? 'feito' : 'plano', x }))];
    const pts = l => h('span.pts', { 'aria-hidden': 'true' }, l.slice(0, 4).map(x => h('i.' + x.c)));
    const rot = (d, l, tp) => WL[dt(d).getDay()] + ' ' + br(d) + (tp ? ', ' + tp.n : '') + (l.length ? ': ' + l.map(x => (x.h ? hm(x.h) + ' ' : '') + x.t).join('; ') : ', livre');
    const cela = d => { const l = doDia(d), fora = S.modo === 'mes' && dt(d).getMonth() !== sel.getMonth(), tp = o.tipo(d), max = S.modo === 'semana' ? 8 : 3;
      return h('button.cd' + (fora ? '.fora' : '') + (d === hoje ? '.hoje' : '') + (tp ? '.folga' : ''), { type: 'button', id: 'cd' + d, 'data-u': 'Dia do calendário', 'aria-pressed': String(d === S.sel), 'aria-label': rot(d, l, tp), click: () => muda(() => { S.sel = d; }) },
        h('b', null, S.modo === 'semana' ? h('small', null, W[dt(d).getDay()] + ' ') : null, String(+d.slice(8)), o.ativo(d) && h('em.selo', { 'aria-hidden': 'true' }, '\u2713')), cel ? pts(l) : h('span', null, l.slice(0, max).map(x => h('i.' + x.c, null, (x.h ? hm(x.h) + ' ' : '') + x.t)), l.length > max && h('em', null, '+' + (l.length - max)))); };
    const giro = S.vira ? '.vira' + (S.vira > 0 ? '1' : '0') : ''; S.vira = 0;
    const grade = () => { const ini = seg(S.modo === 'semana' ? S.sel : S.sel.slice(0, 8) + '01'), ult = iso(new Date(sel.getFullYear(), sel.getMonth() + 1, 0)), l = [];
      for (let d = ini; S.modo === 'semana' ? l.length < 7 : d <= ult || l.length % 7; d = soma(d, 1)) l.push(d);
      return h('div.cg.' + S.modo + giro, null, S.modo === 'mes' && [1, 2, 3, 4, 5, 6, 0].map(i => h('span.cw', { 'aria-hidden': 'true' }, cel ? W[i][0].toUpperCase() : W[i])), l.map(cela)); };
    // Um dia em lista: a hora à esquerda, o que é à direita
    const linhas = d => { const l = doDia(d), tp = o.tipo(d); return [tp && h('p.pl-f', null, h('b', null, tp.n), '. Sem cobrança de estudo.'), l.length ? h('ul.pl-l', null, l.map(x => h('li.' + x.c, null, h('span.pl-h', null, x.c === 'fixo' ? (x.h ? [h('b', null, hm(x.h)), x.a && h('small', null, 'até ' + hm(x.a))] : h('b', null, 'dia todo')) : x.c === 'cheg' ? h('small', null, x.tri ? 'até aqui' : 'prazo') : x.c === 'conc' ? h('small', null, 'concurso') : h('small', null, x.x.min ? dura(x.x.min) : '')), x.x ? o.tkt(x.x, '') : h('span.pl-t', null, x.t)))) : !tp && h('p.g', null, 'Livre.')]; };
    const novo = () => S.sel >= hoje && h('form', { id: 'fcal' }, h('label', { for: 'ncT' }, 'Pôr uma atividade ' + (S.sel === hoje ? 'hoje' : 'em ' + br(S.sel))), h('div.l', null, h('input', { type: 'text', id: 'ncT', maxlength: 160, autocomplete: 'off', placeholder: 'O que fazer' }), h('button', null, 'Pôr')));
    const painel = () => h('section.cdia', null, h('h2', null, nomeDia(S.sel)), linhas(S.sel), novo());
    // Celular, semana: a fita de sete dias em cima e a lista embaixo, a partir do dia escolhido
    const fita = () => { const s = seg(S.sel), ds = [0, 1, 2, 3, 4, 5, 6].map(i => soma(s, i)); return [h('div.pl-fita' + giro, null, ds.map(d => { const l = doDia(d), tp = o.tipo(d); return h('button' + (d === hoje ? '.hoje' : '') + (tp ? '.folga' : ''), { type: 'button', id: 'cd' + d, 'data-u': 'Dia do calendário', 'aria-pressed': String(d === S.sel), 'aria-label': rot(d, l, tp), click: () => muda(() => { S.sel = d; }) }, h('small', null, W[dt(d).getDay()]), h('b', null, String(+d.slice(8))), pts(l)); })),
      ds.filter(d => d >= S.sel).map((d, i) => h('section.cdia', null, h('h2', null, nomeDia(d)), linhas(d), !i && novo())), bt('Ver a semana seguinte', () => anda(1), 'q', { id: 'cS' })]; };
    const seg0 = seg(S.sel), dias7 = [0, 1, 2, 3, 4, 5, 6].map(i => soma(seg0, i));
    const cartao3 = () => { const l = tres(o, seg0), poe = q => o.salva('tw_' + seg0, { l: q, at: hoje }), todas = o.todas();
      return h('section.p3', null, h('h3', null, 'As três da semana'), h('p', null, 'Se só isto acontecer, a semana valeu.'), l.map((x, i) => { const t = x.id && todas.find(y => y.id === x.id); if (x.id && !t) return null; const fz = t ? o.ok(t.id) : x.ok;
        return h('div.p3l' + (fz ? '.fz' : ''), null, t ? o.tkt(t, '') : h('label.tl', null, h('input', { type: 'checkbox', id: 'tw' + i, checked: x.ok, click: () => poe(l.map((y, j) => (j === i ? { ...y, ok: !y.ok } : y))) }), h('span', null, x.t)), bt('\u00d7', () => poe(l.filter((_, j) => j !== i)), 'lk', { id: 'twx' + i, 'aria-label': 'Tirar das três: ' + (t ? t.tt : x.t) })); }),
        l.length < 3 && h('form.l', { id: 'ftw_' + seg0 }, h('input', { type: 'text', id: 'ntw', maxlength: 120, autocomplete: 'off', placeholder: 'Outra prioridade', 'aria-label': 'Outra prioridade da semana' }), h('button', { 'aria-label': 'Pôr nas três' }, '+'))); };
    // Com filtro, o primeiro cartão diz o que ficou escondido, para o calendário não parecer vazio
    const escondido = () => { const n = dias7.reduce((a, d) => a + T0.filter(x => x.d === d && !P(x)).length + o.agenda(d).filter(e => !P({ ...e, c: 'fixo' })).length, 0); return h('section.p3', null, h('h3', null, n ? 'Mais ' + n + ' fora do filtro' : 'Nada escondido'), h('p', null, n ? 'Continuam no plano desta semana.' : 'A semana inteira cabe neste filtro.'), n > 0 && bt('Ver tudo', () => filtra(() => AS.clear()), 'q', { id: 'asT' })); };
    // Computador, semana: oito cartões, um para as três e um por dia, com caixa de marcar e campo para pôr mais
    const planner = () => { const tds = dias7.flatMap(d => doDia(d).filter(x => x.x)), fz = tds.filter(x => x.c === 'feito').length;
      return h('div', null, h('p.pcn', null, h('b', null, tds.length + (tds.length === 1 ? ' atividade' : ' atividades')), ' no plano, ', h('b', null, String(fz)), fz === 1 ? ' feita' : ' feitas'), h('div.pcs' + giro + (S.anima ? '.troca' : ''), null, so ? escondido() : cartao3(), dias7.map(d => { const l = doDia(d), tp = o.tipo(d);
        const cx = h('section.pcd' + (d === hoje ? '.hoje' : '') + (d < hoje ? '.foi' : '') + (tp ? '.folga' : ''), null, h('h3', { 'aria-label': nomeDia(d) }, h('span', null, WL[dt(d).getDay()]), h('b', null, String(+d.slice(8)))), tp && h('p.g', null, tp.n), h('ul', null, l.map(x => h('li.' + x.c + (x.x && !o.ok(x.x.id) ? '.mv' : ''), { style: x.x ? '--gc:' + CX.cor(D, x.x) : null, 'data-mv': x.x ? x.x.id : null }, x.x ? o.tkt(x.x, x.x.min ? dura(x.x.min) : '') : h('span', null, x.h && h('b', null, hm(x.h) + ' '), x.t)))), !l.length && !tp && h('p.g', null, 'Livre'),
          d >= hoje && h('form.l', { id: 'fcd_' + d }, h('input', { type: 'text', id: 'nd' + d, maxlength: 160, autocomplete: 'off', placeholder: 'Pôr', 'aria-label': 'Pôr uma atividade em ' + br(d) }), h('button', { 'aria-label': 'Pôr em ' + br(d) }, '+')));
        cx.dataset.dia = d; if (d >= hoje) cx.dataset.solta = '1'; cx.addEventListener('pointerdown', e => arrasta(e, o));
        return cx; })), h('p.pcl', null, h('span', null, 'A cor da borda é a do primeiro assunto. Arraste uma atividade para outro dia. Fica salvo na hora.'))); };
    const ano = () => { const l = []; for (let d = hoje.slice(0, 8) + '01'; d <= '2027-12-01'; d = iso(new Date(dt(d).getFullYear(), dt(d).getMonth() + 1, 1))) l.push(d);
      return h('div', null, quadros({ ...o, ...(so ? { todas: () => T, datas: C, ativo: () => false } : {}), vaiDia: d => muda(() => { S.modo = 'mes'; S.sel = d; }) }), h('div.can', null, l.map(d => { const m = d.slice(0, 7), c = [...C, ...Q].filter(x => x.d.startsWith(m) && x.d >= hoje).sort((x, y) => (x.d < y.d ? -1 : 1)), n = T.filter(x => x.d.startsWith(m) && !o.fora(x.id) && !x.livre).length;
        return h('section', null, bt(MES[+m.slice(5) - 1] + (m < '2027' ? ' de ' + m.slice(0, 4) : ''), () => muda(() => { S.modo = 'mes'; S.sel = m === hoje.slice(0, 7) ? hoje : d; }), 'lk', { id: 'cm' + m }), c.length > 0 && h('ul', null, c.map(x => h('li' + (x.tri ? '.tri1' : x.c === 'conc' ? '.conc1' : ''), null, h('b', null, x.tri ? 'Até ' + br(x.d) : br(x.d)), ' ', x.t))), h('p.g', null, n ? n + (n === 1 ? ' atividade no plano' : ' atividades no plano') : c.length ? 'Atividades ainda por definir' : 'Nada marcado')); }))); };
    const tit = S.modo === 'fila' ? 'Fila' : S.modo === 'ano' ? 'Até o fim de 2027' : S.modo === 'semana' ? (dif(seg(S.sel)) <= 0 && dif(seg(S.sel)) > -7 ? 'Esta semana' : br(seg(S.sel)) + ' a ' + br(soma(seg(S.sel), 6))) : MES[sel.getMonth()] + ' de ' + sel.getFullYear();
    const anda = n => muda(() => { S.vira = n; if (S.modo === 'semana') S.sel = soma(seg(S.sel), 7 * n); else { const d = iso(new Date(sel.getFullYear(), sel.getMonth() + n, 1)); S.sel = d.slice(0, 7) === hoje.slice(0, 7) ? hoje : d; } });
    const mes = S.sel.slice(0, 7); let na = 0; for (let d = mes + '-01'; d.slice(0, 7) === mes && d <= hoje; d = soma(d, 1)) if (o.ativo(d)) na++;
    const prox = C.filter(x => x.d >= hoje && !x.tri).slice(0, 4), ate = x => T.filter(y => !o.fora(y.id) && !y.livre && y.d >= hoje && y.d <= x.d && (!x.g || o.metaId(y) === x.g)).length;
    return [h('h1.so', null, 'Calendário'),
      h('div.pl-top', null, h('h2', { 'aria-live': 'polite' }, tit), S.modo !== 'ano' && S.modo !== 'fila' && h('div.pl-nav', null, bt('\u2039', () => anda(-1), 'q', { id: 'cA', 'aria-label': 'Anterior' }), bt('Hoje', () => muda(() => { S.sel = hoje; }), 'q', { id: 'cH' }), bt('\u203A', () => anda(1), 'q', { id: 'cP', 'aria-label': 'Próximo' }))),
      h('div.pl-op', null, h('div.cseg', { role: 'group', 'aria-label': 'Período' }, [['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['fila', 'Fila']].map(([k, n]) => bt(n, () => muda(() => { S.modo = k; }), 'q', { id: 'cv' + k, 'aria-pressed': String(S.modo === k) }))),),
      CX.tela({ ...o, tudo: () => [...T0, ...C0, ...Q0, ...o.eventos().map(e => ({ ...e, c: 'fixo' }))], muda: filtra }, AS, T, [...C.filter(x => !x.tri), ...Q, ...o.eventos().map(e => ({ ...e, c: 'fixo' })).filter(P)], S),
      h('div.pl-fonte', null, o.fonte),
      S.modo === 'fila' ? window.CentralFila.tela(o, T, P) : S.modo === 'ano' ? ano() : S.modo === 'semana' ? (cel ? [!so && cartao3(), fita()] : planner()) : h('div.pl-par.' + S.modo, null, h('div', null, grade(), h('p.cleg', null, LEG.map(([k, n]) => h('span', null, h('i.' + k, { 'aria-hidden': 'true' }), n))), na > 0 && S.modo === 'mes' && h('p.g', null, h('em.selo', { 'aria-hidden': 'true' }, '\u2713'), ' ' + na + (na === 1 ? ' dia' : ' dias') + ' com algo feito neste mês.')), painel()),
      S.modo !== 'fila' && prox.length > 0 && h('section.cprox', null, h('h2', null, 'Próximos prazos'), h('ol', null, prox.map((x, i) => { const n = ate(x); return h('li', null, h('b.num', null, dif(x.d) === 0 ? 'Hoje' : String(dif(x.d)), dif(x.d) > 0 && h('small', null, dif(x.d) === 1 ? ' dia' : ' dias')), h('span', null, bt(x.t, () => muda(() => { S.sel = x.d; if (S.modo === 'ano') S.modo = 'mes'; scrollTo(0, 0); }), 'lk tt', { id: 'cp' + i, 'data-u': 'Próxima chegada' }), h('small', null, br(x.d) + (x.g && n ? '. ' + n + (n === 1 ? ' atividade' : ' atividades') + ' até lá' : '')))); }))),
      S.modo !== 'fila' && (!so || AS.has('_conc')) && concursos(o)];
  }
  // Concursos: poucos, com o que combina, o que pesa contra e uma decisão por vez
  function concursos(o) {
    const { h, bt, det, D, M, br, hoje } = o, l = (D.concursos || []).filter(c => !c.fecha || c.fecha >= hoje); if (!l.length) return null;
    const v = c => (M['cc_' + c.id] || {}).v || '';
    return h('section.conc', null, h('h2', { id: 'concursos' }, 'Concursos de dados que pagam bem'), D.concNota && h('p', null, D.concNota), l.map(c => h('article' + (v(c) ? '.' + v(c) : ''), null, h('h3', null, c.n), h('p.pl-sal', null, c.sal), h('p', null, c.cargo),
      h('dl', null, [['Inscrição', c.fecha ? (c.abre && c.abre > hoje ? br(c.abre) + ' a ' : 'até ') + br(c.fecha) : 'ainda sem data'], ['Taxa', c.taxa], ['Prova', c.prova ? br(c.prova) + '/' + c.prova.slice(0, 4) : 'ainda sem data'], ['Onde trabalha', c.onde]].filter(x => x[1]).map(x => h('div', null, h('dt', null, x[0]), h('dd', null, x[1])))),
      det('cc' + c.id, 'Vale para mim?', h('p', null, h('b', null, 'A favor: '), c.pro), h('p', null, h('b', null, 'Contra: '), c.contra), c.link && h('p', null, h('a', { href: c.link, target: '_blank', rel: 'noopener' }, 'Página oficial')), c.em && h('p.g', null, 'Conferido em ' + br(c.em) + '.')),
      c.op && h('p', null, h('b', null, 'Minha opinião: '), c.op),
      v(c) ? h('p.okk', null, h('b', null, v(c) === 'sim' ? 'Você vai fazer. ' : 'Você decidiu não fazer. '), v(c) === 'sim' && 'As datas estão no calendário. ', bt('Mudar', () => o.decide(c, ''), 'lk', { id: 'ccm' + c.id })) : c.fecha ? h('div.row', null, bt('Vou fazer', () => o.decide(c, 'sim'), 'q', { id: 'ccs' + c.id }), bt('Não vou', () => o.decide(c, 'nao'), 'q', { id: 'ccn' + c.id })) : h('p.g', null, 'Aviso aqui quando o edital sair.'))));
  }
  window.CentralCal = { tela, quadros, poeTres, chegadas, datasConc, dia: () => S.sel, marcados: () => [...AS].filter(x => x[0] !== '_'), abreFila: () => { S.modo = 'fila'; }, vaiPara: d => { S.sel = d; } };
})();
