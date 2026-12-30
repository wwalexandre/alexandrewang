// Recomendação da semana em /reunioes e conta do espaço grátis. Só regras, sobre o que o próprio app já sabe: não gasta IA nem manda nada para fora.
// Uma por semana, com o motivo em números e o botão que resolve. Testado em tests/reunioes_documento.mjs.
(function (raiz, f) { const o = f(); if (typeof module === 'object' && module.exports) module.exports = o; else raiz.ReunioesMelhoria = o; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DIA = 864e5, un = (n, s, p) => n + ' ' + (n === 1 ? s : p);
  // Segunda-feira da semana, no formato AAAA-MM-DD
  const semana = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10); };
  const AULA = /\b(aula|treinamento|training|curso|academia|onboarding|procedimento|passo a passo)\b/i;
  // d: { hoje, agora, l: gravações, semDoc(m), semPreparo, fora: motor sem internet instalado?, podeFora, audio: { bytes, teto, dias }, sozinho, tema, uso }
  function ideias(d) {
    const o = [], l = d.l || [], rec = l.filter(m => d.agora - Date.parse(m.inicio) < 14 * DIA && m.duracao_s > 180), poe = (id, peso, t, x, b, vai) => o.push({ id, peso, t, x, b, vai });
    const aulas = rec.filter(m => AULA.test(m.titulo) && !m.doc), longas = rec.filter(m => m.duracao_s > 900 && !m.doc && !aulas.includes(m)), falta = aulas.length + longas.length;
    if (aulas.length) poe('procedimento', 9, 'Transforme a última aula em procedimento', un(aulas.length, 'aula recente ainda não tem', 'aulas recentes ainda não têm') + ' passo a passo em PDF.', 'Abrir a aula', '#/r/' + aulas[0].id);
    else if (longas.length) poe('ata', 7, 'Feche a última reunião com uma ata', un(longas.length, 'reunião longa das últimas 2 semanas está', 'reuniões longas das últimas 2 semanas estão') + ' só com o resumo.', 'Abrir a reunião', '#/r/' + longas[0].id);
    if (falta > 2 && !d.sozinho) poe('sozinho', 8, 'Deixe o documento se fazer sozinho', un(falta, 'gravação ficou', 'gravações ficaram') + ' sem documento em 2 semanas. Ligado, ele sai junto com o resumo.', 'Ver em Ajustes', '#/ligar');
    const tarefas = []; for (const m of l.slice(0, 60)) for (const a of (m.resumo && m.resumo.acoes) || []) if (!a.feito && !a.central && a.ate && a.ate < d.hoje) tarefas.push(m); if (tarefas.length) poe('vencidas', 8.5, 'Resolva o que venceu', un(tarefas.length, 'próximo passo passou', 'próximos passos passaram') + ' do prazo sem ser marcado.', 'Abrir a mais recente', '#/r/' + tarefas[0].id);
    if (d.semPreparo > 0) poe('preparo', 7.5, 'Prepare o próximo compromisso', un(d.semPreparo, 'compromisso desta semana está', 'compromissos desta semana estão') + ' sem pauta nem arquivo.', 'Preparar', '#/preparo');
    if (d.podeFora && !d.fora) poe('fora', 6, 'Tenha texto ao vivo sem internet', 'Falta baixar a transcrição reserva neste aparelho. É uma vez só.', 'Ver em Ajustes', '#/ligar');
    if (d.audio && d.audio.bytes > d.audio.teto * 0.75) poe('espaco', 9.5, 'O espaço de áudio está enchendo', Math.round(d.audio.bytes / d.audio.teto * 100) + '% usado. Quando enche, o áudio mais antigo sai antes dos ' + d.audio.dias + ' dias. O texto fica.', 'Ver o espaço', '#/ligar');
    const perto = l.filter(m => { const x = (d.agora - Date.parse(m.inicio)) / DIA; return m.duracao_s > 600 && x > d.audio.dias - 7 && x < d.audio.dias; }); if (d.audio && perto.length) poe('apaga', 5, 'Ouça antes que o áudio saia', un(perto.length, 'gravação perde', 'gravações perdem') + ' o áudio nesta semana. O texto e os documentos continuam.', 'Abrir a mais antiga', '#/r/' + perto[perto.length - 1].id);
    if (d.tema) poe('treino', 6.5, 'Treine ' + d.tema.t, 'Apareceu em ' + un(d.tema.n, 'avaliação sua', 'avaliações suas') + ' como ponto a melhorar.', 'Treinar agora', '#/treino/geral');
    const u = d.uso || {}; if ((u.gravou || 0) > 4) { if (!u.fundo) poe('ia', 4, 'Use o botão Mandar para a IA', 'Você já gravou ' + un(u.gravou, 'vez', 'vezes') + ' e ainda não usou. Ele lê a conversa e devolve a resposta em cards.', 'Entendi', ''); else if (!u.email) poe('email', 3, 'Mande a ata em dois toques', 'O botão Enviar por e-mail fica embaixo do título de cada reunião.', 'Entendi', ''); }
    return o.sort((a, b) => b.peso - a.peso);
  }
  // Guarda a escolha da semana. Quem já resolveu ou recusou só vê outra na semana seguinte, e a recusada descansa 4 semanas
  function daSemana(l, g, hoje) {
    const s = semana(hoje); g = g && typeof g === 'object' ? g : {}; const nao = g.nao || {}, livre = l.filter(x => !(nao[x.id] && (Date.parse(s) - Date.parse(nao[x.id])) / DIA < 28));
    if (g.s === s) return { g, r: g.fim ? null : l.find(x => x.id === g.id) || null, mais: livre.filter(x => x.id !== g.id).length }; if (!livre.length) return { g, r: null, mais: 0 };
    const r = livre.find(x => x.id !== g.id) || livre[0]; return { g: { s, id: r.id, nao }, r, mais: livre.length - 1 };
  }
  const recusa = (g, hoje) => ({ ...g, fim: 1, nao: { ...(g.nao || {}), [g.id]: semana(hoje) } });
  // Conta do espaço, com os números deste uso e não com a média do mundo
  function espaco({ l, audio, teto, dias, agora }) {
    const h = l.reduce((s, m) => s + (m.duracao_s || 0), 0) / 3600, velha = l.length ? Math.max(1, (agora - Math.min(...l.map(m => Date.parse(m.inicio)))) / DIA) : 1, ult = l.filter(m => agora - Date.parse(m.inicio) < 30 * DIA), porDia = ult.reduce((s, m) => s + (m.duracao_s || 0), 0) / 3600 / Math.min(30, velha), comSom = l.filter(m => agora - Date.parse(m.inicio) < dias * DIA).reduce((s, m) => s + (m.duracao_s || 0), 0) / 3600, mbH = comSom > 1 && audio > 0 ? audio / 1e6 / comSom : 13.4;
    return { n: l.length, horas: h, porDia, mbHora: mbH, cabemHoras: teto / 1e6 / mbH, cabePorDia: teto / 1e6 / mbH / dias, usado: audio / teto, textoHoras: 400 / 0.075 };
  }
  return { semana, ideias, daSemana, recusa, espaco };
});
