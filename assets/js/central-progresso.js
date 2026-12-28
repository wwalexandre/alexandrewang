// Meu progresso em versão limpa: estou avançando? Uma régua de dias para arrastar e a semana em um toque.
// Só conta o que foi marcado pelo dono ou pelos treinos ligados. Arquivo público e sem nenhum dado.
(function (raiz) {
  'use strict';
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const utc = t => { const [a, b, c] = t.split('-').map(Number); return Date.UTC(a, b - 1, c); }, soma = (t, n) => new Date(utc(t) + n * 864e5).toISOString().slice(0, 10), entre = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const nome = t => +t.slice(8) + ' de ' + MES[+t.slice(5, 7) - 1], pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), nb = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  // Altura de cada dia na régua, de 0 a 1. Dia sem nada fica em 0 e aparece só como um ponto.
  const alturas = (dias, ev, at) => { const n = dias.map(d => Math.max(ev.filter(e => e.d === d).length, at.has(d) ? 1 : 0)), m = Math.max(4, ...n); return n.map(x => x / m); };
  // Horas do plano: l = [{ d, h, ok, fora }]. "passou" é o que ficou para trás sem fazer.
  const horas = (l, hoje) => { const s = f => l.filter(f).reduce((n, x) => n + x.h, 0), tot = s(() => true), feito = s(x => x.ok), passou = s(x => !x.ok && (x.d < hoje || x.fora)); return { tot, feito, passou, frente: tot - feito - passou, pedia: s(x => x.d < hoje) }; };
  // Reparte n riscos entre as partes sem perder nem sobrar nenhum. Parte que existe ganha ao menos um.
  const reparte = (v, n) => { const t = v.reduce((a, b) => a + b, 0) || 1, r = v.map(x => (x > 0 ? Math.max(1, Math.round(x / t * n)) : 0)), i = r.indexOf(Math.max(...r)); r[i] += n - r.reduce((a, b) => a + b, 0); return r; };
  // A frase de cima. Diz a verdade mesmo quando faz dias que nada foi marcado.
  const frase = (hoje, at) => { const u = [...at].filter(d => d < hoje).sort().pop(); if (at.has(hoje)) { let k = 1; while (at.has(soma(hoje, -k))) k++; const p = u ? entre(u, hoje) - 1 : 0; return 'Hoje já conta.' + (k > 1 ? ' São ' + k + ' dias seguidos.' : p > 1 ? ' Você voltou depois de ' + p + ' dias sem marcar nada.' : ''); } if (!u) return 'Marque a primeira coisa que fizer. Dez minutos já contam.'; const n = entre(u, hoje); return n === 1 ? 'Ontem contou. Dez minutos e hoje conta também.' : 'Nada marcado desde ' + nome(u) + '. Dez minutos já fazem o dia contar.'; };
  const API = { alturas, horas, reparte, frase, soma, entre };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  const s = (...a) => raiz.CentralCenas.s(...a), S = { dia: '', fez: '' };

  function tela(o) {
    const { h, bt, det, D, hoje, ativos: at, ev, abre } = o, N = innerWidth < 720 ? 28 : 56, dias = [...Array(N)].map((_, i) => soma(hoje, i - N + 1)), alt = alturas(dias, ev, at), fez = S.fez; S.fez = '';
    const ultimo = at.has(hoje) ? hoje : dias.filter(d => ev.some(e => e.d === d)).pop() || dias.filter(d => at.has(d)).pop(); if (!S.dia || !dias.includes(S.dia)) S.dia = ultimo || hoje;
    const q = dias.slice(-14).filter(d => at.has(d)).length;

    // Régua dos dias
    const X = i => (i + .5) / N * 1000, cheio = alt.map((a, i) => (a ? 'M' + X(i).toFixed(1) + ' 100V' + (88 - a * 82).toFixed(1) : '')).join(''), vazio = alt.map((a, i) => (a ? '' : 'M' + X(i).toFixed(1) + ' 100V94')).join('');
    const vez = s('path', { class: 'v' }), lista = h('div.pgL', { role: 'status' }), i0 = () => dias.indexOf(S.dia);
    const pinta = () => {
      const l = ev.filter(e => e.d === S.dia), n = entre(S.dia, hoje); faixa.style.setProperty('--x', (i0() + .5) / N); vez.setAttribute('d', 'M' + X(i0()).toFixed(1) + ' 100V' + (alt[i0()] ? 88 - alt[i0()] * 82 : 94).toFixed(1));
      lista.replaceChildren(h('h2', null, (n === 0 ? 'Hoje' : n === 1 ? 'Ontem' : SEM[new Date(utc(S.dia)).getUTCDay()]) + ', ' + nome(S.dia)),
        l.length ? h('ul', null, l.map(e => h('li', null, h('span', null, e.t + (e.m ? ', ' + e.m + ' min' : '')), e.id && bt('Desfazer', () => o.desfaz(e.id), 'lk', { 'aria-label': 'Desfazer: ' + e.t })))) : h('p', null, at.has(S.dia) ? 'Dia marcado, sem detalhe.' : 'Nada marcado. Fez e esqueceu?'),
        bt(n === 0 ? 'Anotar o que fiz' : 'Anotar neste dia', () => o.anota(S.dia), 'q', { id: 'pgA' }));
      ra.setAttribute('aria-valuetext', nome(S.dia) + ', ' + (l.length ? pl(l.length, 'registro', 'registros') : 'nada marcado'));
    };
    const ra = h('input', { type: 'range', id: 'pgr', min: 0, max: N - 1, step: 1, value: i0(), 'aria-label': 'Dia' });
    ra.addEventListener('input', () => { S.dia = dias[+ra.value]; pinta(); });
    const faixa = h('div.pgF', null, h('div.pgG', null, s('svg', { viewBox: '0 0 1000 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('path', { d: vazio || 'M0 0', class: 'r' }), s('path', { d: cheio || 'M0 0', class: 'f' }), vez), h('i.pgM', { 'aria-hidden': 'true' }), ra),
      h('div.pgE', { 'aria-hidden': 'true' }, dias.map((d, i) => (new Date(utc(d)).getUTCDay() === 1 && i > 0 && N - i > 5 && (N < 30 || entre('2026-01-05', d) % 14 === 0) ? h('span', { style: 'left:' + (i + .5) / N * 100 + '%' }, +d.slice(8) + ' ' + MES[+d.slice(5, 7) - 1]) : null)), h('span', { style: 'left:' + (N - .5) / N * 100 + '%' }, 'hoje')));
    pinta();

    // A semana: um risco por dia, um toque para marcar
    const seg = soma(hoje, -((new Date(utc(hoje)).getUTCDay() + 6) % 7)), sem = [0, 1, 2, 3, 4, 5, 6].map(i => soma(seg, i));
    const linha = a => { const nd = a.dias.filter(d => sem.includes(d)).length, ja = a.dias.includes(hoje);
      return h('li', null, h('div.pgN', null, a.url ? h('a', { href: a.url, target: '_blank', rel: 'noopener', 'data-app': a.k }, a.n) : h('span', null, a.n), (a.nota || a.ult) && h('small', null, a.nota || 'Última vez: ' + a.ult)),
        h('div.pgD', { role: 'img', 'aria-label': pl(nd, 'dia', 'dias') + ' nesta semana' + (a.meta ? ', meta de ' + a.meta : '') }, sem.map(d => h('i' + (a.dias.includes(d) ? '.f' : '') + (d === hoje ? '.h' : '') + (d === hoje && fez === a.k ? '.novo' : '')))),
        h('p.pgC', null, h('b', null, String(nd)), a.meta ? ' de ' + a.meta : nd === 1 ? ' dia' : ' dias'),
        ja ? h('span.pgO', null, 'Feito hoje') : bt('Fiz hoje', () => { S.fez = a.k; S.dia = hoje; o.fiz(a); }, 'q', { id: 'fz' + a.k, 'aria-label': 'Fiz hoje: ' + a.n })); };

    // Preparação: cada risco é uma fatia das horas do plano
    const p = horas(o.prep, hoje), nr = N > 30 ? 80 : 44, preparo = () => { const r = reparte([p.feito, p.passou, p.frente], nr); let c = 0;
      const cam = k => { let d = ''; for (let i = 0; i < r[k]; i++, c++) d += 'M' + ((c + .5) / nr * 1000).toFixed(1) + ' 0V10'; return s('path', { d: d || 'M0 0', class: 'fdr'[k] }); };
      return h('section', null, h('h2', null, 'Horas de preparação para a BD'), h('p.vzS', null, p.pedia > 0 ? 'Até ontem o plano pedia ' + nb(p.pedia) + ' horas. Você marcou ' + nb(p.feito) + '.' : 'O plano soma ' + nb(p.tot) + ' horas até ' + nome(D.fases[0][1]) + '.'),
        h('div.vzC.cheio', null, h('div.vzR.pgH', null, s('svg', { viewBox: '0 0 1000 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, cam(0), cam(1), cam(2))),
          h('div.vzTr', null, [['Feito', p.feito, 'f'], ['Passou sem fazer', p.passou, 'd'], ['Pela frente', p.frente, 'r']].map(([n, v, c]) => h('p.' + c, null, h('span', null, n), h('b', null, nb(v) + 'h')))),
          p.passou > 0 && h('p.g', null, 'O que passou não some. Escolha uma tarefa e leve para um dia com folga.'), p.passou > 0 && h('div.row', null, bt('Ver o que ficou para trás', () => o.fila(), 'q', { id: 'pgcal' }))), det('pgcv', 'Ver dia a dia', o.curvaPlano())); };

    const F = o.trilha, ft = F.reduce((n, x) => n + x.ok, 0), tt = F.reduce((n, x) => n + x.de, 0), ord = [...F].sort((a, b) => b.ok / b.de - a.ok / a.de);
    return h('div.vz.pg', null,
      h('header.vzH', null, h('div', null, h('h1', null, 'Meu progresso'), h('p.vzS', { role: 'status' }, frase(hoje, at))), h('p.vzD', { 'aria-label': q + ' dos últimos 14 dias' }, h('b', { 'aria-hidden': 'true' }, String(q)), h('span', { 'aria-hidden': 'true' }, 'de 14 dias'))),
      faixa, h('div.pg2.pgW', null, lista, h('div', null, o.detAnota(), o.detHist())),
      h('section', { id: 'prog' }, h('h2', null, 'Nesta semana'), h('p.vzS', null, [o.semana.de > 0 && o.semana.fez + ' de ' + pl(o.semana.de, 'tarefa do plano feita', 'tarefas do plano feitas') + '.', o.livres > 0 && pl(o.livres, 'dia é livre', 'dias são livres') + ', então as metas ficaram menores.'].filter(Boolean).join(' ')), h('p.g', null, 'Cada ponto é um dia, de segunda a domingo. O laranja é hoje.'),
        h('ul.pgS', null, o.acomp.map(linha)), o.soltos.length > 0 && h('p.g', null, o.soltos.join(', ').replace(/, ([^,]*)$/, ' e $1') + (o.soltos.length === 1 ? ' ainda não salva' : ' ainda não salvam') + ' aqui sozinho' + (o.soltos.length === 1 ? '' : 's') + '.'), o.detLigar()),
      p.tot > 0 && preparo(),
      h('section.pg2', null,
        h('div', null, h('h2', null, 'Acerto nas perguntas'), o.curvaAcerto()),
        tt > 0 && h('div', null, h('h2', null, 'O que já faço sem ajuda'), h('p.vzS', null, ft ? ft + ' de ' + tt + ' coisas da trilha da BD.' : 'Nenhuma marcada das ' + tt + ' da trilha da BD. Marque quando conseguir fazer sem olhar.'), ft > 0 && h('ul.pgT', null, ord.filter(x => x.ok).map(x => h('li', null, h('span', null, x.n), h('span.pgQ', { role: 'img', 'aria-label': x.ok + ' de ' + x.de }, [...Array(x.de)].map((_, i) => h('i' + (i < x.ok ? '.f' : ''))))))), bt('Abrir a trilha da BD', () => abre('bd'), 'q', { id: 'pgbd' }))),
      h('section', null, h('h2', null, 'Onde estou no ano'), h('ol.pgY', null, D.fases.map(f => { const ja = hoje >= f[0] && hoje <= f[1]; return h('li' + (ja ? '.ja' : hoje > f[1] ? '.foi' : ''), { style: 'flex-grow:' + entre(f[0], f[1]), 'aria-current': ja ? 'step' : null }, h('b', null, f[2]), h('small', null, 'até ' + nome(f[1])), ja && h('p', null, f[3] + '. ' + (n => (n > 1 ? 'Faltam ' + n + ' dias.' : n ? 'Falta 1 dia.' : 'Termina hoje.'))(entre(hoje, f[1])))); }))),
      h('section.pg2', null, h('div', null, o.renderam()), h('div', null, o.decisoes())));
  }
  raiz.CentralProgresso = { ...API, tela, vaiPara: d => { S.dia = d; } };
})(typeof window === 'undefined' ? globalThis : window);
