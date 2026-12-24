// Dados e textos do mapa 3D do S&OP e IBP (projetos/mapa-pcp.html): a fábrica local e o ciclo de IBP.
// Multinacional de saúde inventada, com 3 BUs e números fictícios e coerentes entre si: o blister (linha 2)
// é o gargalo, o IFA do analgésico atrasou no navio e isso aparece no MRP, na capacidade e no OTIF.
// A rede (mundo, Brasil, CDs, clientes e cenários de rede) está em pcp-rede.js.
// Sem DOM: o mesmo arquivo roda no navegador e no teste (node scripts/testar_mapa_pcp.mjs).


export const EMPRESA = 'Meridara';
export const PRECO_CAIXA = 420;        // R$ por caixa de embarque do analgésico, o item foco
export const LINHA_GARGALO = 'L2';
export const SKU_FOCO = 'FAR-01';
// Regra de status de um KPI.
// sentido 'maior': quanto maior melhor (abaixo da meta é atenção até a tolerância, depois crítico).
// sentido 'menor': quanto menor melhor (acima da meta é atenção até a tolerância, depois crítico).
// sentido 'faixa': entre min e max é ok; fora, atenção até a tolerância, depois crítico.
export function statusKpi(k) {
  const tol = k.tol || 0;
  let desvio;
  if (k.sentido === 'maior') desvio = k.meta - k.valor;
  else if (k.sentido === 'menor') desvio = k.valor - k.meta;
  else desvio = k.valor < k.min ? k.min - k.valor : k.valor > k.max ? k.valor - k.max : 0;
  if (desvio <= 0) return 'ok';
  return desvio <= tol ? 'atencao' : 'critico';
}

// O status da etapa é o do seu KPI principal (o primeiro da lista).
export const statusEtapa = e => statusKpi(e.kpis[0]);

export const CORES = {
  ok: '#1FA971',
  atencao: '#E9A21B',
  critico: '#E5484D',
  risco: '#E5484D',
  faixa: '#1FA971',
  excesso: '#6E7BF2',
  neutro: '#C9D2DA',
  plano: '#F08A24',
  real: '#22B391',
  selecao: '#3E8EF7'
};

const s = (cod, pt, en) => ({ cod, pt, en });

