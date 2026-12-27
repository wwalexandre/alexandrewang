// Trilha de treinos: quais passos, em que ordem e em que dia. Só conta de datas, sem IA. Testado em tests/reunioes.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesTrilha = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const soma = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, dif = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);
  // f: que perguntas o passo usa. A tela sabe achar cada grupo
  const PASSO = { ler: ['Conhecer a conversa', 5], ingles: ['Aquecer no Treino de inglês', 15], principais: ['Perguntas prováveis', 10], arquivos: ['Dados dos seus arquivos', 10], ideias: ['O que você faria', 8], historias: ['Suas histórias', 8], voce: ['Falar de você', 8], trajetoria: ['Sua trajetória', 8], tecnicas: ['Perguntas técnicas', 10], fracas: ['Repetir as que saíram fracas', 8], simulado: ['Simulado sem ajuda', 12] };
  const RITMO = ['fracas', 'simulado'];
  function passos({ tipo, en, tem }) {
    const l = tipo === 'trilha' ? ['voce', 'trajetoria', 'historias', 'tecnicas', 'ideias'] : tipo === 'entrevista' ? ['ler', 'principais', 'ideias', 'arquivos', 'historias'] : ['ler', 'principais', 'arquivos'];
    if (en) l.splice(1, 0, 'ingles'); return l.filter(f => !['ideias', 'arquivos', 'principais'].includes(f) || !tem || tem[f]).concat(RITMO);
  }
  // Sem data: um por dia. Com data: cabe tudo até a véspera, com o simulado no último dia
  function monta({ hoje, dia, ...o }) {
    const l = passos(o), n = l.length, dias = dia ? Math.max(1, dif(hoje, dia)) : n;
    return l.map((f, i) => { const q = dias >= n ? (dia && i >= n - 2 ? dias - (n - i) : i) : Math.floor(i * dias / n); return { f, t: PASSO[f][0], min: PASSO[f][1], d: soma(hoje, q) }; });
  }
  // O passo da vez é o primeiro que falta. Diz também se ele já passou do dia
  const vez = (l, hoje) => { const i = (l || []).findIndex(x => !x.ok); return i < 0 ? null : { i, p: l[i], atraso: l[i].d < hoje }; };
  return { monta, passos, vez, soma, dif };
});
