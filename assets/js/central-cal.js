// Calendário da Central: ano, mês e semana, com compromissos, passos do plano e chegada das metas.
// Arquivo público e sem nenhum dado: tudo vem do banco, pela Central.
(function () {
  'use strict';
  const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], TRI = ['03-31', '06-30', '09-30', '12-31'];
  const S = { sel: '', modo: 'mes', meta: '', prop: null, volta: null };
  // Chegadas: datas marcadas em cada meta, o fim de cada trimestre e as datas do plano, sem repetir o mesmo assunto no mesmo dia
  function chegadas(D) {
    const o = [], N = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), pal = t => N(t).split(/[^a-z0-9]+/).filter(x => x.length > 1 && !/^(n[ao]|d[aeo]|em|um|os|as|ao|dia|primeir[ao]|inicio|entrevista|prova)$/.test(x));
    D.metas.forEach(g => { (g.prazo || []).forEach(p => o.push({ d: p[0], t: p[1], g: g.id })); (g.q || []).forEach((t, i) => o.push({ d: '2027-' + TRI[i], t, g: g.id, tri: i + 1 })); });
    (D.marcos || []).forEach(m => { if (!o.some(x => x.d === m[0] && !x.tri && pal(x.t).some(p => pal(m[1]).includes(p)))) o.push({ d: m[0], t: m[1], g: '' }); });
    return o.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  }
  function tela(o) {
    const { h, bt, D, hoje, soma, dt, iso, br, dura, desenha, atrasadas } = o, W = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], dif = d => Math.round((dt(d) - dt(hoje)) / 864e5);
    if (!S.sel) S.sel = hoje;
    const muda = f => { f(); desenha(); }, daMeta = x => !S.meta || x === S.meta, C = chegadas(D).filter(x => daMeta(x.g)), T = o.todas().filter(x => !S.meta || o.metaId(x) === S.meta), meta = D.metas.find(g => g.id === S.meta);
    const sel = dt(S.sel), seg = d => soma(d, -((dt(d).getDay() + 6) % 7)), quanto = n => (n === 0 ? 'hoje' : n === 1 ? 'amanhã' : 'em ' + n + ' dias');
    const doDia = d => [...C.filter(x => x.d === d).map(x => ({ t: x.t, c: 'cheg' })), ...(S.meta ? [] : o.agenda(d).map(e => ({ t: e.t, c: 'fixo', h: e.dia || e.d < d ? '' : e.h }))), ...T.filter(x => x.d === d).map(x => ({ t: x.tt, c: o.ok(x.id) ? 'feito' : d < hoje && !x.livre ? 'atraso' : 'plano' }))];
    const cel = d => { const l = doDia(d), fora = S.modo === 'mes' && dt(d).getMonth() !== sel.getMonth(), max = S.modo === 'semana' ? 9 : 3, tp = o.tipo(d);
      return h('button.cd' + (fora ? '.fora' : '') + (d === hoje ? '.hoje' : '') + (tp ? '.folga' : ''), { type: 'button', id: 'cd' + d, 'data-u': 'Dia do calendário', 'aria-pressed': String(d === S.sel), 'aria-label': W[dt(d).getDay()] + ' ' + br(d) + (tp ? ', ' + tp.n : '') + (l.length ? ': ' + l.map(x => x.t).join('; ') : ', livre'), click: () => muda(() => { S.sel = d; }) },
        h('b', null, S.modo === 'semana' ? h('small', null, W[dt(d).getDay()] + ' ') : null, String(+d.slice(8))), h('span', null, l.slice(0, max).map(x => h('i.' + x.c, null, (x.h ? x.h + ' ' : '') + x.t)), l.length > max && h('em', null, '+' + (l.length - max)))); };
    const grade = () => { const ini = seg(S.modo === 'semana' ? S.sel : S.sel.slice(0, 8) + '01'), ult = iso(new Date(sel.getFullYear(), sel.getMonth() + 1, 0)), l = [];
      for (let d = ini; S.modo === 'semana' ? l.length < 7 : d <= ult || l.length % 7; d = soma(d, 1)) l.push(d);
      return h('div.cg.' + S.modo, null, S.modo === 'mes' && [1, 2, 3, 4, 5, 6, 0].map(i => h('span.cw', { 'aria-hidden': 'true' }, W[i])), l.map(cel)); };
    const ano = () => { const l = []; for (let d = hoje.slice(0, 8) + '01'; d <= '2027-12-01'; d = iso(new Date(dt(d).getFullYear(), dt(d).getMonth() + 1, 1))) l.push(d);
      return h('div.can', null, l.map(d => { const m = d.slice(0, 7), c = C.filter(x => x.d.startsWith(m) && x.d >= hoje), n = T.filter(x => x.d.startsWith(m) && !o.fora(x.id) && !x.livre).length;
        return h('section', null, bt(MES[+m.slice(5) - 1] + (m < '2027' ? ' de ' + m.slice(0, 4) : ''), () => muda(() => { S.modo = 'mes'; S.sel = m === hoje.slice(0, 7) ? hoje : d; }), 'lk', { id: 'cm' + m }), c.length > 0 && h('ul', null, c.map(x => h('li' + (x.tri ? '.tri1' : ''), null, h('b', null, x.tri ? 'Até ' + br(x.d) : br(x.d)), ' ', x.t))), h('p.g', null, n ? n + (n === 1 ? ' passo no plano' : ' passos no plano') : c.length ? 'Passos ainda por definir' : 'Nada marcado')); })); };
    const tit = S.modo === 'ano' ? 'Até o fim de 2027' : S.modo === 'semana' ? br(seg(S.sel)) + ' a ' + br(soma(seg(S.sel), 6)) : MES[sel.getMonth()] + ' de ' + sel.getFullYear();
    const anda = n => muda(() => { if (S.modo === 'semana') S.sel = soma(S.sel, 7 * n); else { const d = iso(new Date(sel.getFullYear(), sel.getMonth() + n, 1)); S.sel = d.slice(0, 7) === hoje.slice(0, 7) ? hoje : d; } });
    // As próximas chegadas: aonde vai, em quantos dias e quantos passos faltam até lá
    const prox = C.filter(x => x.d >= hoje && !x.tri).slice(0, 4), ate = x => T.filter(y => !o.fora(y.id) && !y.livre && y.d >= hoje && y.d <= x.d && (!x.g || o.metaId(y) === x.g)).length;
    // Repartir o que ficou para trás: mostra a proposta antes, e dá para desfazer
    const propoe = () => { const carga = {}, r = [], tudo = o.todas(); let d = soma(hoje, 1); const min = k => (carga[k] ??= tudo.filter(x => x.d === k && !o.fora(x.id)).reduce((s, x) => s + (x.min || 30), 0));
      for (const x of atrasadas) { let k = d, bom = ''; for (let i = 0; i < 28; i++, k = soma(k, 1)) if (!o.parado(k) && min(k) + (x.min || 30) <= Math.min(120, o.livre(k))) { bom = k; break; } if (!bom) { k = d; while (o.parado(k)) k = soma(k, 1); bom = k; } carga[bom] = min(bom) + (x.min || 30); r.push([x, bom]); } return r; };
    const l = T.filter(x => x.d === S.sel), ag = o.agenda(S.sel), ch = C.filter(x => x.d === S.sel), tp = o.tipo(S.sel);
    return [h('h1.so', null, 'Calendário'),
      h('div.cmt', { role: 'group', 'aria-label': 'Ver o caminho de uma meta' }, [['', 'Tudo'], ...D.metas.map(g => [g.id, g.c])].map(([k, n]) => bt(n, () => muda(() => { S.meta = k; }), 'q', { id: 'cf' + (k || 't'), 'aria-pressed': String(S.meta === k) }))),
      meta && h('p.norte', null, h('b', null, meta.n + '. '), meta.mt || ''),
      h('div.ctopo', null, h('h2', { 'aria-live': 'polite' }, tit), h('div.cseg', { role: 'group', 'aria-label': 'Período' }, [['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']].map(([k, n]) => bt(n, () => muda(() => { S.modo = k; }), 'q', { id: 'cv' + k, 'aria-pressed': String(S.modo === k) }))), S.modo !== 'ano' && h('div.row', null, bt('‹', () => anda(-1), 'q', { id: 'cA', 'aria-label': 'Anterior' }), bt('Hoje', () => muda(() => { S.sel = hoje; }), 'q', { id: 'cH' }), bt('›', () => anda(1), 'q', { id: 'cP', 'aria-label': 'Próximo' }))),
      S.modo === 'ano' ? ano() : [grade(), h('p.cleg', null, [['fixo', 'Compromisso'], ['plano', 'Passo do plano'], ['cheg', 'Chegada'], ['feito', 'Feito'], ['atraso', 'Ficou para trás']].map(([k, n]) => h('span', null, h('i.' + k, { 'aria-hidden': 'true' }), n))),
        h('section.cdia', null, h('h2', null, o.quandoE(S.sel).replace(/^./, c => c.toUpperCase()) + (dif(S.sel) > 1 ? ', ' + quanto(dif(S.sel)) : '')), tp && h('p', null, h('b', null, tp.n), '. A Central não cobra estudo.'),
          ch.map(x => h('p.norte', null, h('b', null, x.tri ? 'Até aqui: ' : 'Chegada: '), x.t)), ag.length > 0 && h('ul.g', null, ag.map(e => o.linhaAg(e, S.sel))), l.map(x => o.tkt(x, x.min ? dura(x.min) : '')), !ch.length && !ag.length && !l.length && h('p.g', null, 'Dia livre.'),
          S.sel >= hoje && h('form', { id: 'fcal' }, h('label', { for: 'ncT' }, 'Pôr uma atividade neste dia'), h('div.l', null, h('input', { type: 'text', id: 'ncT', maxlength: 160, autocomplete: 'off', placeholder: 'O que fazer' }), h('button', null, 'Pôr')), h('p.g', null, 'Ela entra no plano da Central, não na agenda do Google.')))],
      S.volta ? h('p.norte', { role: 'status' }, 'Pronto, ' + (S.volta.length === 1 ? 'a atividade mudou' : S.volta.length + ' atividades mudaram') + ' de dia. ', bt('Desfazer', () => { const v = S.volta; S.volta = null; o.poe(v); }, 'lk', { id: 'cD' }))
        : atrasadas.length > 0 && h('section.catr', null, h('h2', null, 'Ajustar o plano'), S.prop ? [h('p', null, 'Proposta, só nos dias com tempo. Nada muda até você confirmar.'), h('ul', null, S.prop.map(([x, d]) => h('li', null, h('b', null, o.quandoE(d) + ': '), x.tt))), h('div.row', null, bt('Confirmar', () => { const p = S.prop; S.prop = null; S.volta = o.move(p); desenha(); }, '', { id: 'cC' }), bt('Deixar como está', () => muda(() => { S.prop = null; }), 'q', { id: 'cN' }))]
          : [h('p', null, atrasadas.length === 1 ? 'Uma atividade ficou para trás.' : atrasadas.length + ' atividades ficaram para trás.'), bt('Repartir nos próximos dias', () => muda(() => { S.prop = propoe(); }), 'q', { id: 'cR' })]),
      prox.length > 0 && h('section.cprox', null, h('h2', null, 'Próximas chegadas'), h('ol', null, prox.map((x, i) => { const n = ate(x); return h('li', null, h('b.num', null, dif(x.d) === 0 ? 'Hoje' : String(dif(x.d))), h('span', null, dif(x.d) > 0 && h('small', null, dif(x.d) === 1 ? 'dia' : 'dias'), bt(x.t, () => muda(() => { S.sel = x.d; if (S.modo === 'ano') S.modo = 'mes'; }), 'lk tt', { id: 'cp' + i, 'data-u': 'Próxima chegada' }), h('small', null, br(x.d) + (x.g && n ? '. Faltam ' + n + (n === 1 ? ' passo' : ' passos') + ' até lá' : '')))); })))];
  }
  window.CentralCal = { tela, chegadas, dia: () => S.sel, vaiPara: d => { S.sel = d; S.modo = 'mes'; } };
})();
