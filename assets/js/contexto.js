// Contexto da página para o mascote e o assistente: em que projeto, publicação ou seção o
// visitante está. Dá a frase do mascote, a saudação do chat e as sugestões de pergunta.
// Carregado pelo balao.js antes do avatar.js. Todo o texto é fixo; o título vem do <h1> da página.
(function () {
  if (window.ContextoSite) return;
  const en = document.documentElement.lang.startsWith('en');
  const caminho = location.pathname;
  const tipo = /\/projetos\//.test(caminho) ? 'projeto' : /\/publicacoes\//.test(caminho) ? 'publicacao' : 'inicio';
  const h1 = document.querySelector('h1');
  const titulo = h1 ? h1.textContent.replace(/\s+/g, ' ').trim().replace(/[.!?:]+$/, '').slice(0, 140) : document.title;

  const T = en ? {
    projeto: {
      fala: 'Want this project in 3 lines? Click me.',
      meio: 'Questions about this project? I can explain it simply.',
      ola: t => 'You are on the project "' + t + '". Ask about it, or about anything on the site.',
      chips: ['Summarize this project in 3 lines.', 'What problem does this project solve?', 'Which tools were used here and why?', 'What was the result for the business?']
    },
    publicacao: {
      fala: 'Short on time? I summarize this article.',
      meio: 'Got this far? Ask me how it works in practice.',
      ola: t => 'You are reading "' + t + '". Ask about it, or about anything on the site.',
      chips: ['Summarize this article in 3 lines.', 'Explain the main idea simply.', 'How does this apply at a real company?', 'Which project on the site connects to this?']
    },
    secoes: {
      experience: { fala: 'Three ways to read it. Or ask me about any job.', chips: ['What did he do at Sanofi?', 'What were his main results?', 'How did he get into supply chain?', 'Which tools does he use most?'] },
      achievements: { fala: 'Awards and certificates. Ask me which is the newest.', chips: ['Which awards has he received?', 'What is his most recent certification?', 'Which certifications relate to data and AI?'] },
      projects: { fala: 'Not sure where to start? I suggest a project.', chips: ['Which project should I look at first?', 'Which projects have a demo to try?', 'What is his most recent project?', 'Which project fits demand planning best?'] },
      publications: { fala: 'Videos and articles. Ask me what each one is about.', chips: ['What is his most recent publication?', 'Which article talks about inventory?', 'What does he write about?'] },
      contact: { fala: 'Liked it? Talk to Alexandre here.', chips: ['How can I contact him?', 'What kind of role is he looking for?', 'Which city is he in?'] }
    },
    inicio: { chips: ['What does he do in supply chain?', 'What is his most recent project?', 'Summarize his career in 3 lines.'] }
  } : {
    projeto: {
      fala: 'Quer este projeto em 3 linhas? Clique em mim.',
      meio: 'Dúvida sobre este projeto? Eu explico de um jeito simples.',
      ola: t => 'Você está no projeto "' + t + '". Pergunte sobre ele ou sobre qualquer parte do site.',
      chips: ['Resuma este projeto em 3 linhas.', 'Que problema este projeto resolve?', 'Quais ferramentas foram usadas aqui e por quê?', 'Qual foi o resultado para o negócio?']
    },
    publicacao: {
      fala: 'Sem tempo? Eu resumo este artigo.',
      meio: 'Chegou até aqui? Me pergunte como isso funciona na prática.',
      ola: t => 'Você está lendo "' + t + '". Pergunte sobre o artigo ou sobre qualquer parte do site.',
      chips: ['Resuma este artigo em 3 linhas.', 'Explique a ideia principal de um jeito simples.', 'Como isso se aplica numa empresa de verdade?', 'Qual projeto do site tem a ver com isso?']
    },
    secoes: {
      trajetoria: { fala: 'Dá para ler de três jeitos. Ou me pergunte sobre qualquer emprego.', chips: ['O que ele fez na Sanofi?', 'Quais foram os principais resultados dele?', 'Como ele chegou em supply chain?', 'Quais ferramentas ele mais usa?'] },
      conquistas: { fala: 'Prêmios e certificados. Pergunte qual é o mais recente.', chips: ['Quais prêmios ele recebeu?', 'Qual é a certificação mais recente?', 'Quais certificações são de dados e IA?'] },
      projetos: { fala: 'Não sabe por onde começar? Eu indico um projeto.', chips: ['Qual projeto vale ver primeiro?', 'Quais projetos têm demo para testar?', 'Qual é o projeto mais recente dele?', 'Qual projeto tem mais a ver com planejamento de demanda?'] },
      publicacoes: { fala: 'Vídeos e artigos. Pergunte do que trata cada um.', chips: ['Qual é a publicação mais recente?', 'Qual artigo fala de estoque?', 'Sobre o que ele escreve?'] },
      contato: { fala: 'Gostou? Fale com o Alexandre aqui.', chips: ['Como falo com ele?', 'Que tipo de vaga ele procura?', 'Em que cidade ele está?'] }
    },
    inicio: { chips: ['O que ele faz em supply chain?', 'Qual é o projeto mais recente dele?', 'Resuma a carreira dele em 3 linhas.'] }
  };

  // a página pode trazer a própria fala, saudação e sugestões num <script type="application/json" id="contextoPagina">
  const proprio = document.getElementById('contextoPagina');
  if (proprio && tipo !== 'inicio') {
    try {
      const j = JSON.parse(proprio.textContent);
      const alvo = T[tipo];
      if (typeof j.fala === 'string') alvo.fala = j.fala;
      if (typeof j.meio === 'string') alvo.meio = j.meio;
      if (typeof j.ola === 'string') alvo.ola = () => j.ola;
      if (Array.isArray(j.chips)) alvo.chips = j.chips.filter(c => typeof c === 'string').slice(0, 6);
    } catch (e) { /* JSON inválido: fica o texto padrão */ }
  }

  // seção da página inicial que está no meio da tela
  let secao = '';
  const ids = Object.keys(T.secoes);
  if (tipo === 'inicio' && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) secao = e.target.id; }),
      { rootMargin: '-45% 0px -45% 0px' });
    ids.forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
    addEventListener('scroll', () => { if (scrollY < 200) secao = ''; }, { passive: true });
  }

  window.ContextoSite = {
    tipo, titulo, secoes: T.secoes,
    fala: () => (tipo === 'inicio' ? '' : T[tipo].fala),
    meio: () => (tipo === 'inicio' ? '' : T[tipo].meio),
    ola: () => (tipo === 'inicio' ? '' : T[tipo].ola(titulo)),
    chips: () => (tipo !== 'inicio' ? T[tipo].chips : secao && T.secoes[secao] ? T.secoes[secao].chips : T.inicio.chips),
    // o que vai para o servidor junto com a pergunta
    pagina: () => ({ caminho: caminho.slice(0, 120), titulo: tipo === 'inicio' ? (secao || '') : titulo, tipo })
  };
})();
