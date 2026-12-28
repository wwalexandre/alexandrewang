// Calendário da Central: ano, mês e semana, com compromissos, passos do plano e chegada das metas.
// Arquivo público e sem nenhum dado: tudo vem do banco, pela Central.
(function () {
  'use strict';
  const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], TRI = ['03-31', '06-30', '09-30', '12-31'];
  const S = { sel: '', modo: '', vira: 0, anima: 0, filtro: false, pos: null }, AS = new Set();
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
    const move = m => { const dx = m.clientX - x0, dy = m.clientY - y0; if (!vai && Math.hypot(dx, dy) < 6) return; if (!vai) { vai = true; li.classList.add('indo'); document.body.classList.add('arrastando'); } m.preventDefault(); li.style.transform = 'translate(' + dx + 'px,' + (dy + scrollY - y1) + 'px)'; const c = document.elementFromPoint(m.clientX, m.clientY), n = c && c.closest('[data-solta]'); if (n !== alvo) { if (alvo) alvo.classList.remove('alvo'); alvo = n; if (n) n.classList.add('alvo'); } };
    const solta = () => { const d = alvo && alvo.dataset.dia, x = o.todas().find(y => y.id === li.dataset.mv); larga(); if (!vai) return; addEventListener('click', q => { q.stopPropagation(); q.preventDefault(); }, { capture: true, once: true }); setTimeout(() => { if (d && x && x.d !== d) o.move(x, d); }, 0); };
    const tecla = k => { if (k.key === 'Escape') { vai = false; larga(); } };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', larga); document.addEventListener('keydown', tecla);
  }
  // Tela limpa: o dia escolhido vem primeiro. Os assuntos ficam atrás de "Filtrar"; a semana é uma faixa só.
  function tela(o) {
    const { h, bt, D, M, hoje, soma, dt, iso, br, dura, desenha, cel } = o, W = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], WL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], dif = d => Math.round((dt(d) - dt(hoje)) / 864e5);
    if (!S.sel) S.sel = hoje; if (!S.modo) S.modo = 'semana';
    const muda = f => { f(); desenha(); }, CX = window.CentralAssuntos, so = AS.size > 0, P = x => CX.passa(D, AS, x), C0 = chegadas(D), Q0 = datasConc(D, M), T0 = o.todas(), C = C0.filter(P), T = T0.filter(P), Q = Q0.filter(P), modo = S.modo;
    const filtra = f => { S.anima = 1; f(); desenha(); S.anima = 0; }, AG0 = d => o.agenda(d).map(e => ({ ...e, c: 'fixo' })).filter(P);
    const vaiDia = d => muda(() => { S.vira = d > S.sel ? 1 : d < S.sel ? -1 : 0; S.sel = d; });
    const sel = dt(S.sel), seg = d => soma(d, -((dt(d).getDay() + 6) % 7)), pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), hm = x => +x.slice(0, 2) + 'h' + (x.slice(3) === '00' ? '' : x.slice(3)), M3 = d => MES[+d.slice(5, 7) - 1].slice(0, 3).toLowerCase();
    const sem = d => WL[dt(d).getDay()], nomeDia = d => (dif(d) === 0 ? 'Hoje, ' + sem(d) : dif(d) === 1 ? 'Amanhã, ' + sem(d) : sem(d)[0].toUpperCase() + sem(d).slice(1));
    // O prazo some do dia quando a agenda já mostra o mesmo compromisso com hora
    const jaTem = x => o.agenda(x.d).some(e => new RegExp('\\b' + (e.t.match(/^[^\s:,]+/) || ['-'])[0].replace(/[^\wÀ-ÿ]/g, '') + '\\b', 'i').test(x.t));
    const doDia = d => [...C.filter(x => x.d === d && (so || x.tri || !jaTem(x))).map(x => ({ t: x.t, c: 'cheg', tri: x.tri })), ...Q.filter(x => x.d === d), ...(AG0(d).filter(e => !(D.concursos || []).some(c => c.fecha === e.d && e.t.startsWith(c.n.split(',')[0]))).map(e => ({ t: e.t, c: 'fixo', h: e.dia || e.d < d ? '' : e.h, a: e.dia || e.f > d ? '' : e.a })).sort((x, y) => (x.h < y.h ? -1 : 1))), ...T.filter(x => x.d === d).map(x => ({ t: x.tt, c: o.ok(x.id) ? 'feito' : 'plano', x }))];
    const pts = l => h('span.pts', { 'aria-hidden': 'true' }, l.slice(0, 4).map(x => h('i.' + x.c)));
    const rot = (d, l, tp) => nomeDia(d) + ' ' + br(d) + (tp ? ', ' + tp.n : '') + (l.length ? ': ' + l.map(x => (x.h ? hm(x.h) + ' ' : '') + x.t).join('; ') : ', livre');
    const giro = S.vira ? '.vira' + (S.vira > 0 ? '1' : '0') : ''; S.vira = 0;
    const seg0 = seg(S.sel), dias7 = [0, 1, 2, 3, 4, 5, 6].map(i => soma(seg0, i));
    const anda = n => muda(() => { S.vira = n; if (modo === 'semana') S.sel = n > 0 ? soma(seg0, 7) : soma(seg0, -7); else { const d = iso(new Date(sel.getFullYear(), sel.getMonth() + n, 1)); S.sel = d.slice(0, 7) === hoje.slice(0, 7) ? hoje : d; } if (modo === 'semana' && seg(S.sel) === seg(hoje)) S.sel = hoje; });
    const seta = (n, id) => bt(n < 0 ? '\u2039' : '\u203A', () => anda(n), 'seta', { id, 'aria-label': (n < 0 ? 'Anterior: ' : 'Próxima: ') + (modo === 'semana' ? 'semana' : 'mês'), 'data-u': n < 0 ? 'Anterior' : 'Próximo' });
    // Faixa da semana. Cada dia também recebe a atividade arrastada, no computador
    const faixa = () => { const i = dias7.indexOf(S.sel), de = S.pos && S.pos.s === seg0 ? S.pos.i : i; S.pos = { s: seg0, i };
      return h('div.caF', null, seta(-1, 'cA'), h('div.caD', null, h('i.caM' + (de !== i ? '.anda' : ''), { style: '--i:' + i + ';--de:' + de, 'aria-hidden': 'true' }), dias7.map(d => { const l = doDia(d), tp = o.tipo(d); return h('button' + (d === hoje ? '.hoje' : '') + (d < hoje ? '.foi' : '') + (tp ? '.folga' : ''), { type: 'button', id: 'cd' + d, 'data-u': 'Dia do calendário', 'data-dia': d, 'data-solta': d >= hoje ? '1' : null, 'aria-pressed': String(d === S.sel), 'aria-label': rot(d, l, tp), click: () => vaiDia(d) }, h('small', null, W[dt(d).getDay()]), h('b', null, String(+d.slice(8))), pts(l)); })), seta(1, 'cP')); };
    // Um dia em lista: a hora ou a caixa de marcar à esquerda, o que é ao lado
    const lado = x => (x.c === 'fixo' ? (x.h ? [h('b', null, hm(x.h)), x.a && h('small', null, hm(x.a))] : h('small', null, 'dia todo')) : h('small', null, x.c === 'conc' ? 'concurso' : x.tri ? 'até aqui' : 'prazo'));
    const linhas = d => { const l = doDia(d), tp = o.tipo(d); return [tp && h('p.pl-f', null, h('b', null, tp.n), '. Sem cobrança de estudo.'), l.length ? h('ul.pl-l' + (l.some(x => !x.x) ? '.hora' : ''), null, l.map(x => h('li.' + x.c + (x.x && !o.ok(x.x.id) ? '.mv' : ''), { 'data-mv': x.x ? x.x.id : null }, x.x ? o.tkt(x.x, x.x.min ? dura(x.x.min) : '') : [h('span.pl-h', null, lado(x)), h('span.pl-t', null, x.t)]))) : !tp && h('p.g', null, so ? 'Nada deste assunto neste dia.' : 'Nada marcado.')]; };
    const novo = () => S.sel >= hoje && h('form.l', { id: 'fcal' }, h('input', { type: 'text', id: 'ncT', maxlength: 160, autocomplete: 'off', placeholder: 'Pôr uma atividade', 'aria-label': 'Pôr uma atividade em ' + br(S.sel) }), h('button.q', null, 'Pôr'));
    const resumo = d => { const l = doDia(d), a = l.filter(x => x.c === 'plano'), f = l.filter(x => x.c === 'feito').length, c = l.filter(x => x.c === 'fixo'), m = a.reduce((q, x) => q + (x.x.min || 0), 0), p = c.find(x => x.h);
      return [a.length ? pl(a.length, 'atividade', 'atividades') + (m ? ', ' + dura(m) : '') + '. ' : f ? (d === hoje ? 'Tudo feito hoje. ' : 'Tudo feito. ') : 'Sem atividades. ', f && a.length ? pl(f, 'já feita', 'já feitas') + '. ' : '', c.length ? pl(c.length, 'compromisso', 'compromissos') + (p ? (c.length > 1 ? ', o primeiro às ' : ' às ') + hm(p.h) : '') + '.' : ''].join(''); };
    const solta = (cx, d) => { cx.dataset.dia = d; if (d >= hoje) cx.dataset.solta = '1'; cx.addEventListener('pointerdown', e => arrasta(e, o)); return cx; };
    // Com filtro, uma linha diz o que ficou escondido, para o calendário não parecer vazio
    const escondido = () => { const n = dias7.reduce((a, d) => a + T0.filter(x => x.d === d && !P(x)).length + o.agenda(d).filter(e => !P({ ...e, c: 'fixo' })).length, 0); return n > 0 && h('p.g', null, 'Mais ' + n + ' fora do filtro nesta semana. ', bt('Ver tudo', () => filtra(() => { AS.clear(); S.filtro = false; }), 'lk', { id: 'asT' })); };
    const painel = () => solta(h('section.cdia' + giro, { 'aria-label': nomeDia(S.sel) }, modo !== 'semana' && h('h2', null, nomeDia(S.sel) + ' ' + br(S.sel)), linhas(S.sel), novo(), so && modo === 'semana' && escondido(), !o.vivo && h('p.pl-fonte', null, o.fonte)), S.sel);
    const cartao3 = () => { const l = tres(o, seg0), poe = q => o.salva('tw_' + seg0, { l: q, at: hoje }), todas = o.todas();
      return h('section.ca3', null, h('h2', null, 'As três da semana'), l.map((x, i) => { const t = x.id && todas.find(y => y.id === x.id); if (x.id && !t) return null; const fz = t ? o.ok(t.id) : x.ok;
        return h('div.p3l' + (fz ? '.fz' : ''), null, t ? o.tkt(t, '') : h('label.tl', null, h('input', { type: 'checkbox', id: 'tw' + i, checked: x.ok, click: () => poe(l.map((y, j) => (j === i ? { ...y, ok: !y.ok } : y))) }), h('span', null, x.t)), bt('\u00d7', () => poe(l.filter((_, j) => j !== i)), 'lk', { id: 'twx' + i, 'aria-label': 'Tirar das três: ' + (t ? t.tt : x.t) })); }),
        l.length < 3 && h('form.l', { id: 'ftw_' + seg0 }, h('input', { type: 'text', id: 'ntw', maxlength: 120, autocomplete: 'off', placeholder: 'Outra prioridade', 'aria-label': 'Outra prioridade da semana' }), h('button.q', { 'aria-label': 'Pôr nas três' }, 'Pôr'))); };
    // O resto da semana, em linhas curtas
    const resto = () => { const l = dias7.filter(d => d > S.sel && d >= hoje); return l.length > 0 && h('section.caR', null, h('h2', null, 'Depois, nesta semana'), l.map(d => { const x = doDia(d), tp = o.tipo(d); return solta(h('div', null, bt([h('b', null, String(+d.slice(8))), h('small', null, W[dt(d).getDay()])], () => vaiDia(d), 'caI', { id: 'cr' + d, 'aria-label': 'Abrir ' + nomeDia(d) + ' ' + br(d), 'data-u': 'Dia do calendário' }), h('ul', null, tp && h('li.g', null, tp.n), x.map(y => h('li.' + y.c + (y.c === 'plano' ? '.mv' : ''), { 'data-mv': y.x ? y.x.id : null }, h('i', { 'aria-hidden': 'true' }), h('span', null, y.h && h('b', null, hm(y.h) + ' '), y.t))), !x.length && !tp && h('li.g', null, 'Livre'))), d); })); };
    // Mês: números soltos no fundo, sem caixas
    const cela = d => { const l = doDia(d), fora = dt(d).getMonth() !== sel.getMonth(), tp = o.tipo(d);
      return h('button.cd' + (fora ? '.fora' : '') + (d === hoje ? '.hoje' : '') + (tp ? '.folga' : ''), { type: 'button', id: 'cd' + d, 'data-u': 'Dia do calendário', 'data-dia': d, 'data-solta': d >= hoje ? '1' : null, 'aria-pressed': String(d === S.sel), 'aria-label': rot(d, l, tp), click: () => muda(() => { S.sel = d; }) },
        h('b', null, String(+d.slice(8)), o.ativo(d) && h('em.selo', { 'aria-hidden': 'true' }, '\u2713')), cel ? pts(l) : h('span', null, l.slice(0, 2).map(x => h('i.' + x.c, null, (x.h ? hm(x.h) + ' ' : '') + x.t)), l.length > 2 && h('em', null, 'mais ' + (l.length - 2)))); };
    const grade = () => { const ini = seg(S.sel.slice(0, 8) + '01'), ult = iso(new Date(sel.getFullYear(), sel.getMonth() + 1, 0)), l = []; for (let d = ini; d <= ult || l.length % 7; d = soma(d, 1)) l.push(d);
      return h('div.cg.mes' + giro, null, [1, 2, 3, 4, 5, 6, 0].map(i => h('span.cw', { 'aria-hidden': 'true' }, W[i])), l.map(cela)); };
    const ano = () => { const l = []; for (let d = hoje.slice(0, 8) + '01'; d <= '2027-12-01'; d = iso(new Date(dt(d).getFullYear(), dt(d).getMonth() + 1, 1))) l.push(d);
      return h('div', null, h('div.caP', null, quadros({ ...o, ...(so ? { todas: () => T, datas: C, ativo: () => false } : {}), vaiDia: d => muda(() => { S.modo = 'mes'; S.sel = d; }) })), h('div.can', null, l.map(d => { const m = d.slice(0, 7), c = [...C, ...Q].filter(x => x.d.startsWith(m) && x.d >= hoje).sort((x, y) => (x.d < y.d ? -1 : 1)), n = T.filter(x => x.d.startsWith(m) && !o.fora(x.id) && !x.livre).length;
        return h('section', null, bt(MES[+m.slice(5) - 1] + (m < '2027' ? ' de ' + m.slice(0, 4) : ''), () => muda(() => { S.modo = 'mes'; S.sel = m === hoje.slice(0, 7) ? hoje : d; }), 'lk', { id: 'cm' + m }), c.length > 0 && h('ul', null, c.map(x => h('li' + (x.tri ? '.tri1' : x.c === 'conc' ? '.conc1' : ''), null, h('b', null, x.tri ? 'Até ' + br(x.d) : br(x.d)), ' ', x.t))), h('p.g', null, n ? pl(n, 'atividade no plano', 'atividades no plano') : c.length ? 'Atividades ainda por definir' : 'Nada marcado')); }))); };
    const mes = S.sel.slice(0, 7); let na = 0; for (let d = mes + '-01'; d.slice(0, 7) === mes && d <= hoje; d = soma(d, 1)) if (o.ativo(d)) na++;
    const prox = C.filter(x => x.d >= hoje && !x.tri).slice(0, 4), ate = x => T.filter(y => !o.fora(y.id) && !y.livre && y.d >= hoje && y.d <= x.d && (!x.g || o.metaId(y) === x.g)).length, atras = T0.filter(x => !x.livre && x.d < hoje && !o.fora(x.id)).length, faltam = Math.max(0, dif('2027-12-31'));
    const cab = { semana: [nomeDia(S.sel), resumo(S.sel), +S.sel.slice(8), M3(S.sel)], mes: [MES[sel.getMonth()] + ' de ' + sel.getFullYear(), na ? pl(na, 'dia', 'dias') + ' com algo feito.' : 'Toque em um dia para abrir.'], ano: ['Até o fim de 2027', pl(C.filter(x => x.d >= hoje && !x.tri).length, 'data marcada', 'datas marcadas') + '. Toque em um mês para abrir.', faltam, 'dias'], fila: ['Fila', 'O que atrasou e o que ainda não tem data.', atras, atras === 1 ? 'atrasada' : 'atrasadas'] }[modo];
    const F = CX.tela({ ...o, tudo: () => [...T0, ...C0, ...Q0, ...o.eventos().map(e => ({ ...e, c: 'fixo' }))], muda: filtra }, AS, T, [...C.filter(x => !x.tri), ...Q, ...o.eventos().map(e => ({ ...e, c: 'fixo' })).filter(P)], S);
    return [h('h1.so', null, 'Calendário'), h('div.ca', null,
      h('div.caT', null, h('div.caV', { role: 'group', 'aria-label': 'Período' }, [['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano'], ['fila', 'Fila']].map(([k, n]) => bt(k === 'fila' && atras ? [n, h('small', { 'aria-label': pl(atras, 'atrasada', 'atrasadas') }, String(atras))] : n, () => muda(() => { S.modo = k; S.pos = null; }), '', { id: 'cv' + k, 'aria-pressed': String(modo === k), 'data-u': n }))),
        bt(so ? 'Tirar filtro' : S.filtro ? 'Fechar' : 'Filtrar', () => filtra(() => { if (so) { AS.clear(); S.junta = false; S.filtro = false; } else S.filtro = !S.filtro; }), 'caB' + (so ? '.on' : ''), { id: 'asF', 'aria-expanded': String(so || !!S.filtro), 'data-u': so ? 'Tirar filtro' : 'Filtrar' })),
      (so || S.filtro) && F.botoes,
      h('div.caH', null, h('div', null, h('h2', { 'aria-live': 'polite' }, cab[0]), h('p', null, cab[1], S.sel !== hoje && (modo === 'semana' || modo === 'mes') && [' ', bt('Voltar para hoje', () => vaiDia(hoje), 'lk', { id: 'cH', 'data-u': 'Hoje' })])), cab.length > 2 ? h('p.caN', { 'aria-hidden': modo === 'semana' ? 'true' : null }, h('b', null, String(cab[2])), h('span', null, cab[3])) : h('div.caS', null, seta(-1, 'cA'), seta(1, 'cP'))),
      modo === 'semana' && faixa(), so && F.painel,
      modo === 'fila' ? window.CentralFila.tela(o, T, P) : modo === 'ano' ? ano() : modo === 'semana' ? h('div.caG', null, h('div', null, painel(), !so && cartao3()), resto()) : h('div.caG.mes', null, h('div.caP', null, grade(), h('p.cleg', null, LEG.map(([k, n]) => h('span', null, h('i.' + k, { 'aria-hidden': 'true' }), n)))), painel()),
      !so && modo === 'ano' && F.painel,
      modo !== 'fila' && prox.length > 0 && h('section.cprox', null, h('h2', null, 'Próximos prazos'), h('ol', null, prox.map((x, i) => { const n = ate(x); return h('li', null, h('p.caN', null, h('b', null, dif(x.d) === 0 ? 'Hoje' : String(dif(x.d))), dif(x.d) > 0 && h('span', null, dif(x.d) === 1 ? 'dia' : 'dias')), h('div', null, bt(x.t, () => muda(() => { S.sel = x.d; if (modo === 'ano') S.modo = 'mes'; scrollTo(0, 0); }), 'lk tt', { id: 'cp' + i, 'data-u': 'Próxima chegada' }), h('small', null, br(x.d) + (x.g && n ? '. ' + pl(n, 'atividade', 'atividades') + ' até lá' : '')))); }))),
      modo !== 'fila' && (!so || AS.has('_conc')) && concursos(o),
      (o.vivo || modo === 'ano' || modo === 'fila') && h('p.pl-fonte', null, o.fonte))];
  }
  // Concursos: poucos, uma decisão por vez. O detalhe fica fechado
  function concursos(o) {
    const { h, bt, det, D, M, br, hoje, dt } = o, l = (D.concursos || []).filter(c => !c.fecha || c.fecha >= hoje); if (!l.length) return null;
    const v = c => (M['cc_' + c.id] || {}).v || '', falta = c => Math.round((dt(c.fecha) - dt(hoje)) / 864e5);
    const quando = c => (!c.fecha ? 'Edital ainda sem data' : c.abre && c.abre > hoje ? 'Inscrição de ' + br(c.abre) + ' a ' + br(c.fecha) : falta(c) === 0 ? 'Inscrição acaba hoje' : 'Inscrição até ' + br(c.fecha) + ', ' + falta(c) + (falta(c) === 1 ? ' dia' : ' dias'));
    return h('section.conc', null, h('h2', { id: 'concursos' }, 'Concursos'), D.concNota && h('p.g', null, D.concNota), l.map(c => h('article' + (v(c) ? '.' + v(c) : ''), null, h('div', null, h('h3', null, c.n), h('p', null, c.cargo), h('p.g', null, quando(c))), h('p.pl-sal', null, c.sal),
      v(c) ? h('p.okk', null, h('b', null, v(c) === 'sim' ? 'Você vai fazer. ' : 'Você decidiu não fazer. '), v(c) === 'sim' && 'As datas estão no calendário. ', bt('Mudar', () => o.decide(c, ''), 'lk', { id: 'ccm' + c.id })) : c.fecha ? h('div.row', null, bt('Vou fazer', () => o.decide(c, 'sim'), 'q', { id: 'ccs' + c.id }), bt('Não vou', () => o.decide(c, 'nao'), 'q', { id: 'ccn' + c.id })) : h('p.okk.g', null, 'Aviso aqui quando o edital sair.'),
      det('cc' + c.id, 'Vale para mim?', c.op && h('p', null, h('b', null, 'Minha opinião: '), c.op), h('p', null, h('b', null, 'A favor: '), c.pro), h('p', null, h('b', null, 'Contra: '), c.contra), h('dl', null, [['Taxa', c.taxa], ['Prova', c.prova ? br(c.prova) + '/' + c.prova.slice(0, 4) : 'ainda sem data'], ['Onde trabalha', c.onde]].filter(x => x[1]).map(x => h('div', null, h('dt', null, x[0]), h('dd', null, x[1])))), c.link && h('p', null, h('a', { href: c.link, target: '_blank', rel: 'noopener' }, 'Página oficial')), c.em && h('p.g', null, 'Conferido em ' + br(c.em) + '.')))));
  }
  window.CentralCal = { tela, quadros, poeTres, chegadas, datasConc, dia: () => S.sel, marcados: () => [...AS].filter(x => x[0] !== '_'), abreFila: () => { S.modo = 'fila'; }, vaiPara: d => { S.sel = d; } };
})();
