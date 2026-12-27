// O que a Central mostra por link (/ver). Monta uma cópia só com as partes escolhidas.
// Entrevista, salário, empresa e nome de pessoa não entram nunca, mesmo com a parte marcada.
(() => {
  'use strict';
  const PARTES = [['metas', 'Objetivos e metas', 'Com o quanto você já andou'], ['ano', 'Plano do ano', 'Uma frase por mês e as fases'], ['datas', 'Datas importantes', 'Sem entrevistas'], ['projetos', 'Meus sites e projetos', 'Só os que têm página aberta'], ['concursos', 'Concursos', 'Mostra que você vai prestar'], ['cofres', 'Quanto falta juntar', 'Só a porcentagem, nunca o valor'], ['agenda', 'Quando estou livre', 'Só livre ou ocupado, sem dizer o quê']];
  // As palavras que não podem sair ficam no banco (conteudo.link), porque este arquivo é público. Sem a lista, nada é compartilhado.
  let PROIB = null, TROCA = [];
  const troca = s => TROCA.reduce((t, [a, b]) => t.replace(new RegExp(a, 'g'), b), String(s)), pode = s => !PROIB.test(s);
  const L = l => (l || []).map(troca).filter(pode);
  function monta(P, { D, M, hoje, val, soma, tempoLivre, agendaDia, tipoDia }) {
    if (!D.link || !D.link.fora) throw new Error('sem a lista do que não pode sair');
    PROIB = new RegExp(D.link.fora, 'i'); TROCA = D.link.troca || [];
    const o = {}, tem = k => P.includes(k);
    if (tem('metas')) o.metas = (D.metas || []).map(g => ({ n: troca(g.n), m: troca(g.mt || ''), v: val(g), de: g.de, ate: g.ate, u: g.u || '', q: L(g.q) })).filter(g => pode(g.n) && pode(g.m));
    if (tem('ano')) { o.mes = (D.mesObj || []).map(x => (x = troca(x), pode(x) ? x : '')); o.fases = (D.fases || []).map(f => [f[0], f[1], troca(f[2]), troca(f[3] || '')]).filter(f => pode(f[2] + f[3])); }
    if (tem('datas')) o.datas = (D.marcos || []).filter(x => x[0] >= hoje).map(x => [x[0], troca(x[1])]).filter(x => pode(x[1]));
    if (tem('projetos')) o.projetos = (D.sites || []).filter(x => /^https:\/\//.test(x.url || '')).map(x => ({ n: x.n, p: troca(x.para || ''), u: x.url, c: x.cor }));
    if (tem('concursos')) o.concursos = (D.concursos || []).map(x => ({ n: x.n, c: x.cargo, abre: x.abre, fecha: x.fecha, prova: x.prova, o: x.onde }));
    if (tem('cofres')) o.cofres = (D.cofres || []).map(c => { const m = M['cf_' + c.id] || {}, a = +(m.alvo || c.alvo) || 0; return a ? { n: c.n, p: Math.min(100, Math.round((+m.tem || 0) / a * 100)), ate: c.ate } : null; }).filter(Boolean);
    if (tem('agenda')) o.agenda = Array.from({ length: 14 }, (_, i) => soma(hoje, i)).map(d => ({ d, fora: !!tipoDia(d), oc: tipoDia(d) ? [] : agendaDia(d).filter(e => !e.dia && !e.livre).map(e => [e.d < d ? '00:00' : e.h, e.f > d ? '24:00' : e.a]).sort(), dia: agendaDia(d).some(e => e.dia && !e.livre) }));
    // Última barreira: qualquer texto com palavra proibida, em qualquer parte, vira vazio.
    const limpa = v => typeof v === 'string' ? (pode(v) ? v : '') : Array.isArray(v) ? v.map(limpa) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, limpa(x)])) : v;
    return limpa(JSON.parse(JSON.stringify(o)));
  }
  window.CentralLinks = { PARTES, monta };
})();
