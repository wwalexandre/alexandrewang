// Dicionário do Kai: termo, o que é, exemplo. Só conhecimento geral, nenhum dado pessoal.
// Formato: [padrão sem acento, nome, o que é, exemplo do dia a dia]
(function (raiz) {
  'use strict';
  const T = [
    // SQL
    ['left join', 'LEFT JOIN', 'Junta duas tabelas e mantém todos da primeira, mesmo quem não tem par na segunda.', 'Lista de todos os alunos com a nota ao lado. Quem faltou à prova aparece, com a nota vazia.'],
    ['joins?|inner join', 'JOIN', 'Junta duas tabelas pelo código que elas têm em comum.', 'Uma lista diz que o código 1 é a Farmácia Sol. A outra diz que o código 1 gastou 500. Juntas: Farmácia Sol gastou 500.'],
    ['group by', 'GROUP BY', 'Separa as linhas em grupos para fazer uma conta em cada um.', 'Separar as moedas por valor e somar cada montinho.'],
    ['having', 'HAVING', 'Filtra os grupos depois da soma.', 'Depois de somar cada montinho de moedas, ficar só com os que passam de 10 reais.'],
    ['where', 'WHERE', 'Filtra as linhas antes de qualquer conta.', 'Tirar as moedas estrangeiras antes de começar a somar.'],
    ['case( when)?', 'CASE', 'Cria uma etiqueta conforme uma condição. É o SE do Excel.', 'Se a nota for 7 ou mais, escreva "passou". Se não, escreva "recuperação".'],
    ['ctes?|with', 'CTE', 'Dá um nome a uma etapa da consulta, para usar na etapa seguinte.', 'Numa receita: "massa" é uma etapa pronta. Depois a receita só diz "abra a massa".'],
    ['row_?number', 'ROW_NUMBER', 'Numera as linhas dentro de cada grupo, na ordem que você pedir.', 'Em cada sala, numerar os alunos do mais alto ao mais baixo.'],
    ['rank', 'RANK', 'Faz um ranking. Em empate, repete a posição.', 'Dois corredores chegam juntos: os dois são 1º, e o próximo é 3º.'],
    ['lag', 'LAG', 'Traz o valor da linha anterior para comparar.', 'Ao lado do gasto deste mês, mostrar o do mês passado.'],
    ['partition by', 'PARTITION BY', 'Diz onde a conta recomeça, dentro de uma função de janela.', 'Numerar os alunos recomeçando do 1 em cada sala.'],
    ['window functions?|func(ao|oes) de janela', 'Função de janela', 'Faz conta olhando várias linhas sem juntá-las.', 'Cada compra continua na lista e ganha ao lado o total acumulado até ali.'],
    ['null', 'NULL', 'Quer dizer vazio, sem informação. Não é zero.', 'Ninguém preencheu a idade. Isso é diferente de ter zero anos.'],
    ['sql', 'SQL', 'É a língua para fazer perguntas a tabelas.', '"Quanto cada cidade comprou?" vira uma frase curta que o banco entende.'],
    ['chave primaria|primary key', 'Chave primária', 'É o código que identifica cada linha, sem repetir.', 'O CPF: cada pessoa tem um só.'],
    // Dados
    ['data ?warehouse|dw', 'Data warehouse', 'É o banco organizado para analisar: junta dados de vários sistemas, já limpos.', 'O caixa da loja registra cada venda. O gerente olha o mês inteiro num lugar arrumado: esse lugar é o warehouse.'],
    ['data ?lake', 'Data lake', 'Guarda tudo do jeito que chegou: tabela, texto, imagem.', 'Um depósito onde entra qualquer caixa. Organizar fica para depois.'],
    ['lakehouse', 'Lakehouse', 'Junta os dois: guarda tudo como o lake e organiza como o warehouse.', 'O depósito ganhou prateleiras e etiquetas.'],
    ['etl|elt', 'ETL e ELT', 'Extrair, transformar e carregar dados. No ELT, carrega primeiro e transforma depois.', 'ETL: lavar a fruta antes de guardar. ELT: guardar e lavar na hora de usar.'],
    ['oltp|olap', 'OLTP e OLAP', 'OLTP registra cada operação, rápido. OLAP analisa muitas de uma vez.', 'Passar a compra no caixa é OLTP. Ver a venda do ano por região é OLAP.'],
    ['data profiling|profiling|perfil dos dados', 'Data profiling', 'Conferir a base antes de usar: linhas, vazios, repetidos, datas e valores estranhos.', 'Antes do show, conferir se todas as músicas estão na lista, sem repetir e na ordem.'],
    ['genie', 'Genie', 'Parte do Databricks em que você pergunta em linguagem comum e ele monta o SQL.', 'Você pergunta "quanto vendemos em maio?" e ele mostra o número e a consulta que usou.'],
    ['cpp|cqa', 'CPP e CQA', 'Na fabricação de remédio, CPP é parâmetro crítico do processo. CQA é atributo crítico de qualidade do produto.', 'No bolo, a temperatura do forno é o CPP. A massa assada por dentro é o CQA.'],
    ['apqr', 'APQR', 'Revisão anual da qualidade de um remédio, com os dados do ano inteiro.', 'Olhar todos os bolos do ano para ver se a receita continua dando certo.'],
    ['databricks', 'Databricks', 'É uma plataforma para guardar, tratar e analisar muitos dados, com SQL e Python.', 'Uma oficina grande: o dado bruto entra de um lado e sai pronto para o painel.'],
    ['snowflake', 'Snowflake', 'É um data warehouse na nuvem. Guardar e processar são pagos separados.', 'Alugar o galpão e, à parte, as máquinas só quando usa.'],
    ['power bi', 'Power BI', 'É a ferramenta da Microsoft para montar painéis.', 'O painel do carro: poucos números que dizem se está tudo bem.'],
    ['power query', 'Power Query', 'Limpa e junta dados antes de o painel usar.', 'Descascar e cortar antes de cozinhar.'],
    ['dax', 'DAX', 'É a linguagem das contas dentro do Power BI.', 'Vendas do ano até hoje é uma medida escrita em DAX.'],
    ['modelo estrela|estrela|star schema', 'Modelo em estrela', 'Os acontecimentos ficam no centro e as descrições em volta.', 'No meio, as vendas. Em volta: quem comprou, o quê e quando.'],
    ['kpis?|indicador(es)?|metricas?', 'Métrica, indicador e KPI', 'Métrica é o número bruto. Indicador compara o número com algo. KPI é o indicador que leva a uma decisão.', '1.000 entregas é métrica. 92% no prazo é indicador. Vira KPI quando abaixo de 95% alguém precisa agir.'],
    // Negócio
    ['funil', 'Funil de vendas', 'Mostra quantos passam de uma etapa para a outra, do interesse à compra.', '100 entram na loja, 30 provam e 10 compram.'],
    ['leads?', 'Lead', 'É alguém que mostrou interesse, mas ainda não é cliente.', 'Deixou o telefone para receber o preço.'],
    ['oportunidades?', 'Oportunidade', 'É uma venda possível, com valor, etapa e data prevista.', 'O hospital pediu proposta de 50 mil para março.'],
    ['salesforce|crm', 'CRM e Salesforce', 'CRM guarda a conversa com cada cliente. O Salesforce é um deles.', 'Uma agenda da equipe inteira: quem falou com quem, e o que falta.'],
    ['sell[ -]?in|sell[ -]?out', 'Sell-in e sell-out', 'Sell-in é o que a empresa vende ao distribuidor. Sell-out é o que o distribuidor vende ao cliente final.', 'A fábrica vende 100 à loja (sell-in). A loja vende 20 (sell-out). Sobram 80 parados.'],
    ['consignad[oa]', 'Consignado', 'O produto está no cliente, mas só é pago quando usado.', 'A vizinha deixa 10 bolos no café. O café paga só os que vender.'],
    // Processo
    ['star', 'STAR', 'Jeito de contar uma história em entrevista: situação, tarefa, ação e resultado.', 'O prazo ia atrasar (situação). Eu cuidava dele (tarefa). Dividi a entrega em duas (ação). Saiu no dia (resultado).'],
    ['w?mape', 'MAPE e WMAPE', 'Erro médio da previsão, em porcentagem. O WMAPE pesa pelo volume, então produto pequeno não distorce.', 'Previu 80 e vendeu 100: errou 20%.'],
    ['bias|vies', 'Bias', 'Mostra se a previsão erra sempre para o mesmo lado.', 'O amigo que sempre diz "chego em 5 minutos" e sempre leva 20.'],
    ['fva', 'FVA', 'Mostra se cada ajuste feito na previsão melhorou ou piorou o acerto.', 'Provar a sopa antes e depois do sal, para saber se o sal ajudou.'],
    ['a3', 'A3', 'É uma folha só com problema, causa, ação e resultado.', 'Contar o caso inteiro sem virar a página.'],
    ['5s', '5S', 'Cinco hábitos de ordem: separar, arrumar, limpar, padronizar e manter.', 'Gaveta com só o que usa, cada coisa no lugar.'],
    ['kaizen', 'Kaizen', 'É melhorar um pouco todo dia.', 'Hoje, um passo a menos no caminho. Amanhã, outro.'],
    ['kanban', 'Kanban', 'Mostra o trabalho em colunas: a fazer, fazendo e feito, com limite do que está em andamento.', 'Bilhetes na geladeira que mudam de lugar.'],
    ['dmaic', 'DMAIC', 'Cinco etapas para resolver problema: definir, medir, analisar, melhorar e controlar.', 'Febre: medir, achar a causa, tratar e acompanhar.'],
    ['bpmn?', 'BPM e BPMN', 'BPM é cuidar dos processos. BPMN é o desenho padrão deles.', 'O mapa do metrô, só que do trabalho.'],
    // IA
    ['llms?|modelo de linguagem', 'LLM', 'É o modelo de IA que lê e escreve texto, prevendo a próxima palavra.', 'O teclado do celular que sugere palavras, muito maior.'],
    ['tokens?', 'Token', 'É o pedaço de texto que a IA conta. Uma palavra dá um ou mais.', 'Como a conta de água: paga pelo que passa.'],
    ['prompt', 'Prompt', 'É o pedido que você faz à IA.', '"Resuma em 5 linhas para meu chefe" é melhor do que "resuma".'],
    ['rag', 'RAG', 'A IA procura nos seus documentos antes de responder.', 'Prova com consulta: primeiro abre o livro, depois responde.'],
    ['fine[ -]?tuning', 'Fine-tuning', 'Treinar um pouco mais um modelo pronto, com exemplos seus. Muda o modelo.', 'O cozinheiro já sabe cozinhar e treina uma semana só com as receitas da casa.'],
    ['guardrails?', 'Guardrails', 'São limites que a IA não pode passar, com checagem antes e depois.', 'A grade da varanda: dá para brincar, não dá para cair.'],
    ['alucinac(ao|oes)', 'Alucinação', 'Quando a IA inventa com cara de certeza.', 'O colega que não leu o livro e responde mesmo assim.'],
    ['agentes?( de ia)?', 'Agente de IA', 'É uma IA que usa ferramentas e faz várias etapas até chegar ao resultado.', 'Em vez de dizer onde tem voo, ela pesquisa, compara e traz a lista.'],
    ['mcp', 'MCP', 'É um padrão para ligar a IA a outros programas.', 'A tomada: um formato só para muitos aparelhos.'],
    ['embeddings?', 'Embedding', 'Transforma texto em números para achar o que tem sentido parecido.', 'Na feira, o limão fica perto da laranja, não do sabão.'],
    ['human in the loop|humano no circuito', 'Human in the loop', 'Uma pessoa confere antes de a IA fazer algo importante.', 'A IA escreve o e-mail e você aperta enviar.'],
    ['evals?|avaliacao de ia', 'Eval', 'É a prova que mede se a IA acerta.', 'Dez perguntas com gabarito, repetidas a cada mudança.'],
    ['joule', 'Joule', 'É o assistente de IA da SAP, dentro dos sistemas dela.', 'Você pergunta "quais pedidos atrasaram?" e ele responde com o dado do sistema.'],
    ['btp', 'SAP BTP', 'É a plataforma da SAP para criar extensões, integrações e agentes.', 'A oficina ao lado da loja: você cria a peça sem mexer na loja.'],
    // Código
    ['branch(es)?', 'Branch', 'É uma cópia do projeto para mexer sem estragar a principal.', 'Rascunho: só passa a limpo quando ficar bom.'],
    ['merge request|pull request', 'Merge request', 'É o pedido para juntar a sua cópia à principal, com revisão.', 'Entregar o rascunho para alguém ler antes de valer.'],
    ['gitlab|github|repositorio', 'Repositório', 'É a pasta do projeto com todo o histórico. GitHub e GitLab guardam essas pastas.', 'Um documento em que dá para voltar a qualquer dia.'],
    ['api', 'API', 'É a porta por onde um programa pede algo a outro.', 'O garçom: leva o pedido e traz o prato, e você não entra na cozinha.'],
    ['chave( da| de)? api|api key', 'Chave de API', 'É a senha que um programa usa para entrar em outro.', 'A chave de casa: não se manda em conversa. Se vazou, troca a fechadura.'],
    ['objetivos?|metas?|atividades?', 'Objetivo, meta e atividade', 'Objetivo é aonde quero chegar. Meta é quanto e até quando. Atividade é o que faço hoje.', 'Objetivo: ter saúde. Meta: 100 treinos até dezembro. Atividade: treinar hoje às 18h.']
  ];
  const plano = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const R = T.map(t => ({ n: t[1], o: t[2], e: t[3], r: new RegExp('(^|[^a-z0-9_])(' + t[0] + ')(?![a-z0-9_])') }));
  const FRACO = new Set(['CASE', 'CTE', 'WHERE', 'Objetivo, meta e atividade']); // palavras que também são comuns no texto
  // Termos citados num texto, na ordem em que aparecem. Tira o termo achado para "left join" não contar como "join".
  function acha(q, solto) {
    let s = plano(q); const l = [];
    for (const t of R) { const m = t.r.exec(s); if (m && !(solto && FRACO.has(t.n) && !new RegExp('\\b' + (t.n === 'CASE' ? 'CASE' : t.n) + '\\b').test(q))) { l.push([m.index, t]); s = s.slice(0, m.index) + ' '.repeat(m[0].length) + s.slice(m.index + m[0].length); } }
    return l.sort((a, b) => a[0] - b[0]).map(x => x[1]);
  }
  const api = { acha, plano, todos: R, lista: T.map(x => x.slice(1)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.CentralTermos = api;
})(typeof window !== 'undefined' ? window : globalThis);