export const ETAPAS = [
  {
    id: 'portfolio', ordem: 1, nivel: 'ibp', zona: 'torre-portfolio',
    sap: [s('IBP', 'SAP IBP: ciclo de vida do produto, entrada e saída de itens', 'SAP IBP: product lifecycle, phase-in and phase-out'),
      s('MM02', 'Muda o status do material para bloquear a compra ou a venda', 'Changes the material status to block purchasing or sales')],
    kpis: [
      { id: 'cauda', valor: 12, meta: 10, sentido: 'menor', tol: 5, un: '%' },
      { id: 'lancamentos', valor: 2, meta: 3, sentido: 'maior', tol: 1, un: '' }
    ],
    txt: {
      pt: {
        nome: 'Revisão de portfólio', curto: 'Portfólio', semana: 'Semana 1 do ciclo', horizonte: '18 a 24 meses, por BU e família', frequencia: 'Mensal, abre o ciclo de IBP',
        oque: 'Abre o ciclo. Marketing, área médica e planejamento decidem o que entra e o que sai em cada BU: o analgésico de 1 g, que estreia em março na Farma, e a pastilha sabor cereja da Consumo, de cauda longa, que vende pouco e ocupa armazém. Tudo o que muda aqui altera a previsão da semana seguinte.',
        entradas: ['Calendário de lançamentos e descontinuações por BU', 'Venda e margem por item (curva ABC)', 'Estoque parado e itens perto de vencer'],
        saidas: ['Lista de itens que entram e saem, com data', 'Premissas de lançamento para a revisão da demanda'],
        kpi: { cauda: 'Itens de cauda longa (menos de 1% da venda)', lancamentos: 'Lançamentos no prazo (de 3 no ano)' }
      },
      en: {
        nome: 'Portfolio review', curto: 'Portfolio', semana: 'Week 1 of the cycle', horizonte: '18 to 24 months, by BU and family', frequencia: 'Monthly, opens the IBP cycle',
        oque: 'Opens the cycle. Marketing, medical affairs and planning decide what comes in and what goes out in each BU: the 1 g painkiller launching in March in Pharma, and the long-tail cherry lozenge in Consumer, which sells little and takes up warehouse space. Every change here moves next week’s forecast.',
        entradas: ['Launch and discontinuation calendar by BU', 'Sales and margin by item (ABC curve)', 'Slow-moving stock and items close to expiry'],
        saidas: ['Items coming in and going out, with dates', 'Launch assumptions for the demand review'],
        kpi: { cauda: 'Long-tail items (under 1% of sales)', lancamentos: 'Launches on time (out of 3 a year)' }
      }
    }
  },
  {
    id: 'demanda', ordem: 2, nivel: 'ibp', zona: 'torre-demanda',
    sap: [s('IBP', 'SAP IBP for Demand: modelos estatísticos e previsão de consenso', 'SAP IBP for Demand: statistical models and consensus forecast'),
      s('MD61', 'Grava a previsão no ERP como necessidade independente', 'Stores the forecast in the ERP as planned independent requirements')],
    kpis: [
      { id: 'wmape', valor: 22, meta: 20, sentido: 'menor', tol: 5, un: '%' },
      { id: 'vies', valor: 4, min: -5, max: 5, sentido: 'faixa', tol: 3, un: '%' },
      { id: 'fva', valor: -2, meta: 0, sentido: 'maior', tol: 3, un: ' pp' }
    ],
    txt: {
      pt: {
        nome: 'Revisão da demanda', curto: 'Demanda', semana: 'Semana 2 do ciclo', horizonte: '18 meses, mês a mês, por BU', frequencia: 'Mensal, com ajuste semanal dos itens críticos',
        oque: 'Junta o forecast estatístico com o que vendas e marketing sabem (campanhas, licitações, agenda de cirurgias, surtos como o de dengue) e chega à previsão de consenso das 3 BUs. Mede o erro antes de discutir: WMAPE por família, Bias e FVA, que mostra se o ajuste manual ajudou ou piorou.',
        entradas: ['Histórico de vendas limpo, sem rupturas e eventos pontuais', 'Forecast estatístico e ajustes do comercial', 'Premissas da revisão de portfólio', 'Erro da previsão nos meses anteriores'],
        saidas: ['Previsão de consenso por BU, família e item, em caixas e kits', 'Riscos e oportunidades para a revisão de suprimentos'],
        kpi: { wmape: 'Erro da previsão (WMAPE, lag 1)', vies: 'Viés da previsão (Bias)', fva: 'FVA do ajuste comercial' }
      },
      en: {
        nome: 'Demand review', curto: 'Demand', semana: 'Week 2 of the cycle', horizonte: '18 months, month by month, by BU', frequencia: 'Monthly, with a weekly check on critical items',
        oque: 'Combines the statistical forecast with what sales and marketing know (campaigns, tenders, surgery schedules, outbreaks such as dengue) and reaches the consensus forecast for the 3 BUs. It measures the error before the debate: WMAPE by family, Bias and FVA, which shows whether the manual adjustment helped or hurt.',
        entradas: ['Clean sales history, without stockouts and one-off events', 'Statistical forecast and sales adjustments', 'Assumptions from the portfolio review', 'Forecast error in previous months'],
        saidas: ['Consensus forecast by BU, family and item, in cases and kits', 'Risks and opportunities for the supply review'],
        kpi: { wmape: 'Forecast error (WMAPE, lag 1)', vies: 'Forecast bias', fva: 'FVA of the sales adjustment' }
      }
    }
  },
  {
    id: 'suprimentos', ordem: 3, nivel: 'ibp', zona: 'torre-suprimentos',
    sap: [s('IBP', 'SAP IBP for Supply: plano com restrição de capacidade e de material', 'SAP IBP for Supply: plan constrained by capacity and materials'),
      s('CM38', 'Avaliação de capacidade a longo prazo no ERP', 'Long-term capacity evaluation in the ERP')],
    kpis: [
      { id: 'gargalo', valor: 96, meta: 85, sentido: 'menor', tol: 5, un: '%' },
      { id: 'semCapacidade', valor: 1.8, meta: 0, sentido: 'menor', tol: 2, un: '' }
    ],
    txt: {
      pt: {
        nome: 'Revisão de suprimentos', curto: 'Suprimentos', semana: 'Semana 3 do ciclo', horizonte: '18 meses, por linha, fábrica do grupo e mês', frequencia: 'Mensal, depois da revisão da demanda',
        oque: 'Confere se a fábrica local, as fábricas do grupo no exterior e o transporte dão conta da previsão de consenso. Aqui aparecem os dois problemas do mês: o blister (linha 2) passa do teto de 85% em dezembro e o IFA do analgésico, que vem de navio da fábrica da Ásia, atrasa. Sai com opções e o custo de cada uma.',
        entradas: ['Previsão de consenso', 'Capacidade das linhas e turnos', 'Lead time e aderência das fábricas do grupo', 'Estoque atual e metas de cobertura'],
        saidas: ['Plano de suprimento com restrição', 'Gaps de capacidade e de material, com opções e custos', 'Cenários para a reconciliação'],
        kpi: { gargalo: 'Ocupação da linha gargalo no plano (blister)', semCapacidade: 'Volume sem capacidade (mil caixas no mês)' }
      },
      en: {
        nome: 'Supply review', curto: 'Supply', semana: 'Week 3 of the cycle', horizonte: '18 months, by line, group plant and month', frequencia: 'Monthly, after the demand review',
        oque: 'Checks whether the local plant, the group plants abroad and transport can deliver the consensus forecast. The month’s two problems show up here: blistering (line 2) goes over the 85% ceiling in December and the painkiller API, shipped by sea from the Asia plant, arrives late. It ends with options and the cost of each one.',
        entradas: ['Consensus forecast', 'Line capacity and shifts', 'Lead time and adherence of the group plants', 'Current stock and cover targets'],
        saidas: ['Constrained supply plan', 'Capacity and material gaps, with options and costs', 'Scenarios for the reconciliation'],
        kpi: { gargalo: 'Bottleneck line load in the plan (blister)', semCapacidade: 'Volume without capacity (thousand cases a month)' }
      }
    }
  },
  {
    id: 'reconciliacao', ordem: 4, nivel: 'ibp', zona: 'torre-reconciliacao',
    sap: [s('IBP', 'SAP IBP for S&OP: versões e cenários do plano em volume e em valor', 'SAP IBP for S&OP: plan versions and scenarios in volume and value'),
      s('KE30', 'Relatório de resultado por produto e cliente (CO-PA)', 'Profitability report by product and customer (CO-PA)')],
    kpis: [
      { id: 'gapOrc', valor: -3.2, min: -2, max: 2, sentido: 'faixa', tol: 3, un: '%' },
      { id: 'margem', valor: 59.5, meta: 58, sentido: 'maior', tol: 3, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Reconciliação integrada (pré-S&OP)', curto: 'Reconciliação', semana: 'Semana 4 do ciclo', horizonte: '18 meses, em volume e em reais, por BU', frequencia: 'Mensal, prepara a reunião executiva',
        oque: 'Transforma o plano em dinheiro, BU por BU, e compara com o orçamento. Coloca lado a lado os cenários da revisão de suprimentos (sábado extra no blister, IFA de avião, aceitar vender menos) com receita, margem e custo, e leva só as decisões que precisam da diretoria.',
        entradas: ['Plano de demanda e de suprimento', 'Preço, custo e orçamento do ano', 'Cenários com o custo de cada opção'],
        saidas: ['Plano em volume e em valor por BU, contra o orçamento', 'Recomendação e decisões pendentes para a reunião executiva'],
        kpi: { gapOrc: 'Gap da receita contra o orçamento', margem: 'Margem bruta do plano' }
      },
      en: {
        nome: 'Integrated reconciliation (pre-S&OP)', curto: 'Reconciliation', semana: 'Week 4 of the cycle', horizonte: '18 months, in volume and value, by BU', frequencia: 'Monthly, prepares the executive meeting',
        oque: 'Turns the plan into money, BU by BU, and compares it with the budget. It puts the supply review scenarios side by side (an extra Saturday on blistering, air freight for the API, accepting lower sales) with revenue, margin and cost, and only takes to leadership the decisions that need it.',
        entradas: ['Demand and supply plans', 'Price, cost and annual budget', 'Scenarios with the cost of each option'],
        saidas: ['Plan in volume and value by BU, against budget', 'Recommendation and open decisions for the executive meeting'],
        kpi: { gapOrc: 'Revenue gap against budget', margem: 'Gross margin of the plan' }
      }
    }
  },
  {
    id: 'executiva', ordem: 5, nivel: 'ibp', zona: 'torre-executiva',
    sap: [s('IBP', 'SAP IBP: gestão do processo de S&OP, com etapas, prazos e responsáveis', 'SAP IBP: S&OP process management, with steps, deadlines and owners'),
      s('SAC', 'SAP Analytics Cloud: painel executivo com plano, real e orçamento', 'SAP Analytics Cloud: executive dashboard with plan, actuals and budget')],
    kpis: [
      { id: 'aderencia', valor: 96, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'gaps', valor: 1, meta: 0, sentido: 'menor', tol: 2, un: '' }
    ],
    txt: {
      pt: {
        nome: 'Reunião executiva de S&OP', curto: 'Executiva', semana: 'Fim do mês, fecha o ciclo', horizonte: '18 meses, por BU e família', frequencia: 'Mensal, 1 hora com a diretoria',
        oque: 'A diretoria aprova um único plano para vendas, operações e finanças das 3 BUs. Neste mês a decisão foi rodar o blister também aos sábados em dezembro e trazer parte do IFA de avião. O plano aprovado desce para o MPS e cada decisão sai com dono e prazo.',
        entradas: ['Plano reconciliado em volume e em valor', 'Cenários e recomendação da reconciliação', 'Indicadores do mês anterior'],
        saidas: ['Plano de vendas e de produção aprovado', 'Decisões registradas, com dono e prazo', 'Premissas para o próximo ciclo'],
        kpi: { aderencia: 'Aderência ao plano de vendas', gaps: 'Gaps sem decisão no ciclo' }
      },
      en: {
        nome: 'Executive S&OP meeting', curto: 'Executive', semana: 'Month end, closes the cycle', horizonte: '18 months, by BU and family', frequencia: 'Monthly, 1 hour with leadership',
        oque: 'Leadership approves one single plan for sales, operations and finance across the 3 BUs. This month the decision was to run blistering on Saturdays in December too and to bring part of the API by air. The approved plan goes down to the MPS and every decision leaves with an owner and a deadline.',
        entradas: ['Reconciled plan in volume and value', 'Scenarios and recommendation from the reconciliation', 'Last month\u2019s KPIs'],
        saidas: ['Approved sales and production plan', 'Recorded decisions, with owner and deadline', 'Assumptions for the next cycle'],
        kpi: { aderencia: 'Sales plan adherence', gaps: 'Gaps without a decision' }
      }
    }
  },
  {
    id: 'mps', ordem: 3, nivel: 'tatico', zona: 'torre-mps',
    sap: [s('MD43', 'MPS interativo de um item', 'Interactive single-item MPS'),
      s('MD40', 'MPS de todos os itens marcados como mestre', 'MPS run for all master-scheduled items')],
    kpis: [
      { id: 'aderencia', valor: 91, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'congelado', valor: 3, meta: 1, sentido: 'menor', tol: 2, un: '' }
    ],
    txt: {
      pt: {
        nome: 'Plano mestre de produção (MPS)', curto: 'MPS', horizonte: '12 semanas, semana a semana', frequencia: 'Semanal, com 2 semanas congeladas',
        oque: 'Transforma o plano do S&OP em quanto a fábrica local produz de cada item em cada semana. Respeita o estoque de segurança, os pedidos já firmes e a capacidade do blister, que é o gargalo. As 2 primeiras semanas ficam congeladas para a fábrica conseguir se organizar.',
        entradas: ['Plano de produção aprovado no S&OP', 'Pedidos firmes de clientes', 'Estoque disponível e estoque de segurança', 'Capacidade da linha gargalo'],
        saidas: ['Quantidade por item e por semana', 'Disponível para promessa (ATP) para o comercial'],
        kpi: { aderencia: 'Aderência ao MPS', congelado: 'Mudanças na zona congelada' }
      },
      en: {
        nome: 'Master production schedule (MPS)', curto: 'MPS', horizonte: '12 weeks, week by week', frequencia: 'Weekly, with 2 frozen weeks',
        oque: 'Turns the S&OP plan into how much of each item the local plant makes each week. It respects safety stock, firm orders and the capacity of blistering, the bottleneck. The first 2 weeks are frozen so the plant can get organised.',
        entradas: ['Production plan approved in S&OP', 'Firm customer orders', 'Available stock and safety stock', 'Capacity of the bottleneck line'],
        saidas: ['Quantity per item and per week', 'Available to promise (ATP) for sales'],
        kpi: { aderencia: 'MPS adherence', congelado: 'Changes inside the frozen zone' }
      }
    }
  },
  {
    id: 'mrp', ordem: 4, nivel: 'tatico', zona: 'torre-mrp',
    sap: [s('MD01N', 'MRP Live: roda o planejamento de materiais', 'MRP Live: runs material requirements planning'),
      s('MD04', 'Lista de estoque e necessidades: o raio X de um material', 'Stock/requirements list: the X-ray of one material')],
    kpis: [
      { id: 'faltas', valor: 2, meta: 0, sentido: 'menor', tol: 1, un: '' },
      { id: 'excecoes', valor: 91, meta: 95, sentido: 'maior', tol: 5, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Planejamento de materiais (MRP)', curto: 'MRP', horizonte: 'Até o maior lead time de compra, dia a dia', frequencia: 'Diário, rodando de madrugada',
        oque: 'Explode o MPS pela lista de materiais: para cada caixa de comprimidos, quanto de IFA (o princípio ativo), excipiente, filme do blister, cartucho e bula. Desconta o estoque e o que já foi comprado e diz o que falta, quanto e quando pedir.',
        entradas: ['MPS', 'Lista de materiais (BOM) de cada produto', 'Estoque e pedidos de compra em aberto', 'Lead time, lote mínimo e estoque de segurança de cada material'],
        saidas: ['Ordens planejadas de produção', 'Requisições de compra', 'Mensagens de exceção: antecipar, adiar ou cancelar'],
        kpi: { faltas: 'Materiais com falta prevista', excecoes: 'Mensagens de exceção tratadas' }
      },
      en: {
        nome: 'Material requirements planning (MRP)', curto: 'MRP', horizonte: 'Up to the longest purchasing lead time, day by day', frequencia: 'Daily, overnight run',
        oque: 'Explodes the MPS through the bill of materials: for each case of tablets, how much API (the active ingredient), excipient, blister film, carton and leaflet. It nets out stock and open purchases and says what is missing, how much and when to order.',
        entradas: ['MPS', 'Bill of materials (BOM) of each product', 'Stock and open purchase orders', 'Lead time, minimum lot and safety stock of each material'],
        saidas: ['Planned production orders', 'Purchase requisitions', 'Exception messages: bring forward, push out or cancel'],
        kpi: { faltas: 'Materials with a projected shortage', excecoes: 'Exception messages handled' }
      }
    }
  },
  {
    id: 'capacidade', ordem: 5, nivel: 'tatico', zona: 'torre-capacidade',
    sap: [s('CM01', 'Carga de capacidade por centro de trabalho', 'Capacity load by work center'),
      s('CM25', 'Mesa de nivelamento de capacidade', 'Capacity levelling planning table')],
    kpis: [
      { id: 'gargalo', valor: 96, meta: 85, sentido: 'menor', tol: 5, un: '%' },
      { id: 'media', valor: 87, meta: 85, sentido: 'menor', tol: 5, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Planejamento de capacidade', curto: 'Capacidade', horizonte: 'O mesmo do MPS, por linha e semana', frequencia: 'Semanal',
        oque: 'Confere se as linhas dão conta do plano. Multiplica as quantidades pelo tempo de cada roteiro e compara com as horas disponíveis, descontando setup e paradas. Mostra o gargalo antes que ele vire atraso.',
        entradas: ['MPS e ordens planejadas', 'Roteiros: tempo por caixa em cada linha', 'Turnos, feriados, manutenções e limpezas entre lotes', 'Eficiência real das linhas (OEE)'],
        saidas: ['Carga contra capacidade por linha e semana', 'Alerta de gargalo', 'Decisão: hora extra, sábado, antecipar ou trocar de linha'],
        kpi: { gargalo: 'Ocupação da linha gargalo (blister)', media: 'Ocupação média da fábrica' }
      },
      en: {
        nome: 'Capacity planning', curto: 'Capacity', horizonte: 'Same as the MPS, by line and week', frequencia: 'Weekly',
        oque: 'Checks whether the lines can handle the plan. It multiplies quantities by each routing time and compares with available hours, net of setup and stops. It shows the bottleneck before it becomes a delay.',
        entradas: ['MPS and planned orders', 'Routings: time per case on each line', 'Shifts, holidays, maintenance and cleaning between lots', 'Actual line efficiency (OEE)'],
        saidas: ['Load versus capacity by line and week', 'Bottleneck alert', 'Decision: overtime, Saturday, build ahead or switch lines'],
        kpi: { gargalo: 'Bottleneck line load (blister)', media: 'Average plant load' }
      }
    }
  },
  {
    id: 'programacao', ordem: 6, nivel: 'operacional', zona: 'torre-programacao',
    sap: [s('COR1', 'Cria a ordem de processo (alimentos e farma usam ordem de processo)', 'Creates the process order (food and pharma use process orders)'),
      s('CO01', 'Cria a ordem de produção, na manufatura discreta', 'Creates the production order, in discrete manufacturing')],
    kpis: [
      { id: 'aderencia', valor: 92, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'setups', valor: 14, meta: 12, sentido: 'menor', tol: 4, un: '' }
    ],
    txt: {
      pt: {
        nome: 'Programação da produção', curto: 'Programação', horizonte: '1 a 2 semanas, hora a hora', frequencia: 'Diária',
        oque: 'Decide a ordem exata do que roda em cada linha. Junta produtos de mesma dosagem e formato para gastar menos tempo de limpeza e setup, confere se o material já chegou e libera as ordens para a fábrica.',
        entradas: ['Ordens planejadas firmes', 'Material disponível', 'Matriz de setup e limpeza: quanto custa trocar de um produto para outro', 'Pessoas e turnos'],
        saidas: ['Sequência de produção por linha', 'Ordens liberadas para a fábrica'],
        kpi: { aderencia: 'Aderência à programação', setups: 'Setups na semana' }
      },
      en: {
        nome: 'Production scheduling', curto: 'Scheduling', horizonte: '1 to 2 weeks, hour by hour', frequencia: 'Daily',
        oque: 'Decides the exact order of what runs on each line. It groups products with the same strength and format to spend less time on cleaning and setups, checks that the material has arrived and releases the orders to the floor.',
        entradas: ['Firmed planned orders', 'Available material', 'Setup and cleaning matrix: the cost of switching from one product to another', 'People and shifts'],
        saidas: ['Production sequence per line', 'Orders released to the floor'],
        kpi: { aderencia: 'Schedule adherence', setups: 'Setups this week' }
      }
    }
  },
  {
    id: 'recebimento', ordem: 7, nivel: 'execucao', zona: 'almox',
    sap: [s('ME21N', 'Cria o pedido de compra', 'Creates the purchase order'),
      s('MIGO', 'Entrada de mercadoria (movimento 101)', 'Goods receipt (movement type 101)')],
    kpis: [
      { id: 'otif', valor: 88, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'descarga', valor: 50, meta: 45, sentido: 'menor', tol: 15, un: 'min' }
    ],
    txt: {
      pt: {
        nome: 'Compras e recebimento', curto: 'Recebimento', horizonte: 'O lead time de cada fornecedor e fábrica do grupo', frequencia: 'Diária',
        oque: 'Transforma as requisições do MRP em pedidos de compra e em pedidos entre empresas do grupo, acompanha fornecedores e fábricas do exterior e recebe o material. Todo lote entra em quarentena até o controle de qualidade liberar.',
        entradas: ['Requisições de compra do MRP', 'Contratos, preços e Incoterms', 'Documentos de importação e agenda de entrega'],
        saidas: ['Pedidos de compra', 'Material recebido, em quarentena', 'Matéria-prima liberada no almoxarifado'],
        kpi: { otif: 'OTIF dos fornecedores e fábricas do grupo', descarga: 'Tempo médio de descarga' }
      },
      en: {
        nome: 'Purchasing and receiving', curto: 'Receiving', horizonte: 'Each supplier and group plant lead time', frequencia: 'Daily',
        oque: 'Turns MRP requisitions into purchase orders and intercompany orders, follows up with suppliers and plants abroad and receives the material. Every lot goes into quarantine until quality control releases it.',
        entradas: ['Purchase requisitions from MRP', 'Contracts, prices and Incoterms', 'Import documents and delivery schedule'],
        saidas: ['Purchase orders', 'Received material, in quarantine', 'Raw material released in the store'],
        kpi: { otif: 'OTIF of suppliers and group plants', descarga: 'Average unloading time' }
      }
    }
  },
  {
    id: 'producao', ordem: 8, nivel: 'execucao', zona: 'fabrica',
    sap: [s('COR6N', 'Confirma a produção da ordem de processo (apontamento)', 'Confirms process order production (shop floor reporting)'),
      s('CO11N', 'Confirma a ordem de produção, na manufatura discreta', 'Confirms the production order, in discrete manufacturing')],
    kpis: [
      { id: 'oee', valor: 68, meta: 70, sentido: 'maior', tol: 5, un: '%' },
      { id: 'perdas', valor: 2.1, meta: 2, sentido: 'menor', tol: 1, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Chão de fábrica', curto: 'Produção', horizonte: 'Turno a turno', frequencia: 'Contínua, em até 3 turnos',
        oque: 'Onde o plano vira produto. As linhas prensam o pó em comprimidos, selam em blister e colocam em cartuchos e caixas. Cada turno aponta quanto produziu, quanto perdeu e quanto tempo parou, e esse dado volta para o planejamento.',
        entradas: ['Ordens liberadas pela programação', 'Material pesado e separado', 'Pessoas, máquinas e instruções de trabalho'],
        saidas: ['Produto acabado', 'Apontamentos: quantidade, perdas e paradas'],
        kpi: { oee: 'OEE da fábrica', perdas: 'Perdas de material' }
      },
      en: {
        nome: 'Shop floor', curto: 'Production', horizonte: 'Shift by shift', frequencia: 'Continuous, up to 3 shifts',
        oque: 'Where the plan becomes product. The lines press powder into tablets, seal them in blisters and put them into cartons and cases. Each shift reports how much it made, how much it lost and how long it stopped, and that data goes back to planning.',
        entradas: ['Orders released by scheduling', 'Material weighed and picked', 'People, machines and work instructions'],
        saidas: ['Finished goods', 'Shop floor reports: quantity, losses and stops'],
        kpi: { oee: 'Plant OEE', perdas: 'Material losses' }
      }
    }
  },
  {
    id: 'qualidade', ordem: 9, nivel: 'execucao', zona: 'cq',
    sap: [s('QA32', 'Lista de lotes de inspeção', 'Inspection lot worklist'),
      s('QA11', 'Decisão de uso do lote: aprova ou reprova', 'Usage decision: accept or reject the lot'),
      s('MSC3N', 'Consulta o lote, com fabricação e validade', 'Displays the batch, with manufacturing and expiry dates')],
    kpis: [
      { id: 'aprovacao', valor: 98.6, meta: 98, sentido: 'maior', tol: 2, un: '%' },
      { id: 'liberacao', valor: 6, meta: 5, sentido: 'menor', tol: 2, un: 'dias' }
    ],
    txt: {
      pt: {
        nome: 'Controle de qualidade', curto: 'Qualidade', horizonte: 'Lote a lote', frequencia: 'Contínua',
        oque: 'Analisa amostras da matéria-prima e do produto acabado. Na indústria farmacêutica o lote só sai da quarentena depois do laudo e da revisão do registro de fabricação, e esse tempo de liberação entra no lead time total.',
        entradas: ['Lotes recebidos e produzidos', 'Especificações e plano de inspeção', 'Registro de fabricação e amostras de cada lote'],
        saidas: ['Laudo e decisão de uso: aprovado ou reprovado', 'Lote liberado para uso ou venda'],
        kpi: { aprovacao: 'Lotes aprovados de primeira', liberacao: 'Tempo de liberação' }
      },
      en: {
        nome: 'Quality control', curto: 'Quality', horizonte: 'Lot by lot', frequencia: 'Continuous',
        oque: 'Tests samples of raw material and finished goods. In pharma the lot only leaves quarantine after the report and the batch record review, and that release time counts in the total lead time.',
        entradas: ['Received and produced lots', 'Specifications and inspection plan', 'Batch record and samples of each lot'],
        saidas: ['Report and usage decision: accepted or rejected', 'Lot released for use or sale'],
        kpi: { aprovacao: 'Lots accepted first time', liberacao: 'Release time' }
      }
    }
  },
  {
    id: 'estoque', ordem: 10, nivel: 'execucao', zona: 'armazem',
    sap: [s('MMBE', 'Visão geral do estoque de um material', 'Stock overview of one material'),
      s('MB52', 'Estoque por depósito', 'Warehouse stocks by storage location'),
      s('MB5M', 'Lista de validade dos lotes em estoque', 'List of batch expiry dates in stock')],
    kpis: [
      { id: 'cobertura', valor: 20, min: 15, max: 30, sentido: 'faixa', tol: 5, un: 'dias' },
      { id: 'acuracia', valor: 99.1, meta: 99.5, sentido: 'maior', tol: 0.5, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Estoque e armazém', curto: 'Estoque', horizonte: 'Dias de cobertura', frequencia: 'Diária, com inventário rotativo',
        oque: 'Guarda o produto acabado por lote e validade, com FEFO: o primeiro que vence é o primeiro que sai. Abastece o CD nacional e mede a cobertura de cada item em dias de venda, avisando quem está em risco de ruptura ou em excesso.',
        entradas: ['Produto acabado liberado pelo CQ', 'Previsão de vendas, para calcular a cobertura', 'Política de estoque de segurança e máximo'],
        saidas: ['Posição de estoque por item, lote e validade', 'Alertas de risco de ruptura e de excesso'],
        kpi: { cobertura: 'Cobertura média do produto acabado', acuracia: 'Acuracidade do inventário' }
      },
      en: {
        nome: 'Inventory and warehouse', curto: 'Inventory', horizonte: 'Days of cover', frequencia: 'Daily, with cycle counting',
        oque: 'Stores finished goods by lot and expiry date, using FEFO: first expired, first out. It feeds the national DC and measures each item cover in days of sales, flagging what is at risk of stockout or in excess.',
        entradas: ['Finished goods released by QC', 'Sales forecast, to calculate cover', 'Safety and maximum stock policy'],
        saidas: ['Stock position by item, lot and expiry', 'Stockout risk and excess alerts'],
        kpi: { cobertura: 'Average finished goods cover', acuracia: 'Inventory record accuracy' }
      }
    }
  },
  {
    id: 'expedicao', ordem: 11, nivel: 'execucao', zona: 'docas',
    sap: [s('VL01N', 'Cria a remessa do pedido de venda', 'Creates the outbound delivery'),
      s('VL02N', 'Separação e saída de mercadoria', 'Picking and post goods issue')],
    kpis: [
      { id: 'otif', valor: 93.5, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'fill', valor: 97.2, meta: 98, sentido: 'maior', tol: 3, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Expedição', curto: 'Expedição', horizonte: 'Dia a dia, carga a carga', frequencia: 'Diária',
        oque: 'Separa os pedidos, monta as cargas, confere, controla a temperatura quando precisa e carrega os caminhões para os CDs e os clientes. É aqui que o cliente sente o resultado do planejamento: chegou completo e no prazo, ou não.',
        entradas: ['Pedidos de venda', 'Estoque liberado', 'Agenda de transporte'],
        saidas: ['Cargas expedidas e notas fiscais', 'Confirmação de entrega'],
        kpi: { otif: 'OTIF (no prazo e completo)', fill: 'Fill rate (itens atendidos)' }
      },
      en: {
        nome: 'Shipping', curto: 'Shipping', horizonte: 'Day by day, load by load', frequencia: 'Daily',
        oque: 'Picks the orders, builds the loads, checks them, controls temperature when needed and loads the trucks to the DCs and customers. This is where the customer feels the result of planning: complete and on time, or not.',
        entradas: ['Sales orders', 'Released stock', 'Transport schedule'],
        saidas: ['Shipped loads and invoices', 'Proof of delivery'],
        kpi: { otif: 'OTIF (on time and in full)', fill: 'Fill rate (lines served)' }
      }
    }
  },
  {
    id: 'indicadores', ordem: 12, nivel: 'indicadores', zona: 'torre-indicadores',
    sap: [s('SAC', 'SAP Analytics Cloud: painéis com dados do S/4HANA e do IBP', 'SAP Analytics Cloud: dashboards on S/4HANA and IBP data'),
      s('MC.9', 'Análise de estoque por material (LIS)', 'Stock analysis by material (LIS)')],
    kpis: [
      { id: 'otif', valor: 93.5, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'giro', valor: 18, meta: 12, sentido: 'maior', tol: 2, un: 'x' }
    ],
    txt: {
      pt: {
        nome: 'Indicadores do PCP', curto: 'Indicadores', horizonte: 'Mensal, com olhar semanal', frequencia: 'Mensal, levados ao S&OP',
        oque: 'Fecha o ciclo. Cada etapa tem um número que mostra se o plano funcionou: acurácia na demanda, aderência no MPS, ocupação na capacidade, cobertura no estoque e OTIF no cliente. Eles voltam para o próximo S&OP, por BU e por região, e ajustam o plano.',
        entradas: ['Apontamentos da produção', 'Estoque e vendas reais', 'Entregas aos clientes'],
        saidas: ['Painel mensal de indicadores', 'Plano de ação para o próximo ciclo'],
        kpi: { otif: 'Nível de serviço ao cliente (OTIF)', giro: 'Giro do produto acabado no ano' }
      },
      en: {
        nome: 'Planning KPIs', curto: 'KPIs', horizonte: 'Monthly, with a weekly view', frequencia: 'Monthly, taken to S&OP',
        oque: 'Closes the loop. Each step has a number that shows whether the plan worked: accuracy in demand, adherence in the MPS, load in capacity, cover in inventory and OTIF at the customer. They go back to the next S&OP, by BU and by region, and adjust the plan.',
        entradas: ['Shop floor reports', 'Actual stock and sales', 'Customer deliveries'],
        saidas: ['Monthly KPI dashboard', 'Action plan for the next cycle'],
        kpi: { otif: 'Customer service level (OTIF)', giro: 'Finished goods turns per year' }
      }
    }
  }
];

