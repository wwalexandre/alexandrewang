// Conteúdo da trajetória em 3D, nas duas línguas. Os textos dos destaques repetem os da Trajetória
// do index.html e do en.html: ao mudar um, mude o outro. x e z são a posição do prédio na maquete
// (Minas Gerais à esquerda da divisa em x = 3,5; São Paulo à direita).

const CERT = 'assets/img/certificados/';
const PREV = 'assets/img/previews/';

const POS = {
  formacao: { x: -31, z: 0.3, predio: 'formacao', logo: 'assets/img/ufmg.png' },
  funed: { x: -19, z: -4.2, predio: 'funed', logo: 'assets/img/funed.png' },
  abbott: { x: -7, z: -0.7, predio: 'abbott', logo: 'assets/img/abbott.png' },
  hypera: { x: 8, z: -3.2, predio: 'hypera', logo: 'assets/img/brainfarma-hypera-pharma.png' },
  hering: { x: 17.5, z: -1.7, predio: 'hering' },
  sanofi: { x: 25, z: -4.2, predio: 'sanofi', logo: 'assets/img/sanofi.png' },
  praca: { x: 33.5, z: -3.6, predio: 'praca' },
  proximo: { x: 42, z: -1.6, predio: 'proximo', logo: 'assets/img/alexandre-wang.jpg' },
};
const junta = (id, o) => Object.assign({ id }, POS[id], o);

