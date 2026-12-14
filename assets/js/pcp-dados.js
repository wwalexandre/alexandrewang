// Dados e textos do mapa 3D do PCP (projetos/mapa-pcp.html).
// Fábrica de confeitos inventada, com números fictícios e coerentes entre si: a linha 3 (chocolates)
// é o gargalo, o cacau atrasou no fornecedor e isso aparece no MRP, na capacidade e no OTIF.
// Sem DOM: o mesmo arquivo roda no navegador e no teste (node scripts/testar_mapa_pcp.mjs).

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
    id: 'demanda', ordem: 1, nivel: 'estrategico', zona: 'torre-demanda',
    sap: [s('IBP', 'SAP IBP for Demand: modelos estatísticos e previsão de consenso', 'SAP IBP for Demand: statistical models and consensus forecast'),
      s('MD61', 'Grava a previsão no ERP como necessidade independente', 'Stores the forecast in the ERP as planned independent requirements')],
    kpis: [
      { id: 'acuracia', valor: 78, meta: 80, sentido: 'maior', tol: 5, un: '%' },
      { id: 'vies', valor: 4, min: -5, max: 5, sentido: 'faixa', tol: 3, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Planejamento da demanda', curto: 'Demanda', horizonte: '18 meses, mês a mês', frequencia: 'Revisão mensal, com ajuste semanal dos itens críticos',
        oque: 'Estima quanto o mercado vai comprar de cada produto. Junta o histórico de vendas com o que vendas e marketing sabem (promoções, lançamentos, clientes novos) e chega a uma previsão de consenso, ainda sem olhar se a fábrica consegue produzir.',
        entradas: ['Histórico de vendas limpo, sem rupturas e eventos pontuais', 'Promoções, lançamentos e clientes novos, vindos de vendas e marketing', 'Sazonalidade: em confeitos, Páscoa e Natal pesam muito', 'Erro da previsão nos meses anteriores'],
        saidas: ['Previsão de consenso por família e por item, em caixas', 'Premissas e riscos para levar ao S&OP'],
        kpi: { acuracia: 'Acurácia da previsão (1 - WMAPE)', vies: 'Viés da previsão' }
      },
      en: {
        nome: 'Demand planning', curto: 'Demand', horizonte: '18 months, month by month', frequencia: 'Monthly review, with a weekly check on critical items',
        oque: 'Estimates how much the market will buy of each product. It combines sales history with what sales and marketing know (promotions, launches, new customers) and reaches a consensus forecast, before asking whether the plant can make it.',
        entradas: ['Clean sales history, without stockouts and one-off events', 'Promotions, launches and new customers from sales and marketing', 'Seasonality: in confectionery, Easter and Christmas weigh a lot', 'Forecast error in previous months'],
        saidas: ['Consensus forecast by family and by item, in cases', 'Assumptions and risks to take to S&OP'],
        kpi: { acuracia: 'Forecast accuracy (1 - WMAPE)', vies: 'Forecast bias' }
      }
    }
  },
  {
    id: 'sop', ordem: 2, nivel: 'estrategico', zona: 'torre-sop',
    sap: [s('IBP', 'SAP IBP for S&OP: planos, cenários e reunião de consenso', 'SAP IBP for S&OP: plans, scenarios and the consensus meeting'),
      s('MC88', 'Planejamento flexível, o S&OP clássico do ECC', 'Flexible planning, the classic S&OP in ECC')],
    kpis: [
      { id: 'aderencia', valor: 96, meta: 95, sentido: 'maior', tol: 5, un: '%' },
      { id: 'gaps', valor: 1, meta: 0, sentido: 'menor', tol: 2, un: '' }
    ],
    txt: {
      pt: {
        nome: 'S&OP (vendas e operações)', curto: 'S&OP', horizonte: '18 meses, por família', frequencia: 'Ciclo mensal em 5 etapas',
        oque: 'É o encontro mensal em que vendas, operações e finanças olham o mesmo número. Compara a demanda com a capacidade e o estoque, mostra os gaps e decide: produzir antes, fazer hora extra, terceirizar ou aceitar vender menos.',
        entradas: ['Previsão de consenso', 'Capacidade agregada das linhas', 'Estoque atual e metas de estoque', 'Orçamento e metas financeiras'],
        saidas: ['Plano de vendas e de produção aprovado, por família', 'Decisões registradas, com dono e prazo', 'Cenários e riscos para a diretoria'],
        kpi: { aderencia: 'Aderência ao plano de vendas', gaps: 'Gaps sem decisão no ciclo' }
      },
      en: {
        nome: 'S&OP (sales and operations)', curto: 'S&OP', horizonte: '18 months, by family', frequencia: 'Monthly cycle in 5 steps',
        oque: 'The monthly meeting where sales, operations and finance look at the same number. It compares demand with capacity and inventory, shows the gaps and decides: build ahead, add overtime, outsource or accept selling less.',
        entradas: ['Consensus forecast', 'Aggregate line capacity', 'Current inventory and inventory targets', 'Budget and financial targets'],
        saidas: ['Approved sales and production plan, by family', 'Recorded decisions, with owner and deadline', 'Scenarios and risks for leadership'],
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
        oque: 'Transforma o plano do S&OP em quanto produzir de cada item em cada semana. Respeita o estoque de segurança, os pedidos já firmes e a capacidade da linha gargalo. As 2 primeiras semanas ficam congeladas para a fábrica conseguir se organizar.',
        entradas: ['Plano de produção aprovado no S&OP', 'Pedidos firmes de clientes', 'Estoque disponível e estoque de segurança', 'Capacidade da linha gargalo'],
        saidas: ['Quantidade por item e por semana', 'Disponível para promessa (ATP) para o comercial'],
        kpi: { aderencia: 'Aderência ao MPS', congelado: 'Mudanças na zona congelada' }
      },
      en: {
        nome: 'Master production schedule (MPS)', curto: 'MPS', horizonte: '12 weeks, week by week', frequencia: 'Weekly, with 2 frozen weeks',
        oque: 'Turns the S&OP plan into how much of each item to make each week. It respects safety stock, firm orders and the capacity of the bottleneck line. The first 2 weeks are frozen so the plant can get organised.',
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
        oque: 'Explode o MPS pela lista de materiais: para cada caixa de chocolate, quanto de cacau, açúcar, leite e embalagem. Desconta o estoque e o que já foi comprado e diz o que falta, quanto e quando pedir.',
        entradas: ['MPS', 'Lista de materiais (BOM) de cada produto', 'Estoque e pedidos de compra em aberto', 'Lead time, lote mínimo e estoque de segurança de cada material'],
        saidas: ['Ordens planejadas de produção', 'Requisições de compra', 'Mensagens de exceção: antecipar, adiar ou cancelar'],
        kpi: { faltas: 'Materiais com falta prevista', excecoes: 'Mensagens de exceção tratadas' }
      },
      en: {
        nome: 'Material requirements planning (MRP)', curto: 'MRP', horizonte: 'Up to the longest purchasing lead time, day by day', frequencia: 'Daily, overnight run',
        oque: 'Explodes the MPS through the bill of materials: for each case of chocolate, how much cocoa, sugar, milk and packaging. It nets out stock and open purchases and says what is missing, how much and when to order.',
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
        entradas: ['MPS e ordens planejadas', 'Roteiros: tempo por caixa em cada linha', 'Turnos, feriados e manutenções', 'Eficiência real das linhas (OEE)'],
        saidas: ['Carga contra capacidade por linha e semana', 'Alerta de gargalo', 'Decisão: hora extra, sábado, antecipar ou trocar de linha'],
        kpi: { gargalo: 'Ocupação da linha gargalo (L3)', media: 'Ocupação média da fábrica' }
      },
      en: {
        nome: 'Capacity planning', curto: 'Capacity', horizonte: 'Same as the MPS, by line and week', frequencia: 'Weekly',
        oque: 'Checks whether the lines can handle the plan. It multiplies quantities by each routing time and compares with available hours, net of setup and stops. It shows the bottleneck before it becomes a delay.',
        entradas: ['MPS and planned orders', 'Routings: time per case on each line', 'Shifts, holidays and maintenance', 'Actual line efficiency (OEE)'],
        saidas: ['Load versus capacity by line and week', 'Bottleneck alert', 'Decision: overtime, Saturday, build ahead or switch lines'],
        kpi: { gargalo: 'Bottleneck line load (L3)', media: 'Average plant load' }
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
        oque: 'Decide a ordem exata do que roda em cada linha. Junta produtos parecidos para gastar menos tempo de setup, confere se o material já chegou e libera as ordens para a fábrica.',
        entradas: ['Ordens planejadas firmes', 'Material disponível', 'Matriz de setup: quanto custa trocar de um produto para outro', 'Pessoas e turnos'],
        saidas: ['Sequência de produção por linha', 'Ordens liberadas para a fábrica'],
        kpi: { aderencia: 'Aderência à programação', setups: 'Setups na semana' }
      },
      en: {
        nome: 'Production scheduling', curto: 'Scheduling', horizonte: '1 to 2 weeks, hour by hour', frequencia: 'Daily',
        oque: 'Decides the exact order of what runs on each line. It groups similar products to spend less time on setups, checks that the material has arrived and releases the orders to the floor.',
        entradas: ['Firmed planned orders', 'Available material', 'Setup matrix: the cost of switching from one product to another', 'People and shifts'],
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
        nome: 'Compras e recebimento', curto: 'Recebimento', horizonte: 'O lead time de cada fornecedor', frequencia: 'Diária',
        oque: 'Transforma as requisições do MRP em pedidos de compra, acompanha os fornecedores e recebe o material. Todo lote entra em quarentena até o controle de qualidade liberar.',
        entradas: ['Requisições de compra do MRP', 'Contratos e preços', 'Nota fiscal e agenda de entrega'],
        saidas: ['Pedidos de compra', 'Material recebido, em quarentena', 'Matéria-prima liberada no almoxarifado'],
        kpi: { otif: 'OTIF dos fornecedores', descarga: 'Tempo médio de descarga' }
      },
      en: {
        nome: 'Purchasing and receiving', curto: 'Receiving', horizonte: 'Each supplier lead time', frequencia: 'Daily',
        oque: 'Turns MRP requisitions into purchase orders, follows up with suppliers and receives the material. Every lot goes into quarantine until quality control releases it.',
        entradas: ['Purchase requisitions from MRP', 'Contracts and prices', 'Invoice and delivery schedule'],
        saidas: ['Purchase orders', 'Received material, in quarantine', 'Raw material released in the store'],
        kpi: { otif: 'Supplier OTIF', descarga: 'Average unloading time' }
      }
    }
  },
  {
    id: 'producao', ordem: 8, nivel: 'execucao', zona: 'fabrica',
    sap: [s('COR6N', 'Confirma a produção da ordem de processo (apontamento)', 'Confirms process order production (shop floor reporting)'),
      s('CO11N', 'Confirma a ordem de produção, na manufatura discreta', 'Confirms the production order, in discrete manufacturing')],
    kpis: [
      { id: 'oee', valor: 76, meta: 75, sentido: 'maior', tol: 5, un: '%' },
      { id: 'perdas', valor: 2.1, meta: 2, sentido: 'menor', tol: 1, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Chão de fábrica', curto: 'Produção', horizonte: 'Turno a turno', frequencia: 'Contínua, em até 3 turnos',
        oque: 'Onde o plano vira produto. As três linhas cozinham, moldam, resfriam e embalam. Cada turno aponta quanto produziu, quanto perdeu e quanto tempo parou, e esse dado volta para o planejamento.',
        entradas: ['Ordens liberadas pela programação', 'Material separado no almoxarifado', 'Pessoas, máquinas e instruções de trabalho'],
        saidas: ['Produto acabado', 'Apontamentos: quantidade, perdas e paradas'],
        kpi: { oee: 'OEE da fábrica', perdas: 'Perdas de material' }
      },
      en: {
        nome: 'Shop floor', curto: 'Production', horizonte: 'Shift by shift', frequencia: 'Continuous, up to 3 shifts',
        oque: 'Where the plan becomes product. The three lines cook, mould, cool and pack. Each shift reports how much it made, how much it lost and how long it stopped, and that data goes back to planning.',
        entradas: ['Orders released by scheduling', 'Material picked in the store', 'People, machines and work instructions'],
        saidas: ['Finished goods', 'Shop floor reports: quantity, losses and stops'],
        kpi: { oee: 'Plant OEE', perdas: 'Material losses' }
      }
    }
  },
  {
    id: 'qualidade', ordem: 9, nivel: 'execucao', zona: 'cq',
    sap: [s('QA32', 'Lista de lotes de inspeção', 'Inspection lot worklist'),
      s('QA11', 'Decisão de uso do lote: aprova ou reprova', 'Usage decision: accept or reject the lot')],
    kpis: [
      { id: 'aprovacao', valor: 98.6, meta: 98, sentido: 'maior', tol: 2, un: '%' },
      { id: 'liberacao', valor: 30, meta: 24, sentido: 'menor', tol: 12, un: 'h' }
    ],
    txt: {
      pt: {
        nome: 'Controle de qualidade', curto: 'Qualidade', horizonte: 'Lote a lote', frequencia: 'Contínua',
        oque: 'Analisa amostras da matéria-prima e do produto acabado. Só depois do laudo o lote sai da quarentena e pode ser usado ou vendido. O tempo de liberação entra no lead time total.',
        entradas: ['Lotes recebidos e produzidos', 'Especificações e plano de inspeção', 'Amostras de cada lote'],
        saidas: ['Laudo e decisão de uso: aprovado ou reprovado', 'Lote liberado para uso ou venda'],
        kpi: { aprovacao: 'Lotes aprovados de primeira', liberacao: 'Tempo de liberação' }
      },
      en: {
        nome: 'Quality control', curto: 'Quality', horizonte: 'Lot by lot', frequencia: 'Continuous',
        oque: 'Tests samples of raw material and finished goods. Only after the report does the lot leave quarantine and become usable or sellable. Release time counts in the total lead time.',
        entradas: ['Received and produced lots', 'Specifications and inspection plan', 'Samples from each lot'],
        saidas: ['Report and usage decision: accepted or rejected', 'Lot released for use or sale'],
        kpi: { aprovacao: 'Lots accepted first time', liberacao: 'Release time' }
      }
    }
  },
  {
    id: 'estoque', ordem: 10, nivel: 'execucao', zona: 'armazem',
    sap: [s('MMBE', 'Visão geral do estoque de um material', 'Stock overview of one material'),
      s('MB52', 'Estoque por depósito', 'Warehouse stocks by storage location')],
    kpis: [
      { id: 'cobertura', valor: 22, min: 15, max: 30, sentido: 'faixa', tol: 5, un: 'dias' },
      { id: 'acuracia', valor: 97.8, meta: 98, sentido: 'maior', tol: 2, un: '%' }
    ],
    txt: {
      pt: {
        nome: 'Estoque e armazém', curto: 'Estoque', horizonte: 'Dias de cobertura', frequencia: 'Diária, com inventário rotativo',
        oque: 'Guarda o produto acabado por lote e validade, com FEFO: o primeiro que vence é o primeiro que sai. Mede a cobertura de cada item em dias de venda e avisa quem está em risco de ruptura ou em excesso.',
        entradas: ['Produto acabado liberado pelo CQ', 'Previsão de vendas, para calcular a cobertura', 'Política de estoque de segurança e máximo'],
        saidas: ['Posição de estoque por item, lote e validade', 'Alertas de risco de ruptura e de excesso'],
        kpi: { cobertura: 'Cobertura média do produto acabado', acuracia: 'Acuracidade do inventário' }
      },
      en: {
        nome: 'Inventory and warehouse', curto: 'Inventory', horizonte: 'Days of cover', frequencia: 'Daily, with cycle counting',
        oque: 'Stores finished goods by lot and expiry date, using FEFO: first expired, first out. It measures each item cover in days of sales and flags what is at risk of stockout or in excess.',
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
        oque: 'Separa os pedidos, monta as cargas, confere e carrega os caminhões. É aqui que o cliente sente o resultado de todo o PCP: chegou completo e no prazo, ou não.',
        entradas: ['Pedidos de venda', 'Estoque liberado', 'Agenda de transporte'],
        saidas: ['Cargas expedidas e notas fiscais', 'Confirmação de entrega'],
        kpi: { otif: 'OTIF (no prazo e completo)', fill: 'Fill rate (itens atendidos)' }
      },
      en: {
        nome: 'Shipping', curto: 'Shipping', horizonte: 'Day by day, load by load', frequencia: 'Daily',
        oque: 'Picks the orders, builds the loads, checks and loads the trucks. This is where the customer feels the result of the whole planning chain: complete and on time, or not.',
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
      { id: 'giro', valor: 14, meta: 12, sentido: 'maior', tol: 2, un: 'x' }
    ],
    txt: {
      pt: {
        nome: 'Indicadores do PCP', curto: 'Indicadores', horizonte: 'Mensal, com olhar semanal', frequencia: 'Mensal, levados ao S&OP',
        oque: 'Fecha o ciclo. Cada etapa tem um número que mostra se o plano funcionou: acurácia na demanda, aderência no MPS, ocupação na capacidade, cobertura no estoque e OTIF no cliente. Eles voltam para o próximo S&OP e ajustam o plano.',
        entradas: ['Apontamentos da produção', 'Estoque e vendas reais', 'Entregas aos clientes'],
        saidas: ['Painel mensal de indicadores', 'Plano de ação para o próximo ciclo'],
        kpi: { otif: 'Nível de serviço ao cliente (OTIF)', giro: 'Giro de estoque no ano' }
      },
      en: {
        nome: 'Planning KPIs', curto: 'KPIs', horizonte: 'Monthly, with a weekly view', frequencia: 'Monthly, taken to S&OP',
        oque: 'Closes the loop. Each step has a number that shows whether the plan worked: accuracy in demand, adherence in the MPS, load in capacity, cover in inventory and OTIF at the customer. They go back to the next S&OP and adjust the plan.',
        entradas: ['Shop floor reports', 'Actual stock and sales', 'Customer deliveries'],
        saidas: ['Monthly KPI dashboard', 'Action plan for the next cycle'],
        kpi: { otif: 'Customer service level (OTIF)', giro: 'Inventory turns per year' }
      }
    }
  }
];