// As três linhas da fábrica, na ordem do processo. A ocupação segue a mesma regra da capacidade (teto de 85%, tolerância de 5).
export const LINHAS = {
  L1: { ocupacao: 78, turnos: 3, pt: 'Tubo e blister', en: 'Tube and blister' },
  L2: { ocupacao: 96, turnos: 3, pt: 'Blister', en: 'Blistering' },
  L3: { ocupacao: 88, turnos: 2, pt: 'Pastilhas', en: 'Lozenges' }
};
export const statusLinha = l => statusKpi({ valor: LINHAS[l].ocupacao, meta: 85, sentido: 'menor', tol: 5 });

// Cobertura do produto acabado feito na fábrica local, em dias de venda somando todos os CDs, com a faixa de cada item.
export const SKUS = [
  { id: 'FAR-01', cobertura: 13, min: 18, max: 35, cor: '#3E8EF7', pt: 'Analgésico 500 mg', en: 'Painkiller 500 mg' },
  { id: 'FAR-02', cobertura: 22, min: 15, max: 30, cor: '#5FB0E8', pt: 'Anti-hipertensivo 50 mg', en: 'Blood pressure tablet 50 mg' },
  { id: 'FAR-03', cobertura: 24, min: 15, max: 30, cor: '#7C9CF5', pt: 'Antidiabético 850 mg', en: 'Diabetes tablet 850 mg' },
  { id: 'CON-01', cobertura: 24, min: 15, max: 30, cor: '#FFC857', pt: 'Vitamina C efervescente', en: 'Effervescent vitamin C' },
  { id: 'CON-02', cobertura: 41, min: 12, max: 28, cor: '#FF8FA3', pt: 'Pastilha para garganta', en: 'Throat lozenge' },
  { id: 'CON-03', cobertura: 9, min: 15, max: 30, cor: '#22B391', pt: 'Antiácido mastigável', en: 'Chewable antacid' },
  { id: 'CON-04', cobertura: 30, min: 15, max: 35, cor: '#C3E66B', pt: 'Cálcio com vitamina D', en: 'Calcium with vitamin D' }
];
export const classeCobertura = sku => (sku.cobertura < sku.min ? 'risco' : sku.cobertura > sku.max ? 'excesso' : 'faixa');

