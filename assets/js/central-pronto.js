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
    if (g.sql) b.push(['Abrir o exercício ' + g.sql[0], 'sql', g.sql]);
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
    const v = l.map(e => { const s = N(e.t), k = w.filter(x => new RegExp('(^|[^a-z0-9])' + x).test(s)).length; return [w.length ? k : gen && s.includes(gen[0]) ? 1 : !gen ? 1 : 0, e]; }).filter(x => x[0] >= Math.max(1, Math.ceil(w.length / 2)) && (!gen || N(x[1].t).includes(gen[0])));
    if (!v.length) return gen || w.length ? { p: ['Não achei ' + (gen ? gen[0] + ' ' : 'nada ') + (w.length ? 'com "' + w.join(' ') + '" ' : '') + 'na sua agenda nem no plano, daqui para a frente.', 'Pode estar com outro nome. Confira no Google Agenda antes de contar com isso.'], b: [['Ver minha semana', 'pergunta', 'O que tenho na semana?']] } : null;
    const mx = Math.max(...v.map(x => x[0])), vistos = new Set(), r = v.filter(x => x[0] === mx).map(x => x[1]).sort((a, b) => (a.d < b.d ? -1 : 1)).filter(e => { const k = e.d + '|' + (w[0] || N(e.t).slice(0, 8)); return !vistos.has(k) && vistos.add(k); }).slice(0, 4);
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
  const USO = () => ({ p: ['São seis abas:', '- Hoje: o que fazer agora. Toque no nome da atividade para ver como.', '- Mural: seus objetivos, metas e a carta.', '- Atlas: tudo o que você sabe, por área.', '- Treinar: perguntas rápidas e exercícios de SQL.', '- Projetos: os links de tudo o que você criou.', '- Progresso: quanto tempo você usou e o que já fez.', 'Marcou errado? Toque em Desfazer. Mudou de ideia? Abra a atividade e escolha "Mudar esta atividade".', 'Só vai usar uma coisa hoje? Use a aba Hoje.'], b: [['Ir para Hoje', 'vai', 'hoje']] });
  // Uma explicação por tela: para que serve, o primeiro toque e quando voltar
  const TELA = {
    hoje: ['Hoje mostra só o que fazer agora.', 'Toque no nome da primeira atividade para ver o passo a passo. Terminou? Toque em "Já fiz".', 'Volte uma vez por dia, no mesmo horário.'],
    tarefa: ['Esta tela explica uma atividade: por que fazer, os passos e como saber que terminou.', 'Leia só o primeiro passo e faça. Depois volte para o segundo.', 'Quer trocar o texto, o tempo ou o dia? Use "Mudar esta atividade".'],
    mural: ['O Mural mostra aonde você quer chegar em 2027.', 'Escolha uma meta e leia de cima para baixo: objetivo, meta, atividades. "Concluí 1" conta uma entrega pronta da meta, como uma prova feita.', 'Volte uma vez por semana. No dia a dia, a aba Hoje basta.'],
    atlas: ['O Atlas mostra o que você já registrou, em seis áreas. Cada pedra é uma área.', 'Toque em uma pedra para ver as notas dela. Toque em uma nota para ver com o que ela se liga.', 'Serve para achar algo antigo ou se lembrar do que já fez.'],
    treinar: ['Aqui você pratica, em rodadas curtas.', 'Toque em "Começar" para responder 5 perguntas. Leva uns 3 minutos.', 'Uma pergunta só conta como aprendida quando você acerta em três dias diferentes.'],
    sql: ['Aqui você escreve SQL sem instalar nada.', 'Leia a pergunta, escreva a consulta e toque em conferir. Travou? Abra a dica.', 'As tabelas são inventadas, então pode errar à vontade.'],
    bd: ['A trilha da BD lista o que você vai usar no trabalho novo.', 'Marque só o que você já faz sem ajuda.', 'O que ficar sem marca é o que vale estudar primeiro.'],
    projetos: ['Aqui ficam os links de tudo o que você já criou.', 'Toque em "Abrir" no que você usa. Procura outro? Escreva o nome na busca.', 'Não precisa ler tudo. É uma gaveta, não uma lista de tarefas.'],
    quadro: ['O quadro mostra o que está para fazer, em andamento e pronto.', 'Puxe um cartão só quando terminar o anterior.', 'Poucos cartões em andamento fazem tudo andar mais rápido.'],
    painel: ['Aqui você vê o que aprendeu e o que já fez.', 'Fez um treino fora da Central? Toque em "Fiz hoje" ao lado dele.', 'Olhe no domingo. Durante a semana, faça em vez de olhar.'],
    uso: ['Esta tela conta quanto tempo você passou em cada parte da Central.', 'Leia só a primeira frase grande: ela diz se você treinou ou só organizou.', 'A revisão das 7h33 usa estes números para melhorar o site.'],
    mais: ['Aqui você fecha a semana e ajusta feriados, viagens e agenda.', 'No domingo, responda às três perguntas do começo. Leva 20 minutos.', 'O resto você só mexe quando a rotina mudar.']
  };
  const PENSAR = /contraponto|red team|critic|vale a pena|\bdevo\b|deveria|melhor (opcao|forma|jeito)|planej|prioriz|estrateg|reorganiz|\bmonte\b|\bescreva\b|corrija|traduz/;
  function responde(q, o) {
    const s = N(q).trim(), c = s.length;
    if (/^(oi|ola|bom dia|boa (tarde|noite)|e ai|hey)\b[\s!.?]*(kai)?[\s!.?]*$/.test(s)) { const r = agora('', o); return { ...r, p: ['Oi! ' + r.p[0], ...r.p.slice(1)] }; }
    if (/(nesta|nessa|esta|essa|dessa|desta) (tela|aba|parte)|(o que|para que) .{0,12}(isso|isto) aqui/.test(s) && c < 90) { const t = TELA[o.tela || 'hoje'] || TELA.hoje; return { p: ['Para que serve: ' + t[0], 'O que fazer: ' + t[1], t[2]], b: o.tela && o.tela !== 'hoje' ? [['Ir para Hoje', 'vai', 'hoje']] : [] }; }
    if (/quem e voce|o que voce (faz|sabe)|como voce (ajuda|funciona)|^ajuda\W*$|^kai\W*$/.test(s)) return AJUDA();
    if (/(como|onde).{0,14}(uso|usa|usar|funciona|mexo|mexer).{0,14}(pagina|site|central|app|aplicativo|isso|aqui)|para que serve.{0,10}(pagina|site|central|app)/.test(s)) return USO();
    if (/desfaz|desmarc|marquei (errado|sem querer)|(apagar|editar|mudar|mover|tirar|adiar).{0,20}(atividade|tarefa|marcacao)/.test(s)) return { p: ['Para desfazer: na aba Hoje, abra "O que você já fez hoje" e toque em Desfazer.', 'Para mudar o texto, o tempo ou o dia: toque no nome da atividade e depois em "Mudar esta atividade". Lá também dá para tirar do plano.', 'O que você tira fica guardado em Progresso, Semana e ajustes.'], b: [['Ir para Hoje', 'vai', 'hoje']] };
    if (/\bcarta\b/.test(s) && !/apresentacao|recrutador|vaga/.test(s)) return { p: ['A carta é para o Alexandre de dezembro de 2027. Serve para você comparar o que queria com o que aconteceu.', 'Responda a 4 perguntas, uma ou duas frases cada. Eu junto tudo com as suas metas, sem inventar nada. Fica só com você.'], form: 'carta', b: [] };
    if (/entrevista/.test(s) && /pergunt|trein|simul|pratic/.test(s) && c < 140) { const i = o.sorteio == null ? Math.floor(Math.random() * ENT.length) : o.sorteio, m = (o.D.melhorar || [])[i % Math.max(1, (o.D.melhorar || []).length)]; return { p: ['Pergunta: ' + ENT[i % ENT.length], 'Monte em três partes: a conclusão, um exemplo com número e o que mudou. Até 90 segundos.', ...(m ? ['Seu ponto a cuidar: ' + m[0] + '. ' + m[2]] : [])], form: 'entrevista', pergunta: ENT[i % ENT.length], b: [] }; }
    if (/nao entend|nao sei (como )?fazer|como (eu )?(faco|faz|fazer|comeco)|me expli|explique|explica|passo a passo|travei nes/.test(s) && !/^o que e\b/.test(s)) {
      const t = qual(q, o); if (t) return explica(t, o);
      const tm = TM.acha(q, false).filter(x => x.n !== 'Objetivo, meta e atividade'); if (tm.length && !/atividade|tarefa/.test(s)) return termo(tm);
      if (/atividade|tarefa|hoje|isso|isto/.test(s)) { const l = abertas(o, o.hoje); if (l.length) return explica(l[0], o); const pr = CT.todas(o.D, o.M).filter(x => !x.del && !x.livre && x.d > o.hoje && !feito(o.M, x.id)).sort((a, b) => (a.d < b.d ? -1 : 1))[0]; if (pr) { const r = explica(pr, o); r.p.unshift('Hoje está tudo feito. A próxima é ' + dia(pr.d, o.hoje) + ':'); return r; } }
    }
    if (/(o que|oq|q) (e|sao|significa|quer dizer)\b|significado|diferenca entre|qual (e )?a diferenca|para que serve|defin/.test(s) && c < 160) { const tm = TM.acha(q, false); if (tm.length) return termo(tm.slice(0, 3)); }
    if (c < 26 && !PENSAR.test(s) && !/quando|que dia|data|hora/.test(s)) { const tm = TM.acha(q, false); if (tm.length === 1 && tm[0].n !== 'Objetivo, meta e atividade') return termo(tm); }
    if (PENSAR.test(s)) return null;
    if (/\bquando\b|que dia|qual (e )?(a |o )?(data|horario|hora)|que horas|quantos dias (falta|ate)|proxim[ao]s? (entrevista|prova|compromisso)/.test(s)) { const r = quando(q, o); if (r) return r; }
    if (/amanha/.test(s) && c < 90) return doDia(soma(o.hoje, 1), o);
    if (/semana/.test(s) && /o que|tenho|como (esta|ficou)|mostr|plano/.test(s) && c < 90) { const p = []; for (let i = 0; i < 7; i++) { const d = soma(o.hoje, i), l = CT.doDia(o.D, o.M, d); if (l.length) p.push('- ' + M1(dia(d, o.hoje)) + ': ' + l.map(t => semTempo(t.t) + (feito(o.M, t.id) ? ' (feita)' : '')).join('; ') + '.'); } return { p: ['Os próximos 7 dias:', ...p], b: [['O que eu faço agora?', 'pergunta', 'O que eu faço agora?']] }; }
    if (/cansad|preguica|sem (vontade|animo|energia|tempo)|desanim|procrastin|nao consigo comecar|travad/.test(s) && c < 160) { const l = abertas(o, o.hoje), t = l[0], g = t && CT.guia(o.D, t); return { p: ['Tudo bem. Então faça o menor pedaço que existe.', t ? 'Só isto: ' + (g && g.ps ? g.ps[0] : 'abra "' + semTempo(t.t) + '" e leia por 2 minutos.') : 'Hoje já está feito. Descanse sem culpa.', 'Depois de 2 minutos você pode parar. Se continuar, ótimo. Se parar, o dia já contou.', 'Se o cansaço for de vários dias, o plano é que está pesado: mova uma atividade em vez de se cobrar.'], b: t ? [['Fazer só 2 minutos', 'tarefa', t.id]] : [] }; }
    if (/(o que|q|oq)( eu)? (faco|tenho|devo fazer|falta)|por onde (eu )?comeco|e agora\b|\bagora\b.*\b(faco|fazer)|proximo passo|tenho \d+ ?(min|h)/.test(s) && c < 120) return /\bhoje\b/.test(s) && !/faco|comeco/.test(s) ? doDia(o.hoje, o) : agora(q, o);
    if (/\bmetas?\b|\bobjetivos?\b/.test(s) && c < 80) return /diferenca/.test(s) ? termo(TM.acha('meta')) : metas(o);
    return null;
  }
  const termo = l => ({ p: l.flatMap(t => [t.n + ': ' + t.o, 'Exemplo: ' + t.e]), b: [] });
  // Quando a IA não responde: o mais perto que existe
  const reserva = (q, o) => { const t = TM.acha(q, true).slice(0, 2); if (t.length) return { ...termo(t), perto: true }; const x = qual(q, o); return x ? { ...explica(x, o), perto: true } : null; };
  const api = { TELA, responde, reserva, confere, carta, PERG, ENT };
  if (node) module.exports = api; else raiz.CentralPronto = api;
})(typeof window !== 'undefined' ? window : globalThis);