// As três linhas da fábrica. A ocupação segue a mesma regra da capacidade (teto de 85%, tolerância de 5).
export const LINHAS = {
  L1: { ocupacao: 78, turnos: 3, pt: 'Balas', en: 'Hard candy' },
  L2: { ocupacao: 88, turnos: 2, pt: 'Gomas', en: 'Gummies' },
  L3: { ocupacao: 96, turnos: 3, pt: 'Chocolates', en: 'Chocolates' }
};
export const statusLinha = l => statusKpi({ valor: LINHAS[l].ocupacao, meta: 85, sentido: 'menor', tol: 5 });

// Cobertura do produto acabado, em dias de venda, com a faixa de cada item.
export const SKUS = [
  { id: 'BAL-01', cobertura: 41, min: 15, max: 30, cor: '#7FD8BE', pt: 'Bala de menta', en: 'Mint candy' },
  { id: 'BAL-02', cobertura: 24, min: 15, max: 30, cor: '#FF8FA3', pt: 'Bala de frutas', en: 'Fruit candy' },
  { id: 'BAL-03', cobertura: 34, min: 12, max: 28, cor: '#FFC857', pt: 'Pirulito', en: 'Lollipop' },
  { id: 'GOM-01', cobertura: 19, min: 15, max: 30, cor: '#FF9F5A', pt: 'Goma de ursinho', en: 'Gummy bears' },
  { id: 'GOM-02', cobertura: 9, min: 15, max: 30, cor: '#C3E66B', pt: 'Goma ácida', en: 'Sour gummies' },
  { id: 'CHO-01', cobertura: 13, min: 18, max: 35, cor: '#9B6A45', pt: 'Chocolate ao leite', en: 'Milk chocolate' },
  { id: 'CHO-02', cobertura: 26, min: 18, max: 35, cor: '#C79A6B', pt: 'Bombom recheado', en: 'Filled bonbon' },
  { id: 'CHO-03', cobertura: 21, min: 18, max: 35, cor: '#B98CFF', pt: 'Drágea de chocolate', en: 'Chocolate dragee' }
];
export const classeCobertura = sku => (sku.cobertura < sku.min ? 'risco' : sku.cobertura > sku.max ? 'excesso' : 'faixa');