// KPIs da faixa do topo, no formato 'etapa.kpi'.
export const KPIS_TOPO = ['demanda.wmape', 'demanda.vies', 'demanda.fva', 'mps.aderencia', 'capacidade.gargalo', 'expedicao.otif'];
export function acharKpi(ref) {
  const [eid, kid] = ref.split('.');
  const etapa = ETAPAS.find(e => e.id === eid);
  const kpi = etapa && etapa.kpis.find(k => k.id === kid);
  return kpi ? { etapa, kpi } : null;
}

// Tour "Ciclo de IBP do mês": as 5 reuniões e o caminho do plano aprovado até o caminhão.
export const TOUR = [
  { etapa: 'portfolio', txt: {
    pt: 'O ciclo de dezembro abre com o portfólio das 3 BUs: entra o analgésico de 1 g em março e sai a pastilha sabor cereja, de cauda longa. A pastilha tem 41 dias de cobertura para uma faixa de 12 a 28.',
    en: 'The December cycle opens with the portfolio of the 3 BUs: the 1 g painkiller comes in for March and the long-tail cherry lozenge goes out. Lozenges have 41 days of cover against a 12 to 28 range.' } },
  { etapa: 'demanda', txt: {
    pt: 'Na revisão da demanda, o verão e a dengue puxam o analgésico de 500 mg para 7,2 mil caixas. O WMAPE está em 22%, perto do teto de 20%, e o FVA de -2 pontos mostra que o ajuste comercial piorou a previsão.',
    en: 'In the demand review, summer and dengue push the 500 mg painkiller to 7.2 thousand cases. WMAPE is 22%, close to the 20% ceiling, and FVA of -2 points shows the sales adjustment made the forecast worse.' } },
  { etapa: 'suprimentos', txt: {
    pt: 'A revisão de suprimentos mostra o gargalo: com essa demanda e o IFA 2 dias atrasado no navio, o blister chega a 96%, acima do teto de 85%. Abra os Cenários para testar as opções.',
    en: 'The supply review shows the bottleneck: with this demand and the API 2 days late at sea, blistering reaches 96%, above the 85% ceiling. Open Scenarios to test the options.' } },
  { etapa: 'reconciliacao', txt: {
    pt: 'Na reconciliação, cada opção vira dinheiro: o sábado extra custa R$ 27,6 mil por semana e devolve o OTIF à meta. A receita das 3 BUs está 3,2% abaixo do orçamento.',
    en: 'In the reconciliation, each option becomes money: the extra Saturday costs R$ 27.6 thousand a week and brings OTIF back to target. Revenue across the 3 BUs is 3.2% below budget.' } },
  { etapa: 'executiva', txt: {
    pt: 'A reunião executiva aprova o plano: blister também aos sábados em dezembro e parte do IFA de avião. Cada decisão sai com dono e prazo.',
    en: 'The executive meeting approves the plan: blistering on Saturdays in December too and part of the API by air. Every decision leaves with an owner and a deadline.' } },
  { etapa: 'mps', txt: {
    pt: 'O plano aprovado desce para o MPS, que o quebra em semanas: 1.200 caixas do analgésico na semana 51, dentro da zona congelada de 2 semanas.',
    en: 'The approved plan goes down to the MPS, which breaks it into weeks: 1,200 cases of painkiller in week 51, inside the 2-week frozen zone.' } },
  { etapa: 'mrp', txt: {
    pt: 'O MRP explode a lista de materiais: as 1.200 caixas pedem 1.200 kg de IFA e o estoque cobre 800 kg. Sai uma requisição de 400 kg para a fábrica da Ásia, já com a data antecipada.',
    en: 'MRP explodes the bill of materials: the 1,200 cases need 1,200 kg of API and stock covers 800 kg. A 400 kg requisition goes to the Asia plant, already with the earlier date.' } },
  { etapa: 'programacao', txt: {
    pt: 'A programação usa o sábado aprovado: o analgésico primeiro, depois os outros comprimidos do mesmo formato de blister, para cortar limpeza e setup.',
    en: 'Scheduling uses the approved Saturday: the painkiller first, then the other tablets with the same blister format, to cut cleaning and setups.' } },
  { etapa: 'producao', txt: {
    pt: 'Na fábrica, o pó vira comprimido, é selado no blister e encartuchado. Cada turno aponta quantidade, perdas e paradas, e o OEE fecha em 68%.',
    en: 'In the plant, powder becomes tablets, is sealed in blisters and boxed. Each shift reports quantity, losses and stops, and OEE ends at 68%.' } },
  { etapa: 'estoque', txt: {
    pt: 'As caixas vão para o armazém e a cobertura do analgésico sobe de 13 para 19 dias, de volta à faixa de 18 a 35.',
    en: 'The cases go to the warehouse and painkiller cover rises from 13 to 19 days, back in the 18 to 35 range.' } },
  { etapa: 'expedicao', txt: {
    pt: 'A carga sai pela doca 2 para o CD nacional, perto de São Paulo, e dali para os CDs regionais e os clientes. Entra no OTIF do mês, hoje em 93,5%.',
    en: 'The load leaves from dock 2 to the national DC near São Paulo, then on to the regional DCs and customers. It counts in this month’s OTIF, now at 93.5%.' } },
  { etapa: 'indicadores', txt: {
    pt: 'No fim do mês, os indicadores e os alertas voltam para a revisão de portfólio e de demanda de janeiro. O ciclo recomeça.',
    en: 'At month end, the KPIs and alerts go back to the January portfolio and demand reviews. The cycle starts again.' } }
];

