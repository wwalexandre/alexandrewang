// Kai, primeira camada: responde na hora, sem IA e sem gastar pergunta, o que já tem resposta nos dados.
// responde(q, o) devolve null (vai para a IA) ou { p: [linhas], b: [[rótulo, ação, valor]], cod?, form? }.
// Arquivo público: nenhum dado pessoal aqui. Tudo sobre a vida do dono vem de o.D e o.M, já no navegador dele.
(function (raiz) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const CT = node ? require('./central-tarefas.js') : raiz.CentralTarefas, TM = node ? require('./central-termos.js') : raiz.CentralTermos;
  const N = TM.plano, semTempo = t => t.replace(/\s*\((?:\d+\s?h\s?\d*|\d+ min)\)/, '');
  const min = t => { const m = /\((?:(\d+)\s?h\s?(\d*)|(\d+) min)\)/.exec(t); return m ? (m[3] ? +m[3] : +m[1] * 60 + (+m[2] || 0)) : 0; };
  const soma = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const dia = (d, h) => (d === h ? 'hoje' : d === soma(h, 1) ? 'amanhã' : SEM[new Date(d + 'T12:00:00Z').getUTCDay()] + ', ' + d.slice(8) + '/' + d.slice(5, 7) + (d.slice(0, 4) !== h.slice(0, 4) && d > soma(h, 60) ? '/' + d.slice(0, 4) : ''));
  const M1 = s => s.charAt(0).toUpperCase() + s.slice(1), dura = m => (m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''));
  const faltam = (d, h) => Math.round((Date.parse(d) - Date.parse(h)) / 864e5);
  const feito = (M, id) => !!(M[id] && M[id].ok);
  const abertas = (o, d) => CT.doDia(o.D, o.M, d).filter(t => !t.livre && !feito(o.M, t.id));
  // Escrita solta: abreviação, erro comum e nome técnico com uma letra trocada. Texto entre aspas fica como está.
  const GIRIA = { oq: 'o que', oque: 'o que', hj: 'hoje', qd: 'quando', qdo: 'quando', qnd: 'quando', qnt: 'quanto', qto: 'quanto', vc: 'voce', pra: 'para', pro: 'para', pros: 'para', pq: 'por que', td: 'tudo', tb: 'tambem', ta: 'esta', to: 'estou', tou: 'estou', cade: 'onde esta', aonde: 'onde', intendi: 'entendi', entedi: 'entendi', joim: 'join', trenar: 'treinar', treina: 'treinar', dps: 'depois', amnha: 'amanha', msm: 'mesmo' };
  const NOMES = ['databricks', 'salesforce', 'snowflake', 'joule', 'genie', 'copilot', 'gitlab', 'trailhead', 'consignado', 'warehouse', 'carnaval', 'academia', 'entrevista', 'atividade', 'tarefa', 'amanha', 'projeto', 'guardrail', 'lakehouse', 'indicador'];
  const perto = (a, b) => { // uma letra trocada, a mais, a menos ou duas vizinhas invertidas
    if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  function solta(q) {
    let s = N(q).trim(); if (/["\u201c]/.test(q)) return s;
    s = s.replace(/\b(o|q)\s+q\b/g, 'o que').replace(/\b(quando|como|onde|qual)\s+(e\s+)?(q|que)\b/g, '$1').replace(/^n\b/, 'nao').replace(/\bq\b/g, 'que');
    return s.replace(/[a-z0-9]+/g, w => GIRIA[w] || (w.length < 5 || NOMES.includes(w) || NOMES.includes(w.replace(/s$/, '')) ? w : NOMES.find(x => x[0] === w[0] && perto(w, x)) || w));
  }
  // O dia citado: ontem, depois de amanhã, sábado, dia 4, 04/01, 4 de janeiro. Nulo se não houver.
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function qualDia(s, h) {
    if (/depois de amanha/.test(s)) return soma(h, 2); if (/\banteontem\b/.test(s)) return soma(h, -2); if (/\bontem\b/.test(s)) return soma(h, -1); if (/\bamanha\b/.test(s)) return soma(h, 1);
    let m = /\b(\d{1,2})\s*\/\s*(\d{1,2})\b/.exec(s) || null, d, mes;
    if (m) { d = +m[1]; mes = +m[2]; } else if ((m = new RegExp('\\b(\\d{1,2}|primeiro) de (' + MESES.join('|') + ')').exec(s))) { d = m[1] === 'primeiro' ? 1 : +m[1]; mes = MESES.indexOf(m[2]) + 1; } else if ((m = /\bdia (\d{1,2})\b/.exec(s))) d = +m[1];
    if (m) {
      const val = (a, b, c) => { const x = a + '-' + String(b).padStart(2, '0') + '-' + String(c).padStart(2, '0'), t = new Date(x + 'T12:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === x ? x : null; };
      let a = +h.slice(0, 4), b = mes || +h.slice(5, 7), x = val(a, b, d);
      for (let i = 0; i < 12 && (!x || x < h); i++) { if (mes) { if (i) return null; a++; } else if (++b > 12) { b = 1; a++; } x = val(a, b, d); }
      return x;
    }
    m = /\b(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b(?!\s+(vez|etapa|fase|parte|pergunta|entrevista|opcao|atividade|tarefa|semana|prova|aula))/.exec(s); if (!m) return null;
    const n = (SEM.findIndex(x => N(x) === m[1]) - new Date(h + 'T12:00:00Z').getUTCDay() + 7) % 7; return soma(h, n || (/que vem|proxim/.test(s) ? 7 : 0));
  }
  const folga = (D, d) => (D.livres || []).some(l => l[0] <= d && l[1] >= d);
  // O que ficou marcado num dia, para trás
  function fizSemana(o) { const p = []; for (let i = 6; i >= 0; i--) { const d = soma(o.hoje, -i), l = fiz(d, o).p.filter(x => x.startsWith('- ')); if (l.length) p.push('- ' + M1(dia(d, o.hoje)) + ': ' + l.map(x => x.slice(2, -1)).join('; ') + '.'); } return { p: p.length ? ['Nos últimos 7 dias você marcou:', ...p] : ['Não há nada marcado nos últimos 7 dias.', 'Faça 10 minutos hoje e marque. Já conta.'], b: [['Ver o histórico', 'vai', 'painel']] }; }
  function fiz(d, o) {
    const T = CT.todas(o.D, o.M), l = [], F = { t: 'Treino do dia', ler: 'Leitura', corpo: 'Mexeu o corpo', pouco: 'Estudou um pouco' };
    for (const [id, v] of Object.entries(o.M)) { if (!v || v.at !== d) continue; const t = T.find(x => x.id === id), f = /^\d{4}-\d\d-\d\d_(t|ler|corpo|pouco)$/.exec(id);
      if (id.startsWith('q_') && v.n) l.push(v.n + (v.n === 1 ? ' pergunta' : ' perguntas') + ' no Treinar, ' + v.c + (v.c === 1 ? ' certa' : ' certas')); else if (v.ok && t) l.push(semTempo(t.t)); else if (v.ok && f) l.push(F[f[1]]); else if (v.ok && id.startsWith('r_') && v.t) l.push(v.t); }
    return { p: l.length ? [M1(d === soma(o.hoje, -1) ? 'ontem' : dia(d, o.hoje)) + ' você marcou:', ...l.map(x => '- ' + x + '.')] : ['Não há nada marcado ' + (d === o.hoje ? 'hoje' : d === soma(o.hoje, -1) ? 'ontem' : 'em ' + d.slice(8) + '/' + d.slice(5, 7)) + '.', 'Fez e esqueceu de marcar? Em Progresso, toque em "Anotar com detalhes" e escolha o dia.'], b: [['Ver o histórico', 'vai', 'painel']] };
  }
  function atrasadas(o) {
    const l = CT.todas(o.D, o.M).filter(t => !t.del && !t.livre && t.d < o.hoje && !folga(o.D, t.d) && !feito(o.M, t.id) && !(o.M[t.id] || {}).skip).sort((a, b) => (a.d < b.d ? -1 : 1));
    if (!l.length) return { p: ['Não. Nada do plano ficou para trás.'], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] };
    return { p: [l.length === 1 ? 'Ficou 1 atividade para trás:' : 'Ficaram ' + l.length + ' atividades para trás. As mais antigas:', ...l.slice(0, 3).map(t => '- ' + semTempo(t.t) + ', de ' + t.d.slice(8) + '/' + t.d.slice(5, 7) + '.'), 'Faça só a mais antiga, ou decida não fazer. Não dobre a carga de um dia.'], b: [['Abrir a mais antiga', 'tarefa', l[0].id]] };
  }
  const PARAR = /^(d[aeo]s?|n[ao]s?|em|eu|me|ao|os?|as?|um|uma|se|com|que|para|por|minha|meu|como|quero|preciso|posso|entrevistas?|provas?|ajud[ae]r?|prepar[aoe]r?|preparo|estud[ao]r?|o|e|voce|kai|sobre|melhor|bem|tecnica)$/;
  // Preparo de entrevista ou prova: o que já está no plano para aquele nome
  function preparo(s, o) {
    const w = s.split(/[^a-z0-9]+/).filter(x => x.length > 1 && !PARAR.test(x)); if (!w.length) return null;
    let l = CT.todas(o.D, o.M).filter(t => !t.del && !t.livre && t.d >= o.hoje && !feito(o.M, t.id) && w.some(x => new RegExp('(^|[^a-z0-9])' + x + '($|[^a-z0-9])').test(N(t.t)))).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.ord - b.ord)); const ini = l.filter(t => w.some(x => N(t.t).startsWith(x + ':'))); if (ini.length) l = ini;
    l = l.filter((t, i) => l.findIndex(y => N(semTempo(y.t)) === N(semTempo(t.t))) === i); if (!l.length) return null;
    return { p: ['O seu preparo já está no plano:', ...l.slice(0, 5).map(t => '- ' + M1(dia(t.d, o.hoje)) + ': ' + semTempo(t.t) + '.'), /entrevista/.test(s) ? 'Quer adiantar? Abra a primeira ou treine uma pergunta agora.' : 'Quer adiantar? Abra a primeira.'], b: [['Abrir a primeira', 'tarefa', l[0].id], ...(/entrevista/.test(s) ? [['Treinar uma pergunta', 'pergunta', 'Me faça uma pergunta de entrevista']] : [])] };
  }
  // Onde fica cada coisa: [palavras, resposta, rótulo, tela]
  const ONDE = [
    ['tempo|cliquei|cliques', 'O tempo por tela fica em Progresso, "Tempo e cliques".', 'Ver meu tempo', 'uso'], ['historico|ja fiz|que fiz', 'O que você já fez fica em Progresso, "Histórico dia a dia".', 'Ver o que já fiz', 'painel'],
    ['atualiza(?:cao|coes|do|da|r|ndo)|sincroni[a-z]+|novidades?|versao|versoes|salvos?', 'O que chegou, quando cada fonte foi lida e as versões dos sites ficam em Projetos, "Atualizações".', 'Ver atualizações', 'novo'],
    ['calendario|mes|semana que vem|prazos?', 'O calendário tem aba própria: semana, mês e ano, com compromissos dos seus dois e-mails, atividades, prazos e concursos.', 'Abrir o calendário', 'cal'], ['agenda', 'A agenda se liga em Progresso, "Semana, agenda e ajustes". Faça uma vez, no computador. A página mostra os 3 passos e só lê, não muda nada no Google.', 'Ir para a agenda', 'mais'],
    ['carta', 'A carta fica no fim do Mural.', 'Abrir o Mural', 'mural'], ['metas?|mural|objetivos?', 'As metas ficam no Mural.', 'Abrir o Mural', 'mural'], ['salesforce|sales force|datasus|data sus|tabnet|databricks|genie|power bi|powerbi|ferramentas?', 'O treino fica em Treinar, Ferramentas. A tela imita a de verdade: Salesforce, Databricks, DataSUS e Power BI.', 'Abrir as ferramentas', 'lab'], ['concursos?|anpd|receita federal|bacen|banco central', 'Os concursos ficam no fim do Calendário, com salário, datas e a minha opinião. Diga sim ou não em cada um.', 'Abrir o Calendário', 'cal'], ['sql|exercicios?', 'Os exercícios de SQL ficam em Treinar e abrem aqui mesmo.', 'Abrir os exercícios', 'sql'],
    ['ingles|espanhol|joule|raciocinio|cubo|treinos?|treinar|treino|perguntas', 'Todos os treinos ficam na aba Treinar, cada um com o botão de abrir.', 'Ir para Treinar', 'treinar'],
    ['projetos?|sites?', 'Seus projetos ficam na aba Projetos, com busca pelo nome.', 'Ver projetos', 'projetos'], ['notas?|atlas|segundo cerebro', 'As notas ficam no Atlas, separadas por área.', 'Abrir o Atlas', 'atlas'],
    ['quadro|cartao|cartoes|kanban|ideias?', 'O quadro fica dentro de Projetos.', 'Abrir o quadro', 'quadro'], ['revisao|semana|feriados?|ferias|viage[mn]s?', 'A revisão, os feriados e as viagens ficam em Progresso, "Semana, agenda e ajustes".', 'Abrir', 'mais']
  ];
  // A tarefa citada: entre aspas, ou a que divide mais palavras com a pergunta
  function qual(q, o) {
    const T = CT.todas(o.D, o.M).filter(t => !t.del && !t.livre && t.d >= soma(o.hoje, -14)), a = /["“]([^"”]{6,})["”]/.exec(q);
    if (a) { const x = N(a[1]).trim(), l = T.filter(t => N(semTempo(t.t)).trim() === x || N(t.orig || '').startsWith(x)); if (l.length) return l.find(t => t.d >= o.hoje) || l[0]; }
    const w = s => new Set(N(s).split(/[^a-z0-9]+/).filter(x => x.length > 2 && !/^(nao|sei|que|com|uma?|das?|dos?|por|ess[ea]s?|est[ea]s?|negocio|coisa|direito|nada|muito|atividade|tarefa|entendi|explique|explica|exemplo|como|fazer|faco|para|hoje|esta|essa|isso|primeiro|passo|pequeno|zero|minutos?)$/.test(x))), W = w(q);
    let m = null, n = 0; for (const t of T) { let k = 0; for (const x of w(t.t)) if (W.has(x)) k++; if (k > n || (k === n && k && m.d < o.hoje && t.d >= o.hoje)) { n = k; m = t; } }
    return n >= Math.min(2, W.size) && n ? m : null;
  }
  function explica(t, o) {
    const g = CT.guia(o.D, t) || {}, ps = g.ps || [], tm = TM.acha(t.t, true).slice(0, 2), p = [], b = [];
    p.push(M1(semTempo(t.t)) + '.');
    if (g.pq) p.push('Por que vale a pena: ' + g.pq);
    let cod = '';
    if (g.sql) { p.push('Exemplo pequeno: a tabela clientes diz que o código 1 é a Farmácia Sol. A tabela vendas diz que o código 1 gastou 500. Para ver o nome e o valor juntos, você liga as duas pelo código:'); cod = 'SELECT c.nome, v.valor\nFROM vendas v\nJOIN clientes c ON c.id = v.cliente_id;'; }
    const dep = [];
    if (ps.length) { dep.push('Comece por aqui, leva 2 minutos: ' + ps[0]); ps.slice(1).forEach((x, i) => dep.push('- ' + (i + 2) + '. ' + x)); }
    else { tm.forEach(x => dep.push(x.n + ': ' + x.o + ' Exemplo: ' + x.e)); dep.push('Comece por aqui, leva 2 minutos: abra uma folha e escreva, com as suas palavras, o que precisa estar pronto no fim.'); }
    dep.push('Você terminou quando: ' + (g.fim || 'consegue dizer em uma frase o que mudou.'));
    if (g.sql) b.push(['Abrir os exercícios', 'sql', g.sql]);
    b.push(['Abrir a atividade', 'tarefa', t.id]);
    if (g.sql) b.push(['O que é JOIN?', 'pergunta', 'O que é JOIN?']); else tm.slice(0, 1).forEach(x => b.push(['O que é ' + x.n + '?', 'pergunta', 'O que é ' + x.n + '?']));
    return { p, cod, dep, b };
  }
  function agora(q, o) {
    const l = abertas(o, o.hoje), m = /(\d+)\s*(min|h)/.exec(N(q)), tenho = m ? +m[1] * (m[2] === 'h' ? 60 : 1) : 0;
    if (!l.length) { const a = CT.doDia(o.D, o.M, o.hoje).some(t => t.livre); return { p: [a ? 'Hoje é dia de descanso no seu plano. Descansar também conta.' : 'As atividades de hoje estão feitas. Pode parar por aqui.', 'Se quiser fechar bem o dia, marque como foi nas 6 áreas da vida. Leva 1 minuto.'], b: [['Marcar como foi o dia', 'vai', 'hoje']] }; }
    const cabe = tenho ? l.find(t => (min(t.t) || 15) <= tenho) : l[0], t = cabe || l[0], g = CT.guia(o.D, t) || {}, p = [];
    p.push('Agora: ' + semTempo(t.t) + (min(t.t) ? ', ' + dura(min(t.t)) : '') + '.');
    if (tenho && !cabe) p.push('Ela não cabe em ' + dura(tenho) + '. Faça só o primeiro passo e pare: começar já conta.');
    if (g.ps) p.push('Primeiro passo: ' + g.ps[0]);
    if (l.length > 1) p.push('Depois' + (l.length > 2 ? ', nesta ordem' : '') + ': ' + l.filter(x => x !== t).map(x => semTempo(x.t)).join('; ') + '.');
    return { p, b: [['Começar', 'tarefa', t.id], ['Não entendi, me explique', 'pergunta', 'Não entendi esta atividade: "' + semTempo(t.t) + '"']] };
  }
  function doDia(d, o) {
    const l = CT.doDia(o.D, o.M, d), ag = eventos(o).filter(e => e.d <= d && e.f >= d), p = [M1(dia(d, o.hoje)) + ':'];
    if (l.length) l.forEach(t => p.push('- ' + semTempo(t.t) + (min(t.t) ? ' (' + dura(min(t.t)) + ')' : '') + (feito(o.M, t.id) ? ', feita' : '') + '.')); else p.push('- Nenhuma atividade no plano.');
    ag.forEach(e => p.push('- Agenda: ' + e.t + (e.h ? ', ' + e.h : '') + '.'));
    const x = l.find(t => !t.livre && !feito(o.M, t.id)); return { p, b: x ? [['Ver como fazer a primeira', 'tarefa', x.id]] : [] };
  }
  const eventos = o => ((o.M.agenda_copia || {}).ev || []).map(e => ({ d: e.d, f: e.f || e.d, h: e.dia ? '' : e.h, t: String(e.t) }));
  function quando(q, o) {
    const w = N(q).replace(/\bcomec(o|a|ar)\b/, 'inicio').split(/[^a-z0-9]+/).filter(x => x.length > 1 && !/^(n[ao]s?|em|eu|d[aeo]|ao|[eo]s|as|um|se|vou|la|quando|qual|dia|data|hora|horario|que|vai|ser|comeca|minha|meu|tenho|proxim[ao]|para|com|das?|dos?|uma?|sera|esta|marcad[ao]|agenda|compromissos?|falta|faltam|quantos|dias|ate|entrevistas?|provas?)$/.test(x)), gen = /entrevista|prova/.exec(N(q));
    const l = [...eventos(o).map(e => ({ d: e.d, f: e.f, t: e.t + (e.h ? ', ' + e.h : '') })), ...(o.D.marcos || []).map(m => ({ d: m[0], f: m[0], t: m[1] })), ...CT.todas(o.D, o.M).filter(t => !t.del && !t.livre && /entrevista|prova|aula|exame/.test(N(t.t)) && !/treino|simulado|ensaiar|preparar|refazer/.test(N(t.t))).map(t => ({ d: t.d, f: t.d, t: semTempo(t.t) }))].filter(e => e.f >= o.hoje);
    const v = l.map(e => { const s = N(e.t), k = w.filter(x => new RegExp('(^|[^a-z0-9])' + x + (x.length < 4 ? '(?![a-z0-9])' : '')).test(s)).length; return [w.length ? k : gen && s.includes(gen[0]) ? 1 : !gen ? 1 : 0, e]; }).filter(x => x[0] >= Math.max(1, Math.ceil(w.length / 2)) && (!gen || N(x[1].t).includes(gen[0])));
    if (!v.length) return gen || w.length ? { p: ['Não achei ' + (gen ? gen[0] + ' ' : 'nada ') + (w.length ? 'com "' + w.join(' ') + '" ' : '') + 'na sua agenda nem no plano, daqui para a frente.', 'Pode estar com outro nome. Confira no Google Agenda antes de contar com isso.'], b: [['Ver minha semana', 'pergunta', 'O que tenho na semana?']] } : null;
    const ms = !gen && v.filter(x => (o.D.marcos || []).some(m => m[0] === x[1].d && m[1] === x[1].t)); if (ms && ms.length) v.splice(0, v.length, ...ms);
    const mx = Math.max(...v.map(x => x[0])), vistos = new Set(), r = v.filter(x => x[0] === mx).map(x => x[1]).sort((a, b) => (a.d < b.d ? -1 : 1)).filter(e => { const k = e.d + '|' + (w[0] || N(e.t).replace(/[^a-z0-9]+/g, ' ').slice(0, 8)); return !vistos.has(k) && vistos.add(k); }).slice(0, 4);
    return { p: r.map(e => (r.length > 1 ? '- ' : '') + e.t + ': ' + dia(e.d, o.hoje) + (faltam(e.d, o.hoje) > 1 ? ', faltam ' + faltam(e.d, o.hoje) + ' dias' : '') + '.').concat((o.M.agenda_copia || {}).em ? ['Olhei a cópia da sua agenda de ' + o.M.agenda_copia.em.slice(8) + '/' + o.M.agenda_copia.em.slice(5, 7) + '. Se mudou depois, confira lá.'] : []), b: [] };
  }
  function metas(o) {
    return { p: ['Suas metas de 2027:', ...(o.D.metas || []).map(g => { const v = (o.M['g_' + g.id] || {}).v; return '- ' + g.n + '. Meta: ' + (g.mt || g.ate + (g.u || '') + ' ' + g.m) + '. Está em ' + (v == null ? g.de : v) + ' de ' + g.ate + (g.u || '') + '.'; }), 'Meta anda por atividade. Faça a de hoje e ela anda.'], b: [['Ver no Mural', 'vai', 'mural'], ['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] };
  }
  const ENT = ['Fale sobre você em até 90 segundos.', 'Conte uma vez em que você convenceu alguém que pensava diferente.', 'Qual foi o erro que mais ensinou você?', 'Como você decide o que fazer primeiro quando tudo é urgente?', 'Conte um projeto em que o número mudou uma decisão.', 'Por que esta empresa e por que esta vaga?', 'Como você explica um painel para quem não é de dados?', 'Conte uma situação em que o dado estava errado. O que você fez?', 'Onde você quer estar em 3 anos?', 'O que você faria nos primeiros 30 dias?'];
  // Conferência simples da resposta de entrevista: tamanho, número, "eu" e final
  function confere(t) {
    const w = t.trim().split(/\s+/).filter(Boolean).length, s = N(t), l = [];
    l.push(w < 40 ? 'Curta demais: ' + w + ' palavras. Falta contar o que aconteceu.' : w > 200 ? 'Longa: ' + w + ' palavras passam de 90 segundos. Corte o contexto.' : 'Tamanho bom: ' + w + ' palavras cabem em 90 segundos.');
    l.push(/\d/.test(t) ? 'Tem número. Diga também com o que ele se compara.' : 'Falta um número: quanto era, quanto ficou, em quanto tempo.');
    l.push(/\b(eu|fiz|criei|propus|decidi|montei|organizei|convenci|analisei|mostrei|liderei|reduzi|i|my)\b/.test(s) ? 'Dá para ver o que você fez.' : 'Não aparece o que você fez. Troque "a gente" por "eu".');
    l.push(/\b(resultado|aprendi|reduz|aument|melhor|economi|ganh|passou|caiu|subiu|result|learned)/.test(s) ? 'Tem um final. Bom.' : 'Falta o final: o que mudou por causa disso.');
    return l;
  }
  const PERG = [['p1', 'Como foi 2026 de verdade? O que você viveu e do que se orgulha?', 'Este ano, '], ['p2', 'Em dezembro de 2027, o que você quer ter feito?', 'Eu quero ter '], ['p3', 'O que dá medo ou pode atrapalhar?', 'Tenho medo de '], ['p4', 'Se algo der errado, o que você diria a você mesmo, com carinho?', 'Lembre que ']];
  // Junta as respostas dele, sem inventar nada
  function carta(r, o) {
    const pt = s => { s = String(s || '').trim(); return s && M1(s) + (/[.!?]$/.test(s) ? '' : '.'); }, d = o.hoje.split('-'), a = [];
    a.push('Alexandre,', 'Escrevo em ' + d[2] + '/' + d[1] + '/' + d[0] + ', para você ler em dezembro de 2027.');
    if (r.p1) a.push(pt(r.p1)); if (r.p2) a.push('Quando penso no fim de 2027: ' + pt(r.p2));
    const m = (o.D.metas || []).map(g => '- ' + (g.mt || g.n)); if (m.length) a.push('As metas que escrevi:\n' + m.join('\n'));
    if (r.p3) a.push('Hoje, o que pesa: ' + pt(r.p3)); if (r.p4) a.push(pt(r.p4));
    a.push('Antes de julgar o ano, responda três coisas: o que funcionou, o que você parou de fazer e quem estava ao seu lado.', 'Um abraço de quem você era,\nAlexandre'); return a.join('\n\n');
  }
  const AJUDA = () => ({ p: ['Eu sou o Kai. O nome vem de kaizen: melhorar um pouco todo dia.', 'Respondo na hora, sem gastar pergunta:', '- o que fazer agora, hoje, amanhã e na semana;', '- como fazer uma atividade, passo a passo;', '- o que quer dizer uma palavra difícil;', '- quando é uma entrevista, prova ou compromisso;', '- como estão as suas metas;', '- treino de entrevista e a carta para 2027.', 'O que pede raciocínio, como comparar ou criticar um plano, vai para a IA, que tem 45 perguntas por dia. Eu não envio mensagem nem mudo nada sozinho.'], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?'], ['Como uso esta página?', 'pergunta', 'Como uso esta página?']] });
  const USO = () => ({ p: ['São sete abas:', '- Hoje: o que fazer agora. Toque no nome da atividade para ver como.', '- Calendário: semana, mês e ano, com compromissos dos seus dois e-mails, atividades, prazos e concursos.', '- Mural: seus objetivos, metas e a carta.', '- Atlas: tudo o que você sabe, por área.', '- Treinar: perguntas, SQL e telas iguais às do Salesforce, Databricks, DataSUS e Power BI.', '- Projetos: os links de tudo o que você criou.', '- Progresso: quanto tempo você usou e o que já fez.', 'Marcou errado? Toque em Desfazer. Mudou de ideia? Abra a atividade e escolha "Mudar esta atividade".', 'Só vai usar uma coisa hoje? Use a aba Hoje.'], b: [['Ir para Hoje', 'vai', 'hoje']] });
  // Uma explicação por tela: para que serve, o primeiro toque e quando voltar
  const TELA = {
    hoje: ['Hoje mostra só o que fazer agora.', 'Toque no nome da primeira atividade para ver o passo a passo. Terminou? Toque em "Já fiz".', 'Volte uma vez por dia, no mesmo horário.'],
    cal: ['O Calendário junta seus compromissos, os passos do plano e o dia em que cada meta chega.', 'Toque em um dia da faixa para ver tudo o que tem nele. Em "Filtrar", escolha um assunto para ver só ele.', 'Olhe no domingo, para ver a semana. Em "Ano" você vê até dezembro de 2027.'],
    tarefa: ['Esta tela explica uma atividade: por que fazer, os passos e como saber que terminou.', 'Leia só o primeiro passo e faça. Depois volte para o segundo.', 'Quer trocar o texto, o tempo ou o dia? Use "Mudar esta atividade".'],
    mural: ['O Mural mostra aonde você quer chegar em 2027.', 'Escolha uma meta e leia de cima para baixo: objetivo, meta, atividades. "Concluí 1" conta uma entrega pronta da meta, como uma prova feita.', 'Volte uma vez por semana. No dia a dia, a aba Hoje basta.'],
    atlas: ['O Atlas mostra o que você já registrou, em seis áreas. Cada pedra é uma área.', 'Toque em uma pedra para ver as notas dela. Toque em uma nota para ver com o que ela se liga.', 'Serve para achar algo antigo ou se lembrar do que já fez.'],
    treinar: ['Aqui você pratica, em rodadas curtas. Em Ferramentas, a tela imita o Salesforce, o Databricks, o DataSUS e o Power BI.', 'Toque em "Começar" para responder 5 perguntas. Leva uns 3 minutos.', 'Uma pergunta só conta como aprendida quando você acerta em três dias diferentes.'],
    sql: ['Aqui você escreve SQL sem instalar nada.', 'Leia a pergunta, toque nas palavras que completam a consulta e depois em Run. Travou? Abra "Como pensar".', 'As tabelas são inventadas, então pode errar à vontade.'],
    bd: ['A trilha da BD lista o que você vai usar no trabalho novo.', 'Marque só o que você já faz sem ajuda.', 'O que ficar sem marca é o que vale estudar primeiro.'],
    projetos: ['Aqui ficam os links de tudo o que você já criou.', 'Toque em "Abrir" no que você usa. Procura outro? Escreva o nome na busca.', 'Não precisa ler tudo. É uma gaveta, não uma lista de tarefas.'],
    quadro: ['O quadro mostra o que está para fazer, em andamento e pronto.', 'Puxe um cartão só quando terminar o anterior.', 'Poucos cartões em andamento fazem tudo andar mais rápido.'],
    painel: ['Aqui você vê se está avançando. Arraste a régua para ver o que fez em cada dia.', 'Fez um treino fora da Central? Toque em "Fiz hoje" ao lado dele.', 'Olhe no domingo. Durante a semana, faça em vez de olhar.'],
    uso: ['Esta tela conta quanto tempo você passou em cada parte da Central.', 'Leia só a primeira frase grande: ela diz se você treinou ou só organizou.', 'A revisão das 7h33 usa estes números para melhorar o site.'],
    novo: ['Aqui você vê o que mudou e de quando é cada informação.', 'Olhe primeiro as fontes: "Em dia" está certo, "Atrasada" quer dizer que a leitura não rodou.', 'Nas versões, peça para voltar a uma antiga se não gostou da nova.'],
    mais: ['Aqui você fecha a semana e ajusta feriados, viagens e agenda.', 'No domingo, responda às três perguntas do começo. Leva 20 minutos.', 'O resto você só mexe quando a rotina mudar.']
  };
  const PENSAR = /contraponto|red team|critic|vale a pena|\bdevo\b|deveria|melhor (opcao|forma|jeito)|planej|prioriz|estrateg|reorganiz|\bmonte\b|\bescreva\b|corrija|traduz/;
  function responde(q0, o) {
    const s = solta(q0).replace(/\b(primeira|segunda|terceira) (entrevista|prova)/, '$2'), c = s.length, q = /["\u201c]/.test(q0) ? q0 : s;
    if (/^(muito )?(obrigad[ao]|valeu|brigad[ao]|tchau|ate (mais|logo|amanha)|ok|blz|beleza|legal|perfeito)\b[\s!.]*(kai)?[\s!.]*$/.test(s)) return { p: ['Por nada. Um passo por vez.'], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] };
    if (/me matar|suicid|nao quero (mais )?viver|vontade de morrer|tirar minha vida/.test(s)) return { p: ['Isso é sério e você não precisa passar por isso sozinho.', 'Ligue agora para o CVV, no 188. É gratuito e atende 24 horas. Em perigo imediato, ligue 192.', 'Chame também uma pessoa de confiança e fique perto dela.'], b: [] };
    if (/^que dia (e|estamos)( hoje)?\W*$|^(hoje e )?que dia e hoje\W*$|dia da semana e hoje/.test(s)) return { p: ['Hoje é ' + SEM[new Date(o.hoje + 'T12:00:00Z').getUTCDay()] + ', ' + o.hoje.slice(8) + '/' + o.hoje.slice(5, 7) + '/' + o.hoje.slice(0, 4) + '.'], b: [['O que tenho hoje?', 'pergunta', 'O que tenho hoje?']] };
    if (/^que horas sao( agora)?\W*$/.test(s)) { const t = new Date(); return { p: ['São ' + t.getHours() + 'h' + String(t.getMinutes()).padStart(2, '0') + ' neste aparelho.'], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] }; }
    if (/\b(medo|nervos[oa]|ansios[oa]|insegur[oa]|desistir)\b|nao vou (dar conta|conseguir)/.test(s) && !/carta|entrevista de/.test(s) && c < 120) { const t = abertas(o, o.hoje)[0]; return { p: ['Faz sentido sentir isso quando a coisa importa.', 'Separe em dois: o que depende de você hoje e o que não depende. Hoje só cabe o primeiro.', t ? 'De você, hoje, depende isto: ' + semTempo(t.t) + '. Só o começo já vale.' : 'Hoje não há nada aberto no plano. Descansar também é cuidar disso.', 'Se durar vários dias, converse com alguém de confiança ou leve para a terapia.'], b: t ? [['Fazer só 2 minutos', 'tarefa', t.id]] : [] }; }
    if (/voce e (uma? )?(pessoa|gente|humano|robo|ia|real|de verdade)/.test(s)) return { p: ['Não sou uma pessoa. Sou um programa desta página, e posso errar.', 'Quase tudo eu leio do seu plano e da cópia da sua agenda. Data importante, confira também no Google Agenda.'], b: [] };
    if (/^(oi|ola|bom dia|boa (tarde|noite)|e ai|hey)\b[\s!.?]*(kai)?[\s!.?]*$/.test(s)) { const r = agora('', o); return { ...r, p: ['Oi! ' + r.p[0], ...r.p.slice(1)] }; }
    if (/(nesta|nessa|esta|essa|dessa|desta) (tela|aba|parte)|(o que|para que) .{0,12}(isso|isto) aqui/.test(s) && c < 90) { const t = TELA[o.tela || 'hoje'] || TELA.hoje; return { p: ['Para que serve: ' + t[0], 'O que fazer: ' + t[1], t[2]], b: o.tela && o.tela !== 'hoje' ? [['Ir para Hoje', 'vai', 'hoje']] : [] }; }
    if (/quem e voce|o que voce (faz|sabe)|como voce (ajuda|funciona)|^ajuda\W*$|^kai\W*$/.test(s)) return AJUDA();
    if (/(como|onde).{0,14}(uso|usa|usar|funciona|mexo|mexer).{0,14}(pagina|site|central|app|aplicativo|isso|aqui)|para que serve.{0,10}(pagina|site|central|app)/.test(s)) return USO();
    if (/desfaz|desmarc|marquei (errado|sem querer)|(apag|edit|mud|mov|tir|adi|remarc)[a-z]{1,3}\b.{0,20}(atividade|tarefa|marcacao)/.test(s)) return { p: ['Para desfazer o que marcou hoje: na aba Hoje, toque em Desfazer ao lado do passo. De outro dia: Progresso, "Histórico dia a dia", Desfazer.', 'Para mudar o texto, o tempo ou o dia: toque no nome da atividade e depois em "Mudar esta atividade". Lá também dá para tirar do plano.', 'O que você tira fica guardado em Progresso, Semana e ajustes.'], b: [['Ir para Hoje', 'vai', 'hoje']] };
    if (/\b(cri|adicion|acrescent|coloc|inclu|bot)[a-z]{1,3}\b.{0,16}(atividade|tarefa)/.test(s)) return { p: ['Na aba Hoje, abra "Pôr uma atividade no plano". Escreva o que fazer, os minutos, o dia e a meta.', 'Regra sua: no máximo três por dia. Se uma entra, outra sai.'], b: [['Ir para Hoje', 'vai', 'hoje']] };
    if (/\b(tv|televisao)\b/.test(s) && c < 90) return { p: ['Na TV, abra o navegador dela e entre em alexandrewang.vercel.app/central/tv.html, com o mesmo e-mail e senha.', 'Se o navegador da TV não abrir, projete a tela do computador: no Windows, aperte a tecla Windows junto com a letra K e escolha a TV.', 'Na TV de verdade isso ainda não foi testado.'], b: [['Abrir o Mural', 'vai', 'mural']] };
    if ((/\bonde\b/.test(s) || /\b(lig|conect|sincroniz)[a-z]{1,3}\b.{0,14}(agenda|calendario)/.test(s)) && !/endereco|rua\b|lugar/.test(s) && c < 90) { const x = ONDE.find(l => new RegExp('\\b(' + l[0] + ')\\b').test(s)); if (x) return { p: [x[1]], b: [[x[2], 'vai', x[3]]] }; }
    if (/\b(endereco|que rua|qual rua|onde (fica|e))\b/.test(s) && c < 90) {
      const w = s.split(/[^a-z0-9]+/).filter(x => x.length > 1 && !PARAR.test(x) && !/^(endereco|qual|onde|fica|rua|lugar|dia|primeiro)$/.test(x)), nd = d => ((o.D.dias || []).find(x => x.d === d) || {}).n || '';
      const t = w.length && CT.todas(o.D, o.M).find(x => !x.del && x.d >= o.hoje && /\b(rua|avenida|av\.|praca|alameda)/.test(N(x.t)) && w.every(y => new RegExp('(^|[^a-z0-9])' + y + '($|[^a-z0-9])').test(N(x.t + ' ' + nd(x.d))))); return t ? { p: [semTempo(t.t) + '.', 'É para ' + dia(t.d, o.hoje) + '. Confira no e-mail antes de sair.'], b: [['Abrir a atividade', 'tarefa', t.id]] } : { p: ['Não achei esse endereço no seu plano.', 'Procure no convite da agenda ou no e-mail.'], b: [] };
    }
    if (/(acumul|nao (fiz|fizer|faco|terminei|consegui)|deixei de fazer|dia anterior)/.test(s) && c < 95) return { p: ['Não acumula em um dia só. Todo dia de manhã, o que ficou vai para o próximo dia com tempo livre, uma atividade por dia.', 'Se não couber antes do prazo, ou se já mudou três vezes, eu pergunto a você na aba Hoje.', 'À noite, em "Fechar o dia", diga se rendeu e o que atrapalhou. Cansaço ou falta de tempo deixam o dia seguinte mais leve.'], b: [['Ir para Hoje', 'vai', 'hoje']] };
    if (/(estou|esta|tem|tenho|ficou|ficaram).{0,14}(atrasad|para tras|pendente|acumulad)|^atrasad/.test(s) && c < 90) return atrasadas(o);
    if (/(posso|quero|vou|preciso) (descansar|parar|folgar|dormir)|dia de folga/.test(s) && c < 90) { const l = abertas(o, o.hoje); return { p: l.length ? ['Pode. Um dia sem marcar não zera a sua sequência. Dois seguidos, sim.', 'Se quiser ficar leve, faça só 10 minutos da primeira. Ou passe a atividade para outro dia, sem dobrar a carga de amanhã.'] : ['Pode. Não há nada aberto no plano de hoje.'], b: l.length ? [['Passar para outro dia', 'tarefa', l[0].id]] : [] }; }
    if (/^nao entend\w*( (nada|tudo|direito|bem))?\W*$/.test(s)) return { p: ['Sem problema. O que ficou confuso?'], b: [['Esta tela', 'pergunta', 'O que faço nesta tela?'], ['A atividade de hoje', 'pergunta', 'Não entendi a atividade de hoje'], ['A Central inteira', 'pergunta', 'Como uso esta página?']] };
    if (/\b(o que|quais|quanto|quantas)\b.{0,24}\b(fiz|estudei|marquei|treinei)\b/.test(s) && !/sem querer|errado|cliquei/.test(s) && c < 90) { if (/\bsemana\b/.test(s)) return fizSemana(o); const d = qualDia(s, o.hoje); return fiz(d && d <= o.hoje ? d : /\b(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b/.test(s) && d ? soma(d, -7) : o.hoje, o); }
    if (/entrevista|prova/.test(s) && /ajud|prepar|estud/.test(s) && !/pergunt|simul|corrij/.test(s) && c < 110) { const x = preparo(s, o); if (x) return x; }
    if (/\bcarta\b/.test(s) && !/apresentacao|recrutador|vaga/.test(s)) return { p: ['A carta é para o Alexandre de dezembro de 2027. Serve para você comparar o que queria com o que aconteceu.', 'Responda a 4 perguntas, uma ou duas frases cada. Eu junto tudo com as suas metas, sem inventar nada. Fica só com você.'], form: 'carta', b: [] };
    if (/entrevista/.test(s) && /pergunt|trein|simul|pratic/.test(s) && c < 140) { const i = o.sorteio == null ? Math.floor(Math.random() * ENT.length) : o.sorteio, m = (o.D.melhorar || [])[i % Math.max(1, (o.D.melhorar || []).length)]; return { p: ['Pergunta: ' + ENT[i % ENT.length], 'Monte em três partes: a conclusão, um exemplo com número e o que mudou. Até 90 segundos.', ...(m ? ['Seu ponto a cuidar: ' + m[0] + '. ' + m[2]] : [])], form: 'entrevista', pergunta: ENT[i % ENT.length], b: [] }; }
    if (/nao entend|nao sei (como )?fazer|como (eu )?(faco|faz|fazer|comeco)|me expli|explique|explica|passo a passo|travei nes/.test(s) && !/^o que e\b/.test(s) && !(/o que (e|sao|significa|quer dizer)\b/.test(s) && TM.acha(s, false).length)) {
      const t = qual(q, o); if (t) return explica(t, o);
      const tm = TM.acha(q, false).filter(x => x.n !== 'Objetivo, meta e atividade'); if (tm.length && !/atividade|tarefa/.test(s)) return termo(tm);
      if (/atividade|tarefa|hoje|isso|isto/.test(s)) { const l = abertas(o, o.hoje); if (l.length) return explica(l[0], o); const pr = CT.todas(o.D, o.M).filter(x => !x.del && !x.livre && x.d > o.hoje && !feito(o.M, x.id)).sort((a, b) => (a.d < b.d ? -1 : 1))[0]; if (pr) { const r = explica(pr, o); r.p.unshift('Hoje está tudo feito. A próxima é ' + dia(pr.d, o.hoje) + ':'); return r; } }
    }
    if (/(o que|oq|q) (e|sao|significa|quer dizer)\b|significado|diferenca entre|qual (e )?a diferenca|para que serve|defin/.test(s) && c < 160) { const tm = TM.acha(q, false); if (tm.length) return termo(tm.slice(0, 3)); }
    if (c < 26 && !PENSAR.test(s) && !/quando|que dia|data|hora/.test(s)) { const tm = TM.acha(q, false); if (tm.length === 1 && tm[0].n !== 'Objetivo, meta e atividade') return termo(tm); }
    if (PENSAR.test(s)) return null;
    if (/\bquando\b|que dia|quanto (tempo )?falta|faltam? quantos|qual (e )?(a |o )?(data|horario|hora)|que horas|quantos dias (faltam?|ate|para)|proxim[ao]s? (entrevista|prova|compromisso)/.test(s)) { const r = quando(q, o); if (r) return r; }
    if (c < 60 && !/\b(se|porque|por que|problema)\b/.test(s) && /\b(tem|tenho|faco|fazer|plano|agenda|compromisso|marcado|vai ter|como (esta|fica|vai ser))\b|^(e )?(n[ao] |dia )?\S+( que vem)?\W*$/.test(s) || /^(o que|e|como|qual|me|mostr\w*|ver)?\b.{0,20}amanha/.test(s) && c < 60 && !/\b(se|porque|por que|problema)\b/.test(s)) { const d = qualDia(s, o.hoje); if (d) return d < o.hoje ? fiz(d, o) : doDia(d, o); if (/\bdia \d|\d\s*\/\s*\d/.test(s)) return { p: ['Essa data não existe no calendário. Confira o dia e o mês.'], b: [['Ver minha semana', 'pergunta', 'O que tenho na semana?']] }; }
    if (/semana/.test(s) && /o que|tenho|como (esta|ficou)|mostr|plano/.test(s) && c < 90) { const p = []; for (let i = 0; i < 7; i++) { const d = soma(o.hoje, i), l = CT.doDia(o.D, o.M, d); if (l.length) p.push('- ' + M1(dia(d, o.hoje)) + ': ' + l.map(t => semTempo(t.t) + (feito(o.M, t.id) ? ' (feita)' : '')).join('; ') + '.'); } return { p: ['Os próximos 7 dias:', ...p], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] }; }
    if (/cansad|preguica|sem (vontade|animo|energia|tempo)|desanim|procrastin|nao consigo comecar|travad/.test(s) && c < 160) { const l = abertas(o, o.hoje), t = l[0], g = t && CT.guia(o.D, t); return { p: ['Tudo bem. Então faça o menor pedaço que existe.', t ? 'Só isto: ' + (g && g.ps ? g.ps[0] : 'abra "' + semTempo(t.t) + '" e leia por 2 minutos.') : 'Hoje já está feito. Descanse sem culpa.', 'Depois de 2 minutos você pode parar. Se continuar, ótimo. Se parar, o dia já contou.', 'Se o cansaço for de vários dias, o plano é que está pesado: mova uma atividade em vez de se cobrar.'], b: t ? [['Fazer só 2 minutos', 'tarefa', t.id]] : [] }; }
    if (/(o que|q|oq)( eu)? (faco|tenho|tem|devo fazer|falta)|por onde (eu )?comec(o|ar)|e agora\b|\bagora\b.*\b(faco|fazer)|proximo passo|tenho \d+ ?(min|h)/.test(s) && c < 120) return /\bhoje\b/.test(s) && !/faco|fazer|comeco|agora/.test(s) ? doDia(o.hoje, o) : agora(q, o);
    if (/\bmetas?\b|\bobjetivos?\b/.test(s) && c < 80) return /diferenca/.test(s) ? termo(TM.acha('meta')) : metas(o);
    return null;
  }
  const termo = l => ({ p: l.flatMap(t => [t.n + ': ' + t.o, 'Exemplo: ' + t.e]), b: [] });
  // Quando a IA não responde: o mais perto que existe
  const reserva = (q, o) => { const t = TM.acha(q, true).slice(0, 2); if (t.length) return { ...termo(t), perto: true }; const x = qual(q, o); return x ? { ...explica(x, o), perto: true } : null; };
  const api = { TELA, solta, qualDia, responde, reserva, confere, carta, PERG, ENT };
  if (node) module.exports = api; else raiz.CentralPronto = api;
})(typeof window !== 'undefined' ? window : globalThis);