// KPIs da faixa do topo, no formato 'etapa.kpi'.
export const KPIS_TOPO = ['demanda.acuracia', 'mps.aderencia', 'capacidade.gargalo', 'estoque.cobertura', 'expedicao.otif'];
export function acharKpi(ref) {
  const [eid, kid] = ref.split('.');
  const etapa = ETAPAS.find(e => e.id === eid);
  const kpi = etapa && etapa.kpis.find(k => k.id === kid);
  return kpi ? { etapa, kpi } : null;
}

// Tour "Siga um pedido": 1.200 caixas de chocolate ao leite para uma rede de supermercados, na semana 51.
export const TOUR = [
  { etapa: 'demanda', txt: {
    pt: 'O pedido nasce na previsão. A demanda de chocolate ao leite em dezembro é de 18 mil caixas, puxada pelo Natal. A acurácia do mês está em 78%, perto da meta de 80%.',
    en: 'The order starts in the forecast. December demand for milk chocolate is 18 thousand cases, driven by Christmas. Accuracy this month is 78%, close to the 80% target.' } },
  { etapa: 'sop', txt: {
    pt: 'No S&OP de novembro, vendas, operações e finanças aprovaram o plano de dezembro com um alerta: a linha 3 passa do teto de 85%. A decisão foi rodar a L3 também aos sábados.',
    en: 'In the November S&OP, sales, operations and finance approved the December plan with a warning: line 3 goes over the 85% ceiling. The decision was to run L3 on Saturdays too.' } },
  { etapa: 'mps', txt: {
    pt: 'O MPS quebra o plano em semanas. As 1.200 caixas entram na semana 51, dentro da zona congelada de 2 semanas: a partir daqui, mudar custa caro.',
    en: 'The MPS breaks the plan into weeks. The 1,200 cases go into week 51, inside the 2-week frozen zone: from here on, changes are expensive.' } },
  { etapa: 'mrp', txt: {
    pt: 'O MRP explode a lista de materiais: 1.200 caixas pedem 960 kg de cacau em pó, e o estoque cobre 640 kg. Sai uma requisição de compra de 320 kg e um alerta de falta.',
    en: 'MRP explodes the bill of materials: 1,200 cases need 960 kg of cocoa powder, and stock covers 640 kg. A purchase requisition for 320 kg goes out with a shortage alert.' } },
  { etapa: 'recebimento', txt: {
    pt: 'O fornecedor de cacau entrega 2 dias atrasado. O OTIF dos fornecedores está em 88%, abaixo da meta de 95%. O lote entra em quarentena até a análise.',
    en: 'The cocoa supplier delivers 2 days late. Supplier OTIF is 88%, below the 95% target. The lot goes into quarantine until it is tested.' } },
  { etapa: 'capacidade', txt: {
    pt: 'Com o cacau atrasado, a L3 tem menos dias para produzir. A carga da semana chega a 96% da capacidade: a linha 3 é o gargalo.',
    en: 'With the cocoa late, L3 has fewer days to produce. The week load reaches 96% of capacity: line 3 is the bottleneck.' } },
  { etapa: 'programacao', txt: {
    pt: 'A programação reordena a semana: chocolate ao leite primeiro, depois as drágeas, juntando sabores parecidos para cortar setups. A ordem é liberada para a fábrica.',
    en: 'Scheduling resequences the week: milk chocolate first, then dragees, grouping similar flavours to cut setups. The order is released to the floor.' } },
  { etapa: 'producao', txt: {
    pt: 'Na linha 3, o chocolate é temperado, moldado, passa pelo túnel de resfriamento e é embalado. Cada turno aponta quantidade, perdas e paradas.',
    en: 'On line 3, the chocolate is tempered, moulded, goes through the cooling tunnel and is packed. Each shift reports quantity, losses and stops.' } },
  { etapa: 'qualidade', txt: {
    pt: 'O CQ analisa o lote e libera em 30 horas, acima da meta de 24. O lote é aprovado de primeira.',
    en: 'QC tests the lot and releases it in 30 hours, above the 24-hour target. The lot is accepted first time.' } },
  { etapa: 'estoque', txt: {
    pt: 'As caixas vão para o armazém. A cobertura do chocolate ao leite sobe de 13 para 19 dias e volta para a faixa de 18 a 35.',
    en: 'The cases go to the warehouse. Milk chocolate cover rises from 13 to 19 days and is back in the 18 to 35 range.' } },
  { etapa: 'expedicao', txt: {
    pt: 'A carga sai pela doca 2 no dia combinado. O pedido entra no OTIF do mês, hoje em 93,5%.',
    en: 'The load leaves from dock 2 on the agreed day. The order counts in this month OTIF, now at 93.5%.' } },
  { etapa: 'indicadores', txt: {
    pt: 'No fim do mês, os indicadores fecham o ciclo: acurácia, aderência ao MPS e OTIF voltam para o próximo S&OP, que decide o que mudar.',
    en: 'At month end, the KPIs close the loop: accuracy, MPS adherence and OTIF go back to the next S&OP, which decides what to change.' } }
];