// Textos da interface.
export const UI = {
  pt: {
    explorar: 'Explorar o mapa', dica: 'Arraste para girar, use a roda ou dois dedos para aproximar e clique numa etapa.',
    visaoGeral: 'Visão geral', isometrica: 'Isométrica', planta: 'De cima', girar: 'Girar', parar: 'Parar',
    tour: 'Ciclo de IBP do mês', anterior: 'Anterior', proximo: 'Próximo', sairTour: 'Sair do tour', passo: 'Passo',
    modo: 'Cor do mapa', modoStatus: 'Status', modoOcupacao: 'Ocupação', modoCobertura: 'Cobertura',
    ok: 'No prazo', atencao: 'Atenção', critico: 'Crítico', risco: 'Risco de ruptura', faixa: 'Na faixa', excesso: 'Excesso',
    plano: 'Plano descendo', real: 'Realizado subindo',
    oque: 'O que é', entradas: 'Entradas', saidas: 'Saídas', kpis: 'Indicadores', sap: 'No SAP', horizonte: 'Horizonte', frequencia: 'Frequência',
    meta: 'meta', teto: 'teto', faixaMeta: 'faixa', proximaEtapa: 'Próxima etapa', fechar: 'Fechar', etapas: 'Do ciclo de IBP ao caminhão',
    ibp: 'Ciclo de IBP', tatico: 'Tático', operacional: 'Operacional', execucao: 'Execução', indicadores: 'Indicadores',
    linha: 'Linha', ocupacao: 'ocupação', turnos: 'turnos', cobertura: 'cobertura', dias: 'dias', dia: 'dia',
    semWebgl: 'Este navegador não conseguiu abrir o 3D. O texto abaixo explica cada etapa do planejamento.',
    carregando: 'Montando a fábrica', etapaDe: 'Etapa', vezes: 'x no ano',
    // Rótulos da faixa de KPIs do topo, na ordem de KPIS_TOPO
    topo: ['WMAPE da previsão', 'Bias', 'FVA do ajuste', 'Aderência ao MPS', 'Ocupação do blister', 'OTIF ao cliente'],
    painel: 'INDICADORES · DEZEMBRO', voltarVisao: 'Voltar à visão geral', detalhes: 'Ver detalhes da etapa', concluir: 'Concluir',
    entradasDe: 'Recebe', saidasPara: 'Entrega', status: 'Situação', faixaAte: 'a', linhas: 'Linhas da fábrica', itensPa: 'Cobertura por item',
    voltarTour: 'Voltar ao tour', ciclo: 'O ciclo recomeça', fluxoNota: 'Do plano ao caminhão',
    nuvem: 'SAP na nuvem', erp: 'No ERP (transação)', portfolio: 'No meu portfólio', tipoProjeto: 'Projeto', tipoPublicacao: 'Publicação', tipoTrajetoria: 'Trajetória',
    cenarios: 'Cenários', alertas: 'Alertas', tituloCenarios: 'E se? Cenários do blister em dezembro', tituloAlertas: 'Alertas: o que está fora da meta',
    cenDemanda: 'Variação da demanda', cenAtraso: 'Atraso do IFA', cenSabado: 'Sábado extra no blister', cenReset: 'Voltar ao plano atual',
    cenOcupacao: 'Ocupação do blister', cenCobertura: 'Cobertura do analgésico', cenOtif: 'OTIF projetado', cenCusto: 'Custo extra por semana', cenRisco: 'Receita em risco por semana',
    cenNota: 'Modelo simples: horas disponíveis = 24 × (5 dias - 0,25 × dias de atraso) + 24 no sábado. Carga = 103,7 h × (1 + variação da demanda).',
    cenAtual: 'Plano atual', cenNovo: 'Cenário', kpiTendencia: 'Últimos 12 meses', kpiFormula: 'Fórmula', kpiSap: 'No SAP', kpiReuniao: 'Discutido em', irEtapa: 'Ir para a etapa', semAlerta: 'Nada fora da meta.',
    tutorial: 'Tutorial', pular: 'Pular', comecarCiclo: 'Começar o ciclo de IBP', explorarSozinho: 'Explorar sozinho', tutPasso: 'Tutorial',
    chipTutorial: 'Me guie pelo mapa (tutorial)', botEntrar: 'Primeira vez? Eu te guio pelo mapa em 1 minuto.', botCenario: 'Mexa nos controles e veja o blister mudar de cor.',
    andares: { ibp: 'Ciclo de IBP', tatico: 'Tático', operacional: 'Operacional' }, horizontesAndar: { ibp: 'mês a mês', tatico: 'semana a semana', operacional: 'dia a dia' },
    kpiTitulo: 'KPI do S&OP', cenarioAtivo: 'cenário',
    tut: [
      'Oi! Eu sou o guia do mapa. Esta é a ' + EMPRESA + ', uma multinacional de saúde inventada, com 3 BUs e um plano de S&OP funcionando, do mundo até o caminhão. Arraste para girar e use a roda do mouse ou dois dedos para aproximar.',
      'O mapa tem 3 níveis: Mundo, Brasil e Planta. Estes botões trocam o nível, e clicar no Brasil ou na fábrica também leva você para dentro.',
      'Filtre por BU: Farma, MedTech ou Consumo. As cores, as rotas e os números do mapa passam a mostrar só aquela unidade.',
      'No mundo ficam as 3 fábricas do grupo e as rotas de navio e avião até o Brasil. A cor da rota é o atraso: verde no prazo, amarelo e vermelho atrasados. Clique numa rota para ver o lead time, a carga e o que muda no S&OP.',
      'No Brasil estão os portos, os aeroportos, a fábrica local, os CDs e os hospitais com estoque consignado. Os caminhões e a cabotagem até o Norte levam o produto ao cliente.',
      'Aqui você troca a cor do mapa: status, cobertura, OTIF ou ocupação dos CDs. Verde está na meta, amarelo pede atenção e vermelho é crítico.',
      'Esta é a fábrica local. O prédio de vidro é o planejamento: em cima, as 5 reuniões do ciclo mensal de IBP; no meio, as semanas (MPS, MRP e capacidade); embaixo, os dias (programação).',
      'Cada etiqueta mostra o KPI principal da etapa. As linhas laranjas são o plano descendo; as verdes, o realizado subindo.',
      'Estes são os KPIs do nível em que você está. Clique em um para ver a tendência de 12 meses, a fórmula e onde ele mora no SAP IBP.',
      'Os alertas juntam a fábrica e a rede, como numa torre de controle. Clique num alerta e eu levo você até o problema, em qualquer nível.',
      'Nos cenários você testa um navio atrasado, uma greve no porto, um pico de demanda, uma parada no blister ou uma reposição urgente no hospital. Cada um abre no nível onde acontece e o mapa muda de cor na hora.',
      'Aqui estão as etapas do nível, da reunião de IBP até a expedição. Clique em qualquer uma para abrir o cartão com KPIs, SAP e links para os meus projetos.',
      'Pronto! Quer ver o ciclo de IBP do mês, reunião por reunião, até o caminhão sair?'
    ],
    // Rótulo curto do KPI principal, mostrado na etiqueta flutuante de cada etapa
    kc: { portfolio: 'cauda longa', demanda: 'WMAPE', suprimentos: 'blister no plano', reconciliacao: 'contra orçamento', executiva: 'aderência', mps: 'aderência', mrp: 'com falta', capacidade: 'no blister', programacao: 'aderência', recebimento: 'OTIF forn.', producao: 'OEE', qualidade: 'aprovados', estoque: 'de cobertura', expedicao: 'OTIF', indicadores: 'OTIF' }
  },
  en: {
    explorar: 'Explore the map', dica: 'Drag to rotate, scroll or pinch to zoom and click a step.',
    visaoGeral: 'Overview', isometrica: 'Isometric', planta: 'Top view', girar: 'Rotate', parar: 'Stop',
    tour: 'Monthly IBP cycle', anterior: 'Back', proximo: 'Next', sairTour: 'Leave tour', passo: 'Step',
    modo: 'Map color', modoStatus: 'Status', modoOcupacao: 'Load', modoCobertura: 'Cover',
    ok: 'On track', atencao: 'Attention', critico: 'Critical', risco: 'Stockout risk', faixa: 'In range', excesso: 'Excess',
    plano: 'Plan going down', real: 'Actuals going up',
    oque: 'What it is', entradas: 'Inputs', saidas: 'Outputs', kpis: 'KPIs', sap: 'In SAP', horizonte: 'Horizon', frequencia: 'Frequency',
    meta: 'target', teto: 'ceiling', faixaMeta: 'range', proximaEtapa: 'Next step', fechar: 'Close', etapas: 'From the IBP cycle to the truck',
    ibp: 'IBP cycle', tatico: 'Tactical', operacional: 'Operational', execucao: 'Execution', indicadores: 'KPIs',
    linha: 'Line', ocupacao: 'load', turnos: 'shifts', cobertura: 'cover', dias: 'days', dia: 'day',
    semWebgl: 'This browser could not open the 3D view. The text below explains each planning step.',
    carregando: 'Building the plant', etapaDe: 'Step', vezes: 'x a year',
    topo: ['Forecast WMAPE', 'Bias', 'Adjustment FVA', 'MPS adherence', 'Blistering load', 'Customer OTIF'],
    painel: 'KPIs · DECEMBER', voltarVisao: 'Back to overview', detalhes: 'See step details', concluir: 'Finish',
    entradasDe: 'Receives', saidasPara: 'Delivers', status: 'Status', faixaAte: 'to', linhas: 'Plant lines', itensPa: 'Cover by item',
    voltarTour: 'Back to the tour', ciclo: 'The cycle starts again', fluxoNota: 'From plan to truck',
    nuvem: 'SAP in the cloud', erp: 'In the ERP (transaction)', portfolio: 'In my portfolio', tipoProjeto: 'Project', tipoPublicacao: 'Article', tipoTrajetoria: 'Career',
    cenarios: 'Scenarios', alertas: 'Alerts', tituloCenarios: 'What if? Blistering scenarios in December', tituloAlertas: 'Alerts: what is off target',
    cenDemanda: 'Demand change', cenAtraso: 'API delay', cenSabado: 'Extra Saturday on blistering', cenReset: 'Back to the current plan',
    cenOcupacao: 'Blistering load', cenCobertura: 'Painkiller cover', cenOtif: 'Projected OTIF', cenCusto: 'Extra cost per week', cenRisco: 'Revenue at risk per week',
    cenNota: 'Simple model: available hours = 24 × (5 days - 0.25 × days of delay) + 24 on Saturday. Load = 103.7 h × (1 + demand change).',
    cenAtual: 'Current plan', cenNovo: 'Scenario', kpiTendencia: 'Last 12 months', kpiFormula: 'Formula', kpiSap: 'In SAP', kpiReuniao: 'Discussed in', irEtapa: 'Go to the step', semAlerta: 'Nothing off target.',
    tutorial: 'Tutorial', pular: 'Skip', comecarCiclo: 'Start the IBP cycle', explorarSozinho: 'Explore on my own', tutPasso: 'Tutorial',
    chipTutorial: 'Guide me through the map (tutorial)', botEntrar: 'First time here? I will guide you through the map in 1 minute.', botCenario: 'Move the controls and watch blistering change color.',
    andares: { ibp: 'IBP cycle', tatico: 'Tactical', operacional: 'Operational' }, horizontesAndar: { ibp: 'month by month', tatico: 'week by week', operacional: 'day by day' },
    kpiTitulo: 'S&OP KPI', cenarioAtivo: 'scenario',
    tut: [
      'Hi! I am the map guide. This is ' + EMPRESA + ', a made-up healthcare multinational with 3 BUs and a working S&OP plan, from the world down to the truck. Drag to rotate, scroll or pinch to zoom.',
      'The map has 3 levels: World, Brazil and Plant. These buttons switch levels, and clicking Brazil or the plant also takes you inside.',
      'Filter by BU: Pharma, MedTech or Consumer. Colours, routes and numbers on the map then show only that unit.',
      'The world level has the 3 group plants and the sea and air routes to Brazil. The route color is the delay: green on time, yellow and red late. Click a route to see the lead time, the cargo and what changes in S&OP.',
      'Brazil has the ports, airports, the local plant, the DCs and the hospitals with consignment stock. Trucks and coastal shipping up to the North take the product to the customer.',
      'Here you change the map color: status, coverage, OTIF or DC occupancy. Green is on target, yellow needs attention and red is critical.',
      'This is the local plant. The glass building is planning: at the top, the 5 meetings of the monthly IBP cycle; in the middle, weeks (MPS, MRP and capacity); at the bottom, days (scheduling).',
      'Each label shows the main KPI of the step. Orange lines are the plan going down; green ones, actuals going up.',
      'These are the KPIs of the level you are on. Click one to see the 12-month trend, the formula and where it lives in SAP IBP.',
      'Alerts gather the plant and the network, like a control tower. Click an alert and I will take you to the problem, on any level.',
      'In scenarios you test a late ship, a port strike, a demand peak, a blistering stop or an urgent hospital refill. Each one opens on the level where it happens and the map changes color right away.',
      'Here are the steps of the level, from the IBP meeting to shipping. Click any of them to open the card with KPIs, SAP and links to my projects.',
      'Done! Want to see this month’s IBP cycle, meeting by meeting, until the truck leaves?'
    ],
    kc: { portfolio: 'long tail', demanda: 'WMAPE', suprimentos: 'blister in plan', reconciliacao: 'vs budget', executiva: 'adherence', mps: 'adherence', mrp: 'short', capacidade: 'on blister', programacao: 'adherence', recebimento: 'supplier OTIF', producao: 'OEE', qualidade: 'accepted', estoque: 'of cover', expedicao: 'OTIF', indicadores: 'OTIF' }
  }
};