const pt = {
  txt: {
    feito: 'O que fiz', projetos: 'Projetos desta fase', abertos: 'Abra e use (dados fictícios)',
    certificados: 'Certificados e prêmios', completa: 'Ver os detalhes na trajetória completa',
    prox: 'Próxima parada', fim: 'Voltar ao começo',
  },
  praca: [
    { img: PREV + 'planejamento-comercial.png', href: 'projetos/planejamento-comercial.html' },
    { img: PREV + 'ruptura.png', href: 'projetos/boletim-ruptura.html' },
    { img: PREV + 'validador.png', href: 'projetos/validador-documentos.html' },
    { img: PREV + 'painel-fabrica.png', href: 'projetos/painel-fabrica.html' },
    { img: PREV + 'painel-invoices.png', href: 'projetos/painel-invoices.html' },
    { img: PREV + 'sop.png', href: 'projetos/sop-mensal.html' },
  ],
  paradas: [
    junta('formacao', {
      rotulo: 'Formação', ano: '2019', nome: 'UFMG e PUC Goiás', periodo: '2019 a 2026', uf: 'MG',
      cargo: 'Farmácia e pós em Supply Chain',
      resumo: 'A base técnica da indústria farmacêutica, de boas práticas e de regulatório, que depois levei para a produção e para o planejamento.',
      destaques: [
        'Bacharelado em Farmácia na Universidade Federal de Minas Gerais (UFMG), de 2019 a 2024.',
        'Pós-graduação em Supply Chain, Gestão da Qualidade e Auditoria na Indústria Farmacêutica (PUC Goiás), de 2024 a 2026.',
      ],
      certificados: [
        { t: 'Lean Six Sigma Yellow Belt', d: '2024' },
        { t: 'Excel Avançado 2.0', d: 'Sigma Treinamentos, 2021' },
        { t: 'Gerenciamento de processos', d: 'Pipefy, 2021' },
        { t: 'Fundamentos de Administração Financeira', d: 'FGV Online, 2020' },
        { t: 'IV Curso de Verão em Bioinformática', d: 'Pós-graduação em Bioinformática da UFMG, 2020' },
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('funed', {
      rotulo: 'FUNED', ano: '2021', nome: 'FUNED', periodo: '2021 a 2022', uf: 'MG',
      cargo: 'Estagiário de Desenvolvimento e Formulação',
      resumo: 'O primeiro contato com a indústria: do lote piloto ao relatório que sustenta o registro do produto.',
      destaques: [
        'Acompanhamento de lotes piloto e elaboração dos relatórios de desenvolvimento.',
        'Apoio na elaboração de dossiês de registro, pós-registro e DIFAs.',
        'Revisão de procedimentos farmacotécnicos pela ótica regulatória.',
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('abbott', {
      rotulo: 'Abbott', ano: '2022', nome: 'Abbott', periodo: '2022 a 2024', uf: 'MG',
      cargo: 'Estagiário de Produção',
      resumo: 'Dois anos no chão de fábrica de válvulas cardíacas, onde aprendi melhoria contínua e comecei a automatizar indicadores. Foram quatro Excellence Awards.',
      destaques: [
        'Construção do app em Power Apps e do dashboard de KPIs da equipe técnica (Excellence Award Achieving, jun 2024).',
        'Condução de um projeto A3 de desgargalamento que rebalanceou a carga entre etapas produtivas, com ganho de capacidade e redução de custo anual (Excellence Award Pioneering, set 2023).',
        'Automação, com Power Automate, da extração dos indicadores do SAP BO e do Power BI, que antes eram coletados à mão.',
      ],
      projetos: [
        { t: 'App e dashboard da equipe técnica', d: 'Power Apps, Power Automate e Power BI', href: 'projetos/automacoes.html#abbott-app' },
        { t: 'Desgargalamento de etapa produtiva com A3', d: 'Melhor A3 do mês', href: 'index.html#outros-projetos' },
      ],
      certificados: [
        { img: CERT + 'abbott-achieving-app-dash.jpg', t: 'Excellence Award, Achieving', d: 'Aplicativo e dashboard da equipe técnica, jun 2024' },
        { img: CERT + 'abbott-enduring.jpg', t: 'Excellence Award, Enduring', d: 'Reconhecimento pela contribuição ao time, jun 2024' },
        { img: CERT + 'abbott-pioneering-a3-vencedor.jpg', t: 'Excellence Award, Pioneering', d: 'A3 vencedor de setembro de 2023' },
        { img: CERT + 'abbott-pioneering-senhas-taxi.jpg', t: 'Excellence Award, Pioneering', d: 'Automação das senhas de táxi, ago 2023' },
        { img: CERT + 'abbott-certificado-a3-melhoria-continua.jpg', t: 'Certificado de Melhoria Contínua', d: 'Projeto de 3 meses com o método A3, out 2023' },
        { t: 'Power BI: Formação Básica', d: 'LinkedIn, jun 2024' },
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('hypera', {
      rotulo: 'Hypera', ano: '2024', nome: 'Hypera Pharma (Brainfarma)', periodo: 'ago 2024 a out 2025', uf: 'SP',
      cargo: 'Analista de PCP',
      resumo: 'No PCP, o plano de produção virou rotina mensal: MPS, sequenciamento de linhas e alertas que agem antes de a linha parar.',
      destaques: [
        'Condução do ciclo de MPS e apresentação mensal do plano de produção e do sequenciamento de linhas, com 3 meses de horizonte, ao comitê de gestão na MBR.',
        'Construção de um dashboard em Power BI com a explosão de materiais do MRP e os níveis de estoque, que substituiu a consulta ao SAP a cada pergunta.',
        'Criação, no Power Automate, do alerta que avisa no Teams quando uma ordem fica mais de 1 hora sem separação de materiais, e do envio diário dos KPIs de produção para a gestão.',
      ],
      projetos: [
        { t: 'Alerta de ordem sem material separado', d: 'Reconhecimento de Trabalho em Equipe', href: 'projetos/automacoes.html#hypera-alerta' },
        { t: 'KPIs de produção enviados no Teams', d: 'Power Automate', href: 'projetos/automacoes.html#hypera-kpis' },
        { t: 'Dashboard de qualidade do almoxarifado', d: 'Power BI', href: 'index.html#outros-projetos' },
      ],
      certificados: [
        { t: 'Trabalho em Equipe', d: 'alerta de separação de ordens, jul 2025' },
        { t: 'Trabalho em Equipe', d: 'dashboard de qualidade do almoxarifado, out 2024' },
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('hering', {
      rotulo: 'Hering', ano: '2025', nome: 'Cia. Hering', periodo: 'out 2025 a jan 2026', uf: 'SP',
      cargo: 'Analista Sênior de Planejamento e Abastecimento',
      resumo: 'No varejo, o desafio foi abastecer as lojas próprias sem ruptura, num portfólio de mais de 3.000 SKUs.',
      destaques: [
        'Automação do boletim de ruptura que gerentes e coordenadores recebem pronto, já com o que repor em cada loja.',
        'Padronização do cálculo de ruptura, giro e cobertura em Power BI, SQL e VBA, para todas as áreas usarem a mesma regra.',
        'Priorização da reposição pela pirâmide de produto, separando básicos, sazonais e newness num portfólio de mais de 3.000 SKUs.',
      ],
      projetos: [
        { t: 'Boletim de Ruptura de Lojas', d: 'Demonstração com dados fictícios', href: 'projetos/boletim-ruptura.html', img: PREV + 'ruptura.png' },
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('sanofi', {
      rotulo: 'Sanofi', ano: '2026', nome: 'Sanofi', periodo: 'jan 2026 a out 2026', uf: 'SP',
      cargo: 'Demand Planning Analyst, IBP',
      resumo: 'No IBP, o foco foi a acuracidade: medir o forecast, escolher o melhor modelo por produto e levar todas as áreas ao mesmo número.',
      destaques: [
        'Manutenção dos dashboards de ODR/SLOB, risco de supply e acuracidade de forecast que sustentam os fóruns mensais de IBP, acompanhados por Controladoria e Finanças.',
        'Acompanhamento de MAPE, Bias e FVA por família de produto e unidade de negócio, em Lag 1 e Lag 3, comparando o forecast estatístico com o comercial.',
        'Criação de um modelo de qualificação de forecast em Power BI e Power Pivot que recomenda, produto por produto, qual dos dois usar, com 8 critérios e classificação de demanda Syntetos-Boylan.',
      ],
      projetos: [
        { t: 'Qualificação estatística de forecast', d: 'Power BI e Power Pivot', href: 'index.html#outros-projetos' },
        { t: 'Dashboard ODR/SLOB: provisão e destruição', d: 'Power BI', href: 'index.html#outros-projetos' },
        { t: 'Consolidação das bases DR Analysis de 5 BUs', d: 'Python', href: 'index.html#outros-projetos' },
        { t: 'Bases mensais salvas sozinhas no SharePoint', d: 'Power Automate', href: 'projetos/automacoes.html#sanofi-anexos' },
      ],
      certificados: [
        { t: 'SITTech SP 2026: Do iFlow ao Agente de IA', d: 'Moovi Education, nov 2026' },
      ],
      mais: 'index.html#trajetoria',
    }),
    junta('praca', {
      rotulo: 'Projetos', ano: 'demos', nome: 'Praça dos projetos', periodo: 'para abrir e usar', uf: '',
      cargo: 'Projetos que você pode testar agora',
      resumo: 'Cada telão é um projeto aberto, com dados fictícios. Clique num telão ou na lista para abrir.',
      projetos: [
        { t: 'Plano comercial e estoque no cliente', d: 'Power BI', href: 'projetos/planejamento-comercial.html', img: PREV + 'planejamento-comercial.png' },
        { t: 'Boletim de Ruptura de Lojas', d: 'Varejo', href: 'projetos/boletim-ruptura.html', img: PREV + 'ruptura.png' },
        { t: 'Validador de documentos de importação', d: 'Roda no navegador', href: 'projetos/validador-documentos.html', img: PREV + 'validador.png' },
        { t: 'Capacidade e cobertura de uma fábrica', d: 'Planejamento de produção', href: 'projetos/painel-fabrica.html', img: PREV + 'painel-fabrica.png' },
        { t: 'Painel de invoices de importação', d: 'Comércio exterior', href: 'projetos/painel-invoices.html', img: PREV + 'painel-invoices.png' },
        { t: 'S&OP mensal, slide a slide', d: 'Modelo da reunião', href: 'projetos/sop-mensal.html', img: PREV + 'sop.png' },
        { t: 'Caçador de Vencimentos', d: 'Projeto pessoal', href: 'projetos/cacador-vencimentos.html', img: PREV + 'cacador.png' },
      ],
      mais: 'index.html#projetos',
    }),
    junta('proximo', {
      rotulo: 'Próximo passo', ano: 'hoje', nome: 'Alexandre Wang', periodo: 'São Paulo', uf: '',
      cargo: 'Aberto a oportunidades',
      resumo: 'Planejamento de demanda, supply chain e dados, na indústria ou no varejo. Se fizer sentido para o seu time, vamos conversar.',
      acoes: [
        { t: 'Baixar currículo', cv: true, primario: true, href: '#' },
        { t: 'Falar comigo', href: 'index.html#contato' },
        { t: 'LinkedIn', href: 'https://www.linkedin.com/in/alexandrewwang/', externo: true },
      ],
    }),
  ],
};

const en = {
  txt: {
    feito: 'What I did', projetos: 'Projects from this stage', abertos: 'Open and use (fictional data)',
    certificados: 'Certificates and awards', completa: 'See the details in the full career page',
    prox: 'Next stop', fim: 'Back to the start',
  },
  praca: pt.praca.map(p => Object.assign({}, p, { href: p.href.replace('.html', '-en.html') })),
  paradas: [
    junta('formacao', {
      rotulo: 'Education', ano: '2019', nome: 'UFMG and PUC Goiás', periodo: '2019 to 2026', uf: 'MG',
      cargo: 'Pharmacy and a postgraduate degree in Supply Chain',
      resumo: 'The technical base of the pharmaceutical industry, good practices and regulatory affairs that I later took into production and planning.',
      destaques: [
        'B.Sc. in Pharmacy at the Federal University of Minas Gerais (UFMG), from 2019 to 2024.',
        'Postgraduate degree in Supply Chain, Quality Management and Auditing in the Pharmaceutical Industry (PUC Goiás), from 2024 to 2026.',
      ],
      certificados: [
        { t: 'Lean Six Sigma Yellow Belt', d: '2024' },
        { t: 'Advanced Excel 2.0', d: 'Sigma Treinamentos, 2021' },
        { t: 'Process management', d: 'Pipefy, 2021' },
        { t: 'Fundamentals of Financial Management', d: 'FGV Online, 2020' },
        { t: '4th Summer Course in Bioinformatics', d: 'UFMG Bioinformatics Graduate Program, 2020' },
      ],
      mais: 'en.html#experience',
    }),
    junta('funed', {
      rotulo: 'FUNED', ano: '2021', nome: 'FUNED', periodo: '2021 to 2022', uf: 'MG',
      cargo: 'Development and Formulation Intern',
      resumo: 'My first contact with the industry: from the pilot batch to the report that backs the product registration.',
      destaques: [
        'Follow-up of pilot batches and writing of the development reports.',
        'Support to registration, post-registration and DIFA dossiers.',
        'Review of pharmacotechnical procedures from a regulatory angle.',
      ],
      mais: 'en.html#experience',
    }),
    junta('abbott', {
      rotulo: 'Abbott', ano: '2022', nome: 'Abbott', periodo: '2022 to 2024', uf: 'MG',
      cargo: 'Production Intern',
      resumo: 'Two years on the shop floor of a heart valve plant, where I learned continuous improvement and started automating indicators. Four Excellence Awards.',
      destaques: [
        'Construction of the Power Apps app and the KPI dashboard for the technical team (Excellence Award Achieving, Jun 2024).',
        'Delivery of an A3 debottlenecking project that rebalanced workload between production steps, with a capacity gain and an annual cost reduction (Excellence Award Pioneering, Sep 2023).',
        'Automation, with Power Automate, of the extraction of indicators from SAP BO and Power BI, which used to be collected by hand.',
      ],
      projetos: [
        { t: 'App and dashboard for the technical team', d: 'Power Apps, Power Automate and Power BI', href: 'projetos/automacoes-en.html#abbott-app' },
        { t: 'Production step debottlenecking with A3', d: 'Best A3 of the month', href: 'en.html#outros-projetos' },
      ],
      certificados: [
        { img: CERT + 'abbott-achieving-app-dash.jpg', t: 'Excellence Award, Achieving', d: 'App and dashboard for the technical team, Jun 2024' },
        { img: CERT + 'abbott-enduring.jpg', t: 'Excellence Award, Enduring', d: 'Recognition for the contribution to the team, Jun 2024' },
        { img: CERT + 'abbott-pioneering-a3-vencedor.jpg', t: 'Excellence Award, Pioneering', d: 'Winning A3 of September 2023' },
        { img: CERT + 'abbott-pioneering-senhas-taxi.jpg', t: 'Excellence Award, Pioneering', d: 'Automation of the taxi passes, Aug 2023' },
        { img: CERT + 'abbott-certificado-a3-melhoria-continua.jpg', t: 'Continuous Improvement certificate', d: '3-month project with the A3 method, Oct 2023' },
        { t: 'Power BI: Basic Training', d: 'LinkedIn, Jun 2024' },
      ],
      mais: 'en.html#experience',
    }),
    junta('hypera', {
      rotulo: 'Hypera', ano: '2024', nome: 'Hypera Pharma (Brainfarma)', periodo: 'Aug 2024 to Oct 2025', uf: 'SP',
      cargo: 'Production Planning Analyst',
      resumo: 'In production planning, the plan became a monthly routine: MPS, line sequencing and alerts that act before a line stops.',
      destaques: [
        'Management of the MPS cycle and monthly presentation of the production plan and line sequencing, with a 3-month horizon, to the management committee in the MBR.',
        'Construction of a Power BI dashboard with the MRP bill of materials explosion and stock levels, which replaced opening SAP for every question.',
        'Creation, in Power Automate, of the Teams alert for orders that go more than 1 hour without picked materials, and of the daily production KPI report to management.',
      ],
      projetos: [
        { t: 'Alert for orders without picked material', d: 'Teamwork recognition', href: 'projetos/automacoes-en.html#hypera-alerta' },
        { t: 'Production KPIs delivered on Teams', d: 'Power Automate', href: 'projetos/automacoes-en.html#hypera-kpis' },
        { t: 'Warehouse quality dashboard', d: 'Power BI', href: 'en.html#outros-projetos' },
      ],
      certificados: [
        { t: 'Teamwork', d: 'order picking alert, Jul 2025' },
        { t: 'Teamwork', d: 'warehouse quality dashboard, Oct 2024' },
      ],
      mais: 'en.html#experience',
    }),
    junta('hering', {
      rotulo: 'Hering', ano: '2025', nome: 'Cia. Hering', periodo: 'Oct 2025 to Jan 2026', uf: 'SP',
      cargo: 'Senior Planning and Replenishment Analyst',
      resumo: 'In retail, the challenge was keeping the company stores supplied without stockouts, across more than 3,000 SKUs.',
      destaques: [
        'Automation of the stockout bulletin that managers and coordinators receive ready, already showing what to replenish in each store.',
        'Standardisation of the stockout, turnover and coverage calculation in Power BI, SQL and VBA, so every area used the same rule.',
        'Prioritisation of replenishment by the product pyramid, splitting basics, seasonal and newness across a portfolio of more than 3,000 SKUs.',
      ],
      projetos: [
        { t: 'Store Stockout Bulletin', d: 'Demo with fictional data', href: 'projetos/boletim-ruptura-en.html', img: PREV + 'ruptura.png' },
      ],
      mais: 'en.html#experience',
    }),
    junta('sanofi', {
      rotulo: 'Sanofi', ano: '2026', nome: 'Sanofi', periodo: 'Jan 2026 to Oct 2026', uf: 'SP',
      cargo: 'Demand Planning Analyst, IBP',
      resumo: 'In IBP, the focus was accuracy: measuring the forecast, picking the best model per product and bringing every team to the same number.',
      destaques: [
        'Maintenance of the ODR/SLOB, supply risk and forecast accuracy dashboards that carry the monthly IBP forums, followed by Controlling and Finance.',
        'Tracking of MAPE, Bias and FVA by product family and business unit, at Lag 1 and Lag 3, comparing the statistical forecast with the commercial one.',
        'Creation of a forecast qualification model in Power BI and Power Pivot that recommends, product by product, which of the two to use, with 8 criteria and Syntetos-Boylan demand classification.',
      ],
      projetos: [
        { t: 'Statistical forecast qualification', d: 'Power BI and Power Pivot', href: 'en.html#outros-projetos' },
        { t: 'ODR/SLOB dashboard: provision and destruction', d: 'Power BI', href: 'en.html#outros-projetos' },
        { t: 'DR Analysis consolidation across 5 BUs', d: 'Python', href: 'en.html#outros-projetos' },
        { t: 'Monthly data files saved to SharePoint on their own', d: 'Power Automate', href: 'projetos/automacoes-en.html#sanofi-anexos' },
      ],
      certificados: [
        { t: 'SITTech SP 2026: From iFlow to the AI Agent', d: 'Moovi Education, Nov 2026' },
      ],
      mais: 'en.html#experience',
    }),
    junta('praca', {
      rotulo: 'Projects', ano: 'demos', nome: 'Project square', periodo: 'open and use', uf: '',
      cargo: 'Projects you can try right now',
      resumo: 'Each screen is an open project with fictional data. Click a screen or the list to open it.',
      projetos: [
        { t: 'Commercial plan and stock at the customer', d: 'Power BI', href: 'projetos/planejamento-comercial-en.html', img: PREV + 'planejamento-comercial.png' },
        { t: 'Store Stockout Bulletin', d: 'Retail', href: 'projetos/boletim-ruptura-en.html', img: PREV + 'ruptura.png' },
        { t: 'Import document checker', d: 'Runs in the browser', href: 'projetos/validador-documentos-en.html', img: PREV + 'validador.png' },
        { t: 'Capacity and coverage of a plant', d: 'Production planning', href: 'projetos/painel-fabrica-en.html', img: PREV + 'painel-fabrica.png' },
        { t: 'Import invoice tracker', d: 'International trade', href: 'projetos/painel-invoices-en.html', img: PREV + 'painel-invoices.png' },
        { t: 'Monthly S&OP, slide by slide', d: 'Meeting template', href: 'projetos/sop-mensal-en.html', img: PREV + 'sop.png' },
        { t: 'Expiry Hunter', d: 'Personal project', href: 'projetos/cacador-vencimentos-en.html', img: PREV + 'cacador.png' },
      ],
      mais: 'en.html#projects',
    }),
    junta('proximo', {
      rotulo: 'Next step', ano: 'now', nome: 'Alexandre Wang', periodo: 'São Paulo, Brazil', uf: '',
      cargo: 'Open to opportunities',
      resumo: 'Demand planning, supply chain and data, in industry or retail. If it fits your team, let us talk.',
      acoes: [
        { t: 'Download CV', cv: true, primario: true, href: '#' },
        { t: 'Contact me', href: 'en.html#contact' },
        { t: 'LinkedIn', href: 'https://www.linkedin.com/in/alexandrewwang/', externo: true },
      ],
    }),
  ],
};

export const DADOS = { pt, en };