// Textos da interface.
export const UI = {
  pt: {
    explorar: 'Explorar o mapa', dica: 'Arraste para girar, use a roda ou dois dedos para aproximar e clique numa etapa.',
    visaoGeral: 'Visão geral', isometrica: 'Isométrica', planta: 'Planta', girar: 'Girar', parar: 'Parar',
    tour: 'Siga um pedido', anterior: 'Anterior', proximo: 'Próximo', sairTour: 'Sair do tour', passo: 'Passo',
    modo: 'Cor do mapa', modoStatus: 'Status', modoOcupacao: 'Ocupação', modoCobertura: 'Cobertura',
    ok: 'No prazo', atencao: 'Atenção', critico: 'Crítico', risco: 'Risco de ruptura', faixa: 'Na faixa', excesso: 'Excesso',
    plano: 'Plano descendo', real: 'Realizado subindo',
    oque: 'O que é', entradas: 'Entradas', saidas: 'Saídas', kpis: 'Indicadores', sap: 'No SAP', horizonte: 'Horizonte', frequencia: 'Frequência',
    meta: 'meta', teto: 'teto', faixaMeta: 'faixa', proximaEtapa: 'Próxima etapa', fechar: 'Fechar', etapas: 'Etapas do PCP',
    estrategico: 'Estratégico', tatico: 'Tático', operacional: 'Operacional', execucao: 'Execução', indicadores: 'Indicadores',
    linha: 'Linha', ocupacao: 'ocupação', turnos: 'turnos', cobertura: 'cobertura', dias: 'dias', dia: 'dia',
    semWebgl: 'Este navegador não conseguiu abrir o 3D. O texto abaixo explica cada etapa do PCP.',
    carregando: 'Montando a fábrica', etapaDe: 'Etapa', vezes: 'x no ano',
    // Rótulos da faixa de KPIs do topo, na ordem de KPIS_TOPO
    topo: ['Acurácia da previsão', 'Aderência ao MPS', 'Ocupação da L3', 'Cobertura do PA', 'OTIF ao cliente'],
    painel: 'INDICADORES · DEZEMBRO', voltarVisao: 'Voltar à visão geral', detalhes: 'Ver detalhes da etapa', concluir: 'Concluir',
    entradasDe: 'Recebe', saidasPara: 'Entrega', status: 'Situação', faixaAte: 'a', linhas: 'Linhas da fábrica', itensPa: 'Cobertura por item',
    voltarTour: 'Voltar ao tour', ciclo: 'O ciclo recomeça', fluxoNota: 'Do plano ao caminhão',
    // Rótulo curto do KPI principal, mostrado na etiqueta flutuante de cada etapa
    kc: { demanda: 'acurácia', sop: 'aderência', mps: 'aderência', mrp: 'com falta', capacidade: 'na L3', programacao: 'aderência', recebimento: 'OTIF forn.', producao: 'OEE', qualidade: 'aprovados', estoque: 'de cobertura', expedicao: 'OTIF', indicadores: 'OTIF' }
  },
  en: {
    explorar: 'Explore the map', dica: 'Drag to rotate, scroll or pinch to zoom and click a step.',
    visaoGeral: 'Overview', isometrica: 'Isometric', planta: 'Top view', girar: 'Rotate', parar: 'Stop',
    tour: 'Follow an order', anterior: 'Back', proximo: 'Next', sairTour: 'Leave tour', passo: 'Step',
    modo: 'Map colour', modoStatus: 'Status', modoOcupacao: 'Load', modoCobertura: 'Cover',
    ok: 'On track', atencao: 'Attention', critico: 'Critical', risco: 'Stockout risk', faixa: 'In range', excesso: 'Excess',
    plano: 'Plan going down', real: 'Actuals going up',
    oque: 'What it is', entradas: 'Inputs', saidas: 'Outputs', kpis: 'KPIs', sap: 'In SAP', horizonte: 'Horizon', frequencia: 'Frequency',
    meta: 'target', teto: 'ceiling', faixaMeta: 'range', proximaEtapa: 'Next step', fechar: 'Close', etapas: 'Planning steps',
    estrategico: 'Strategic', tatico: 'Tactical', operacional: 'Operational', execucao: 'Execution', indicadores: 'KPIs',
    linha: 'Line', ocupacao: 'load', turnos: 'shifts', cobertura: 'cover', dias: 'days', dia: 'day',
    semWebgl: 'This browser could not open the 3D view. The text below explains each planning step.',
    carregando: 'Building the plant', etapaDe: 'Step', vezes: 'x a year',
    topo: ['Forecast accuracy', 'MPS adherence', 'L3 load', 'FG cover', 'Customer OTIF'],
    painel: 'KPIs · DECEMBER', voltarVisao: 'Back to overview', detalhes: 'See step details', concluir: 'Finish',
    entradasDe: 'Receives', saidasPara: 'Delivers', status: 'Status', faixaAte: 'to', linhas: 'Plant lines', itensPa: 'Cover by item',
    voltarTour: 'Back to the tour', ciclo: 'The cycle starts again', fluxoNota: 'From plan to truck',
    kc: { demanda: 'accuracy', sop: 'adherence', mps: 'adherence', mrp: 'short', capacidade: 'on L3', programacao: 'adherence', recebimento: 'supplier OTIF', producao: 'OEE', qualidade: 'accepted', estoque: 'of cover', expedicao: 'OTIF', indicadores: 'OTIF' }
  }
};