// Ciclo mensal de IBP: as 5 reuniões, na ordem em que acontecem (andar de cima do prédio).
export const IBP = ['portfolio', 'demanda', 'suprimentos', 'reconciliacao', 'executiva'];

// SAP na nuvem: o app do SAP IBP, do S/4HANA Cloud ou do SAP Analytics Cloud que cada etapa usa.
// app: o nome do app no SAP; quando tem palavra traduzível, vem nas duas línguas ([pt, en]).
const n = (produto, app, pt, en) => ({ produto, app: Array.isArray(app) ? { pt: app[0], en: app[1] } : { pt: app, en: app }, pt, en });
const NUVEM = {
  portfolio: [n('IBP', 'Manage Product Lifecycle', 'Lançamento, descontinuação e item que herda o histórico de outro', 'Launches, phase-outs and items that inherit another item\u2019s history'),
    n('S/4HANA Cloud', 'Manage Product Master Data', 'Cadastro e status do produto que vai ser lançado ou retirado', 'Master data and status of the product being launched or retired')],
  demanda: [n('IBP', 'Manage Forecast Models', 'Modelos estatísticos, limpeza de outliers e escolha do melhor modelo', 'Statistical models, outlier cleansing and best-fit selection'),
    n('IBP', 'Manage Forecast Error Calculations', 'WMAPE, Bias e FVA por família e por lag', 'WMAPE, Bias and FVA by family and lag'),
    n('IBP', 'Excel add-in', 'A planilha de planejamento ligada ao IBP, onde o consenso é digitado', 'The planning sheet connected to IBP, where the consensus is entered')],
  suprimentos: [n('IBP', ['Supply planning (heurística e otimizador)', 'Supply planning (heuristic and optimizer)'], 'Plano com restrição de capacidade e de material, rodado em job', 'Plan constrained by capacity and materials, run as a job'),
    n('IBP', 'Planner Workspaces', 'Telas de planejamento no navegador, por linha e por mês', 'Planning views in the browser, by line and month')],
  reconciliacao: [n('IBP', ['Versions e Scenarios', 'Versions and Scenarios'], 'Cenários paralelos (sábado extra, IFA de avião) comparados no Excel add-in', 'Parallel scenarios (extra Saturday, air freight for the API) compared in the Excel add-in'),
    n('SAC', 'SAP Analytics Cloud', 'Plano em reais contra o orçamento, por família', 'Plan in value against budget, by family')],
  executiva: [n('IBP', 'Process Management', 'Etapas do ciclo, prazos e responsáveis de cada reunião', 'Cycle steps, deadlines and owners of each meeting'),
    n('SAC', 'SAP Analytics Cloud', 'Painel executivo com plano, real e orçamento', 'Executive dashboard with plan, actuals and budget')],
  mps: [n('S/4HANA Cloud', 'Manage PIRs', 'Recebe o plano aprovado do IBP como necessidade independente', 'Receives the approved IBP plan as planned independent requirements'),
    n('IBP', 'Response and Supply', 'Replaneja a curto prazo quando um pedido grande entra', 'Short-term replanning when a large order comes in')],
  mrp: [n('S/4HANA Cloud', 'Schedule MRP Runs', 'Roda o MRP Live em lote, à noite', 'Runs MRP Live as a batch job overnight'),
    n('S/4HANA Cloud', 'Monitor Material Coverage', 'Lista os materiais que vão faltar e sugere a ação', 'Lists the materials that will run short and suggests the action')],
  capacidade: [n('S/4HANA Cloud', 'Manage Work Center Capacity', 'Turnos e horas disponíveis de cada linha', 'Shifts and available hours of each line'),
    n('IBP', 'Capacity Usage', 'Key figure do IBP que compara carga e capacidade no horizonte', 'IBP key figure that compares load and capacity across the horizon')],
  programacao: [n('S/4HANA Cloud', 'Capacity Scheduling Board', 'Arrasta as ordens no Gantt de cada linha', 'Drag-and-drop production orders on each line\u2019s Gantt'),
    n('S/4HANA Cloud', 'Manage Production Orders', 'Libera as ordens para a fábrica', 'Releases the orders to the floor')],
  recebimento: [n('S/4HANA Cloud', 'Manage Purchase Orders', 'Acompanha os pedidos de compra e as datas prometidas', 'Tracks purchase orders and promised dates'),
    n('S/4HANA Cloud', 'Post Goods Receipt for Purchasing Document', 'Dá entrada do material, que vai para a quarentena', 'Posts the receipt, which goes into quarantine')],
  producao: [n('S/4HANA Cloud', 'Manage Production Operations', 'Apontamento de quantidade, perdas e paradas por operação', 'Confirms quantity, scrap and downtime by operation')],
  qualidade: [n('S/4HANA Cloud', 'Manage Inspection Lots', 'Resultado das análises e decisão de uso do lote', 'Test results and usage decision for the lot')],
  estoque: [n('S/4HANA Cloud', 'Stock - Multiple Materials', 'Estoque por item, depósito e lote', 'Stock by item, storage location and batch'),
    n('IBP', 'Inventory optimization', 'Estoque de segurança calculado pela variabilidade da demanda e do lead time', 'Safety stock calculated from demand and lead time variability')],
  expedicao: [n('S/4HANA Cloud', 'Manage Outbound Deliveries', 'Separação, carregamento e saída das entregas', 'Picking, loading and goods issue of deliveries')],
  indicadores: [n('IBP', 'Monitor Custom Alerts', 'Alertas quando um KPI sai da meta, no estilo de uma torre de controle', 'Alerts when a KPI leaves its target, control-tower style'),
    n('SAC', 'SAP Analytics Cloud', 'Painel mensal de indicadores, ligado ao IBP e ao S/4HANA', 'Monthly KPI dashboard, connected to IBP and S/4HANA')]
};

// Links para o que o Alexandre já publicou no site (projetos, publicações e a trajetória).
const lk = (tipo, u, pt, en) => ({ tipo, u, pt, en });
const TRAJ = '../index.html#trajetoria';
const L = {
  sopMensal: lk('projeto', 'projetos/sop-mensal.html', 'S&OP mensal slide a slide', 'Monthly S&OP slide by slide'),
  forecast: lk('publicacao', 'publicacoes/forecast-erro.html', 'Seu forecast erra? Meça antes de culpar o comercial', 'Is your forecast wrong? Measure before blaming sales'),
  mps: lk('publicacao', 'publicacoes/mps-que-cabe-na-linha.html', 'O MPS que cabe na linha', 'The MPS that fits the line'),
  fabrica: lk('projeto', 'projetos/painel-fabrica.html', 'Capacidade e cobertura de uma fábrica de confeitos', 'Capacity and cover of a confectionery plant'),
  comercial: lk('projeto', 'projetos/planejamento-comercial.html', 'Planejamento comercial em Power BI', 'Commercial planning in Power BI'),
  pedido: lk('publicacao', 'publicacoes/ponto-de-pedido.html', 'Quanto pedir, quando pedir e quanto guardar', 'How much to order, when, and how much to keep'),
  importacao: lk('publicacao', 'publicacoes/importacao-jogo.html', 'Importação, o jogo dos prazos', 'Importing, the lead time game'),
  incoterms: lk('publicacao', 'publicacoes/incoterms.html', 'Incoterms na prática', 'Incoterms in practice'),
  invoices: lk('projeto', 'projetos/painel-invoices.html', 'Painel de invoices de importação', 'Import invoice dashboard'),
  validador: lk('projeto', 'projetos/validador-documentos.html', 'Validador de documentos', 'Document validator'),
  cobertura: lk('publicacao', 'publicacoes/cobertura-que-engana.html', 'Cobertura de estoque que engana', 'Inventory cover that misleads'),
  vencimentos: lk('projeto', 'projetos/cacador-vencimentos.html', 'Caçador de vencimentos (FEFO)', 'Expiry hunter (FEFO)'),
  ruptura: lk('projeto', 'projetos/boletim-ruptura.html', 'Boletim de ruptura', 'Stockout report'),
  lideres: lk('publicacao', 'publicacoes/lilly-x-novo.html', 'Dois líderes, um mercado: remédio, fábrica e preço', 'Two leaders, one market: drug, plant and price'),
  aquisicoes: lk('publicacao', 'publicacoes/sanofi-x-lilly.html', 'Muitas compras ou uma grande: duas formas de montar portfólio', 'Many deals or one big one: two ways to build a portfolio'),
  automacoes: lk('projeto', 'projetos/automacoes.html', 'Automações com Power Automate', 'Power Automate flows'),
  atlas: lk('projeto', 'projetos/atlas-bi.html', 'Atlas de BI: de onde vem cada número', 'BI atlas: where each number comes from'),
  ifomme: lk('projeto', 'projetos/ifomme.html', 'IFOMME: doar o que sobra antes de estragar', 'IFOMME: give away what is left before it spoils'),
  trajForecast: lk('trajetoria', TRAJ, 'Trajetória: forecast, MAPE, Bias e FVA no ciclo mensal de IBP', 'Career: forecast, MAPE, Bias and FVA in the monthly IBP cycle'),
  trajPaineis: lk('trajetoria', TRAJ, 'Trajetória: painéis em Power BI usados nos fóruns de IBP', 'Career: Power BI dashboards used in the IBP forums')
};
const LINKS = {
  portfolio: [L.sopMensal, L.lideres, L.aquisicoes], demanda: [L.forecast, L.trajForecast, L.sopMensal], suprimentos: [L.mps, L.fabrica],
  reconciliacao: [L.comercial, L.sopMensal], executiva: [L.sopMensal, L.trajPaineis, L.atlas], mps: [L.mps], mrp: [L.pedido],
  capacidade: [L.fabrica, L.mps], programacao: [L.fabrica], recebimento: [L.importacao, L.incoterms, L.invoices],
  producao: [L.fabrica, L.automacoes], qualidade: [L.validador], estoque: [L.cobertura, L.vencimentos, L.ifomme],
  expedicao: [L.ruptura, L.comercial], indicadores: [L.trajPaineis, L.automacoes, L.sopMensal, L.atlas]
};
ETAPAS.forEach((e, i) => { e.ordem = i + 1; e.nuvem = NUVEM[e.id]; e.links = LINKS[e.id]; });
// os mesmos links servem aos cartões dos locais e das rotas (pcp-rede-mapa.js)
export const LINKS_SITE = L;

// Histórico de janeiro a dezembro dos KPIs do topo (dezembro é o valor atual).
export const HIST = {
  'demanda.wmape': [27, 26, 25, 26, 24, 23, 24, 23, 22, 21, 21, 22],
  'demanda.vies': [7, 6, 6, 5, 5, 4, 3, 4, 3, 2, 3, 4],
  'demanda.fva': [-5, -4, -4, -3, -3, -2, -3, -2, -1, -1, -2, -2],
  'mps.aderencia': [88, 89, 90, 89, 91, 92, 93, 92, 93, 94, 92, 91],
  'capacidade.gargalo': [78, 76, 80, 82, 79, 81, 84, 86, 88, 90, 93, 96],
  'expedicao.otif': [92.1, 93, 94.2, 93.8, 95.1, 95.6, 96, 95.4, 95, 94.6, 94.1, 93.5]
};
export const MESES = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };

// O que cada KPI do topo mede, a fórmula, onde ele vive no SAP e em qual reunião do IBP é discutido.
export const DEF_KPI = {
  'demanda.wmape': { reuniao: 'demanda', chave: 'Manage Forecast Error Calculations (IBP): Consensus Demand contra Actuals',
    pt: { oque: 'Quanto a previsão errou, pesando cada item pelo volume. Erro de 22% quer dizer que, a cada 100 caixas previstas, 22 ficaram para mais ou para menos.', formula: 'WMAPE = soma de |real - previsão| ÷ soma do real, no lag 1', dono: 'Planejamento de demanda de cada BU', decisao: 'Rever o modelo estatístico e os ajustes das famílias com maior erro.' },
    en: { oque: 'How far the forecast missed, weighting each item by volume. A 22% error means that for every 100 cases forecast, 22 were over or under.', formula: 'WMAPE = sum of |actual - forecast| ÷ sum of actuals, at lag 1', dono: 'Demand planning of each BU', decisao: 'Review the statistical model and the adjustments of the families with the largest error.' } },
  'demanda.vies': { reuniao: 'demanda', chave: 'Manage Forecast Error Calculations (IBP): Bias',
    pt: { oque: 'Se a previsão erra sempre para o mesmo lado. Bias positivo é previsão acima do real, que vira estoque parado.', formula: 'Bias = soma de (previsão - real) ÷ soma do real', dono: 'Planejamento de demanda com o comercial', decisao: 'Corrigir a previsão antes que o desvio vire estoque parado ou falta.' },
    en: { oque: 'Whether the forecast always misses on the same side. Positive bias means forecasting above actuals, which turns into idle stock.', formula: 'Bias = sum of (forecast - actual) ÷ sum of actuals', dono: 'Demand planning with sales', decisao: 'Fix the forecast before the deviation turns into idle stock or shortage.' } },
  'demanda.fva': { reuniao: 'demanda', chave: 'Comparação do Statistical Forecast com o Consensus Demand (IBP)',
    pt: { oque: 'Se o ajuste manual melhorou ou piorou o forecast estatístico. FVA negativo quer dizer que o ajuste piorou a previsão.', formula: 'FVA = erro do estatístico - erro do consenso, em pontos', dono: 'Planejamento de demanda', decisao: 'Manter, reduzir ou retirar o ajuste manual de cada família.' },
    en: { oque: 'Whether the manual adjustment improved or worsened the statistical forecast. Negative FVA means the adjustment made it worse.', formula: 'FVA = statistical error - consensus error, in points', dono: 'Demand planning', decisao: 'Keep, reduce or drop the manual adjustment of each family.' } },
  'mps.aderencia': { reuniao: 'suprimentos', chave: 'Ordens de produção do S/4HANA contra o MPS da semana',
    pt: { oque: 'Quanto a fábrica produziu do que o MPS pediu, item a item e semana a semana.', formula: 'Aderência = itens produzidos dentro de ±5% do plano ÷ itens planejados', dono: 'Planejamento de produção', decisao: 'Reprogramar a semana e tratar a causa da perda.' },
    en: { oque: 'How much of the MPS the plant actually produced, item by item and week by week.', formula: 'Adherence = items produced within ±5% of plan ÷ planned items', dono: 'Production planning', decisao: 'Reschedule the week and tackle the cause of the loss.' } },
  'capacidade.gargalo': { reuniao: 'suprimentos', chave: 'Capacity Usage ÷ Capacity Supply (key figures do IBP)',
    pt: { oque: 'Quanto da capacidade do blister, o gargalo, o plano usa. Acima do teto de 85% não sobra folga para quebra, setup e pedido urgente.', formula: 'Ocupação = horas de carga ÷ horas disponíveis da linha', dono: 'Gerente de operações', decisao: 'Aprovar sábado extra, antecipar produção ou aceitar vender menos.' },
    en: { oque: 'How much of blistering capacity, the bottleneck, the plan uses. Above the 85% ceiling there is no slack for breakdowns, setups and rush orders.', formula: 'Load = load hours ÷ available line hours', dono: 'Operations manager', decisao: 'Approve an extra Saturday, build ahead or accept lower sales.' } },
  'expedicao.otif': { reuniao: 'executiva', chave: 'Entregas do S/4HANA, levadas ao SAP Analytics Cloud',
    pt: { oque: 'Pedidos entregues no dia combinado e completos. É o número que o cliente sente.', formula: 'OTIF = pedidos no prazo e completos ÷ pedidos entregues', dono: 'Gerente de logística', decisao: 'Priorizar reposição, rever o estoque de segurança e o transporte.' },
    en: { oque: 'Orders delivered on the agreed day and in full. It is the number the customer feels.', formula: 'OTIF = on-time, in-full orders ÷ orders delivered', dono: 'Logistics manager', decisao: 'Prioritise replenishment, review safety stock and transport.' } }
};

// Cenários "E se?" do blister (gargalo) em dezembro. Modelo simples e transparente:
// horas disponíveis = 24 × (5 dias - 0,25 × dias de atraso do IFA) + 24 se tiver sábado;
// carga = 103,7 h × (1 + variação da demanda); ocupação = carga ÷ horas disponíveis.
export const CENARIO_BASE = { demanda: 0, atrasoIfa: 2, sabado: false };
export const BLISTER = { horasSemana: 108, cargaSemana: 103.68, custoHora: 1150, caixasSemana: 4500 };
export function simular(c) {
  const d = (c.demanda || 0) / 100;
  const disp = 24 * (5 - 0.25 * (c.atrasoIfa || 0)) + (c.sabado ? 24 : 0);
  const carga = BLISTER.cargaSemana * (1 + d);
  const ocupacaoGargalo = Math.round(carga / disp * 1000) / 10;
  const atendimento = Math.min(1, disp / carga);
  const coberturaFoco = Math.round((13 + 6 * atendimento - 13 * d) * 10) / 10;
  const otif = Math.round((97 - 0.32 * Math.max(0, ocupacaoGargalo - 85) - 15 * (1 - atendimento)) * 10) / 10;
  const naoAtendido = Math.round((1 - atendimento) * BLISTER.caixasSemana * (1 + d));
  return {
    ocupacaoGargalo, atendimento, coberturaFoco, otif, naoAtendido,
    custoExtra: c.sabado ? 24 * BLISTER.custoHora : 0,
    receitaRisco: naoAtendido * PRECO_CAIXA,
    status: {
      ocupacaoGargalo: statusKpi({ valor: ocupacaoGargalo, meta: 85, sentido: 'menor', tol: 5 }),
      coberturaFoco: statusKpi({ valor: coberturaFoco, min: 18, max: 35, sentido: 'faixa', tol: 5 }),
      otif: statusKpi({ valor: otif, meta: 95, sentido: 'maior', tol: 5 })
    }
  };
}

// Alertas no estilo da torre de controle: tudo o que está fora da meta, crítico primeiro.
export function alertas(lg) {
  const num = v => (lg === 'en' ? String(v) : String(v).replace('.', ','));
  const u = x => (x === 'dias' ? (lg === 'en' ? ' days' : ' dias') : x === 'h' || x === 'min' ? ' ' + x : x || '');
  const lista = [];
  ETAPAS.forEach(e => e.kpis.forEach(k => {
    const st = statusKpi(k);
    if (st === 'ok') return;
    const alvo = k.sentido === 'faixa' ? (lg === 'en' ? 'range ' : 'faixa ') + num(k.min) + (lg === 'en' ? ' to ' : ' a ') + num(k.max) + u(k.un)
      : (lg === 'en' ? (k.sentido === 'menor' ? 'ceiling ' : 'target ') : (k.sentido === 'menor' ? 'teto ' : 'meta ')) + num(k.meta) + u(k.un);
    lista.push({ etapa: e.id, status: st, texto: e.txt[lg].kpi[k.id] + ': ' + num(k.valor) + u(k.un) + ' (' + alvo + ')' });
  }));
  SKUS.forEach(sku => {
    const st = statusKpi({ valor: sku.cobertura, min: sku.min, max: sku.max, sentido: 'faixa', tol: 5 });
    if (st === 'ok') return;
    lista.push({ etapa: 'estoque', status: st, texto: sku[lg] + ': ' + sku.cobertura + (lg === 'en' ? ' days of cover (range ' : ' dias de cobertura (faixa ') + sku.min + (lg === 'en' ? ' to ' : ' a ') + sku.max + ')' });
  });
  return lista.sort((a, b) => (a.status === b.status ? 0 : a.status === 'critico' ? -1 : 1));
}
