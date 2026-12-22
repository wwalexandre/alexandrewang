// Atlas de BI: dados fictícios da Meridara, a mesma farmacêutica inventada do Mapa 3D do IBP.
// Nenhum nome, número ou pessoa é real. Cada item: [id, área, subárea pt|en, nome pt|en,
// volume de dados por mês, dias desde a última atualização, descrição pt|en, ligações (ids)].
// Uma ligação vai de quem usa para quem é usado (o painel usa o KPI, o KPI usa a tabela).
(function () {
  const AREAS = [
    'Organograma|Org chart', 'Ciclo S&OP e IBP|S&OP and IBP cycle', 'Indicadores|KPIs', 'Painéis de BI|BI dashboards',
    'Sistemas|Systems', 'Dados e tabelas|Data and tables', 'Portfólio|Portfolio', 'Canais e clientes|Channels and customers', 'Fábrica e logística|Plant and logistics',
  ];
  const I = [
    // Organograma
    ['ceo', 0, 'Diretoria|Leadership', 'Presidente (CEO)|Chief Executive Officer', 120, 20, 'Aprova o plano de consenso na reunião executiva.|Approves the consensus plan in the executive meeting.', ['exec', 'p-exec', 'receita']],
    ['dir-sc', 0, 'Diretoria|Leadership', 'Diretor de Supply Chain|Supply Chain Director', 340, 4, 'Dono do ciclo de S&OP e do nível de serviço.|Owns the S&OP cycle and the service level.', ['exec', 'sup', 'otif', 'doh', 'p-exec', 'ger-plan', 'ger-bi']],
    ['dir-com', 0, 'Diretoria|Leadership', 'Diretora Comercial|Commercial Director', 300, 6, 'Leva a visão de mercado e as metas de venda para o consenso.|Brings the market view and sales targets to the consensus.', ['dem', 'exec', 'receita', 'kam', 'mkt', 'p-mercado']],
    ['dir-fin', 0, 'Diretoria|Leadership', 'Diretor Financeiro (CFO)|Chief Financial Officer', 260, 12, 'Fecha o plano em valor e cuida do capital de giro.|Closes the plan in value and watches working capital.', ['fin', 'exec', 'cg', 'margem', 'ctrl']],
    ['dir-ind', 0, 'Diretoria|Leadership', 'Diretora Industrial|Plant Director', 280, 9, 'Responde pela capacidade, pelo OEE e pela liberação dos lotes.|Answers for capacity, OEE and batch release.', ['sup', 'oee', 'fab', 'qa', 'p-fab']],
    ['ger-plan', 0, 'Planejamento|Planning', 'Gerente de Planejamento|Planning Manager', 820, 2, 'Conduz as revisões de demanda e de supply e prepara a reunião executiva.|Runs the demand and supply reviews and prepares the executive meeting.', ['dem', 'sup', 'cons', 'exec', 'dp', 'sp', 'p-exec', 'ibp-sop']],
    ['dp', 0, 'Planejamento|Planning', 'Demand Planner|Demand Planner', 1900, 1, 'Faz a previsão estatística, ajusta com o comercial e mede a acurácia.|Builds the statistical forecast, adjusts it with sales and tracks accuracy.', ['dem', 'mape', 'bias', 'fva', 'ibp-d', 't-prev', 't-vendas', 'p-dem', 'mkt']],
    ['sp', 0, 'Planejamento|Planning', 'Supply Planner|Supply Planner', 1700, 1, 'Transforma a demanda em plano de produção e de compras.|Turns demand into a production and purchasing plan.', ['sup', 'mps', 'doh', 'ibp-s', 't-cap', 'p-estoque', 'mp']],
    ['mp', 0, 'Planejamento|Planning', 'Planejador de Materiais (MRP)|Materials Planner (MRP)', 1400, 3, 'Garante insumo e embalagem para o plano, pedido a pedido.|Secures raw and packaging materials for the plan, order by order.', ['mrp', 'sap-mm', 't-bom', 'imp', 'lt']],
    ['pcp', 0, 'Planejamento|Planning', 'Analista de PCP|Production Scheduler', 1600, 2, 'Sequencia as linhas e acompanha a aderência ao plano.|Sequences the lines and tracks plan adherence.', ['seq', 'ader', 'sap-pp', 't-op', 'p-fab']],
    ['ger-bi', 0, 'Dados e BI|Data and BI', 'Coordenador de BI|BI Lead', 600, 5, 'Define o que vira painel, quem é dono de cada KPI e o que é desligado.|Decides what becomes a dashboard, who owns each KPI and what gets switched off.', ['p-exec', 'p-kpi', 'pbi', 'dw', 'an-bi', 'eng-dados']],
    ['an-bi', 0, 'Dados e BI|Data and BI', 'Analista de BI|BI Analyst', 2400, 0, 'Monta os painéis em Power BI e escreve as medidas em DAX.|Builds the Power BI dashboards and writes the DAX measures.', ['pbi', 'p-dem', 'p-rupt', 'p-estoque', 'p-otif', 'p-venc', 'p-kpi', 'dw']],
    ['eng-dados', 0, 'Dados e BI|Data and BI', 'Engenheira de Dados|Data Engineer', 3100, 1, 'Leva os dados do SAP e do mercado para o data lake, todo dia.|Moves SAP and market data into the data lake every day.', ['lake', 'dw', 'sap-sd', 'sap-mm', 'mkt-data', 't-vendas', 't-est']],
    ['ds', 0, 'Dados e BI|Data and BI', 'Cientista de Dados|Data Scientist', 900, 7, 'Testa modelos de previsão e mede se eles agregam valor (FVA).|Tests forecast models and measures whether they add value (FVA).', ['py', 't-prev', 'fva', 'lake']],
    ['mkt', 0, 'Áreas parceiras|Partner teams', 'Gerente de Produto|Product Manager', 380, 10, 'Traz campanhas, lançamentos e a leitura do sell-out.|Brings campaigns, launches and the sell-out reading.', ['dem', 'lanc', 'p-mercado', 'port']],
    ['kam', 0, 'Áreas parceiras|Partner teams', 'Key Account Manager|Key Account Manager', 420, 6, 'Negocia com redes e distribuidores e avisa o estoque no canal.|Negotiates with chains and distributors and flags channel stock.', ['redes', 'dist', 'sit', 'dem']],
    ['reg', 0, 'Áreas parceiras|Partner teams', 'Assuntos Regulatórios|Regulatory Affairs', 150, 30, 'Libera registros e mudanças de bula que travam ou soltam um lançamento.|Clears registrations and leaflet changes that block or release a launch.', ['lanc', 'desc', 'port']],
    ['qa', 0, 'Áreas parceiras|Partner teams', 'Garantia da Qualidade|Quality Assurance', 520, 3, 'Aprova cada lote antes de ele virar estoque disponível.|Approves every batch before it becomes available stock.', ['ql', 'lims', 'lt']],
    ['ctrl', 0, 'Áreas parceiras|Partner teams', 'Controladoria|Controlling', 700, 8, 'Converte o plano em volume para valor e compara com o orçamento.|Converts the volume plan into value and compares it with the budget.', ['fin', 'sap-fi', 't-orc', 'margem']],
    // Ciclo S&OP e IBP
    ['port', 1, 'Mensal|Monthly', 'Revisão de portfólio|Portfolio review', 260, 9, 'Primeira etapa do mês: lançamentos, descontinuações e mudanças de mix.|First step of the month: launches, discontinuations and mix changes.', ['lanc', 'desc', 'ibp-sop']],
    ['dem', 1, 'Mensal|Monthly', 'Revisão de demanda|Demand review', 2200, 2, 'Fecha a previsão de 24 meses com comercial e marketing.|Closes the 24-month forecast with sales and marketing.', ['t-prev', 'mape', 'bias', 'p-dem', 'ibp-d', 'p-mercado']],
    ['sup', 1, 'Mensal|Monthly', 'Revisão de supply|Supply review', 1800, 2, 'Confere se a fábrica e os fornecedores dão conta da demanda.|Checks whether the plant and suppliers can meet demand.', ['t-cap', 'doh', 'oee', 'ibp-s', 'p-estoque', 'p-fab']],
    ['fin', 1, 'Mensal|Monthly', 'Reconciliação financeira|Financial reconciliation', 900, 5, 'Passa o plano para reais e acha a distância para o orçamento.|Turns the plan into money and finds the gap to the budget.', ['receita', 'cg', 't-orc', 'sap-fi']],
    ['exec', 1, 'Mensal|Monthly', 'Reunião executiva (MBR)|Executive meeting (MBR)', 400, 4, 'Decide os trade-offs e aprova um plano só para a empresa.|Decides the trade-offs and approves one plan for the company.', ['p-exec', 'p-kpi', 'cons']],
    ['cons', 1, 'Mensal|Monthly', 'Plano de consenso|Consensus plan', 1500, 4, 'O número único que todas as áreas seguem no mês.|The single number every team follows during the month.', ['t-cons', 'ibp-sop', 'mps']],
    ['mps', 1, 'Execução|Execution', 'Plano mestre (MPS)|Master production schedule', 1300, 3, 'Quanto produzir de cada item por semana, dentro da capacidade.|How much of each item to make each week, within capacity.', ['t-cap', 'sap-pp', 'ibp-s', 'mrp']],
    ['mrp', 1, 'Execução|Execution', 'MRP|MRP run', 5200, 1, 'Explode a lista técnica e gera as necessidades de compra.|Explodes the bill of materials and creates purchase requirements.', ['t-bom', 'sap-mm', 'imp']],
    ['seq', 1, 'Execução|Execution', 'Sequenciamento de linhas|Line sequencing', 900, 1, 'Ordem das ordens de produção em cada linha, turno a turno.|Order of production orders on each line, shift by shift.', ['t-op', 'linhas', 'sap-pp']],
    ['torre', 1, 'Semanal|Weekly', 'Torre de controle semanal|Weekly control tower', 700, 0, 'Olha a semana: ruptura, atraso de lote e pedido grande.|Looks at the week: stockouts, late batches and big orders.', ['p-rupt', 'otif', 'rupt', 't-ped']],
    ['reun-rupt', 1, 'Semanal|Weekly', 'Reunião de ruptura|Stockout meeting', 300, 0, 'Decide o que fazer com cada falta: antecipar, trocar ou avisar o cliente.|Decides what to do about each shortage: expedite, swap or tell the customer.', ['p-rupt', 'rupt', 'ns']],
    // Indicadores
    ['mape', 2, 'Demanda|Demand', 'MAPE|MAPE', 2600, 1, 'Erro absoluto médio da previsão em %, por família e mês.|Mean absolute percentage forecast error, by family and month.', ['t-prev', 't-vendas']],
    ['bias', 2, 'Demanda|Demand', 'Bias da previsão|Forecast bias', 2600, 1, 'Mostra se a previsão erra sempre para cima ou para baixo.|Shows whether the forecast keeps erring high or low.', ['t-prev', 't-vendas']],
    ['fva', 2, 'Demanda|Demand', 'FVA (valor agregado)|FVA (forecast value added)', 1300, 7, 'Quanto cada ajuste melhora ou piora a previsão estatística.|How much each adjustment improves or worsens the statistical forecast.', ['t-prev', 't-cons', 't-vendas']],
    ['acc', 2, 'Demanda|Demand', 'Acurácia por família|Accuracy by family', 1100, 12, 'A acurácia aberta por BU e família, para achar onde o erro mora.|Accuracy split by BU and family, to find where the error lives.', ['mape', 't-mat']],
    ['otif', 2, 'Serviço|Service', 'OTIF|OTIF', 3400, 0, 'Pedidos entregues no prazo e completos.|Orders delivered on time and in full.', ['t-ped', 't-entregas']],
    ['fill', 2, 'Serviço|Service', 'Fill rate|Fill rate', 3000, 1, 'Quanto do volume pedido saiu na primeira entrega.|How much of the ordered volume left in the first delivery.', ['t-ped', 't-entregas']],
    ['rupt', 2, 'Serviço|Service', 'Ruptura|Stockout rate', 2800, 0, 'Itens sem estoque disponível com pedido em aberto.|Items with no available stock and open orders.', ['t-est', 't-ped']],
    ['ns', 2, 'Serviço|Service', 'Nível de serviço|Service level', 2900, 1, 'Meta de atendimento acordada com cada canal.|Service target agreed with each channel.', ['otif', 'fill']],
    ['doh', 2, 'Estoque|Inventory', 'Cobertura em dias (DOH)|Days on hand (DOH)', 3600, 1, 'Quantos dias de demanda o estoque cobre.|How many days of demand the stock covers.', ['t-est', 't-cons']],
    ['slob', 2, 'Estoque|Inventory', 'Estoque SLOB|SLOB inventory', 1500, 6, 'Estoque parado ou obsoleto, candidato a baixa.|Slow-moving or obsolete stock, a write-off candidate.', ['t-est', 't-vendas']],
    ['venc', 2, 'Estoque|Inventory', 'Estoque a vencer|Near-expiry stock', 1800, 2, 'Lotes que vencem antes de o canal conseguir vender.|Batches that expire before the channel can sell them.', ['t-est']],
    ['giro', 2, 'Estoque|Inventory', 'Giro de estoque|Inventory turns', 1200, 14, 'Quantas vezes o estoque roda no ano.|How many times stock turns over in a year.', ['t-est', 't-vendas']],
    ['sit', 2, 'Estoque|Inventory', 'Estoque no canal (SIT)|Stock in trade (SIT)', 1600, 5, 'Dias de estoque parado no distribuidor e nas redes.|Days of stock sitting at distributors and chains.', ['t-mercado', 't-vendas']],
    ['oee', 2, 'Produção|Production', 'OEE|OEE', 2100, 1, 'Disponibilidade x performance x qualidade de cada linha.|Availability x performance x quality of each line.', ['t-op', 'linhas']],
    ['ader', 2, 'Produção|Production', 'Aderência ao plano|Plan adherence', 1900, 1, 'O que a fábrica fez contra o que o MPS pediu.|What the plant made against what the MPS asked.', ['t-op', 'mps']],
    ['lt', 2, 'Produção|Production', 'Lead time de liberação|Release lead time', 1100, 3, 'Dias entre o fim da produção e a liberação do lote.|Days between the end of production and batch release.', ['t-op', 'lims']],
    ['cg', 2, 'Finanças|Finance', 'Capital de giro|Working capital', 800, 9, 'Dinheiro preso em estoque e em contas a receber.|Cash tied up in stock and receivables.', ['t-est', 'sap-fi']],
    ['receita', 2, 'Finanças|Finance', 'Receita vs orçamento|Revenue vs budget', 1000, 5, 'Distância entre o plano e o orçamento do ano.|Gap between the plan and the yearly budget.', ['t-vendas', 't-orc', 't-cons']],
    ['margem', 2, 'Finanças|Finance', 'Margem bruta|Gross margin', 900, 9, 'Margem por BU e por item, depois do custo padrão.|Margin by BU and item, after standard cost.', ['t-vendas', 'sap-fi']],
    // Painéis de BI
    ['p-exec', 3, 'Executivo|Executive', 'Painel executivo do S&OP|S&OP executive dashboard', 4200, 3, 'Uma tela para a reunião executiva: demanda, supply, estoque e valor.|One screen for the executive meeting: demand, supply, stock and value.', ['ns', 'doh', 'receita', 'mape', 'cg', 'pbi']],
    ['p-kpi', 3, 'Executivo|Executive', 'Scorecard mensal de KPIs|Monthly KPI scorecard', 3800, 4, 'Cada KPI com meta, dono e tendência de 13 meses.|Each KPI with target, owner and a 13-month trend.', ['otif', 'mape', 'doh', 'slob', 'oee', 'margem', 'pbi']],
    ['p-dem', 3, 'Demanda|Demand', 'Painel de acurácia da previsão|Forecast accuracy dashboard', 3300, 1, 'MAPE, bias e FVA por família, com o ranking dos maiores erros.|MAPE, bias and FVA by family, ranking the biggest misses.', ['mape', 'bias', 'fva', 'acc', 'pbi']],
    ['p-mercado', 3, 'Demanda|Demand', 'Painel de mercado (sell-out)|Market dashboard (sell-out)', 2700, 6, 'Venda na ponta por região e participação de mercado.|Sell-out by region and market share.', ['t-mercado', 'sit', 'pbi']],
    ['p-rupt', 3, 'Supply|Supply', 'Boletim de ruptura|Stockout bulletin', 3900, 0, 'Lista semanal do que falta e do que dá para resolver com estoque no CD.|Weekly list of what is missing and what DC stock can fix.', ['rupt', 'ns', 't-est', 'pbi']],
    ['p-estoque', 3, 'Supply|Supply', 'Painel de cobertura e SLOB|Coverage and SLOB dashboard', 3600, 2, 'Cobertura por item contra a faixa ideal e o estoque parado.|Coverage per item against the target band and slow-moving stock.', ['doh', 'slob', 'giro', 'pbi']],
    ['p-venc', 3, 'Supply|Supply', 'Caçador de vencimentos|Expiry hunter', 2300, 2, 'Lotes que vão vencer, por canal, com a ação sugerida.|Batches about to expire, by channel, with the suggested action.', ['venc', 't-est', 'pbi']],
    ['p-otif', 3, 'Supply|Supply', 'Painel de OTIF|OTIF dashboard', 3100, 1, 'OTIF e fill rate por canal, cliente e transportadora.|OTIF and fill rate by channel, customer and carrier.', ['otif', 'fill', 'transp', 'pbi']],
    ['p-fab', 3, 'Supply|Supply', 'Painel de capacidade da fábrica|Plant capacity dashboard', 2600, 3, 'Ocupação das linhas, OEE e aderência ao plano.|Line utilization, OEE and plan adherence.', ['oee', 'ader', 't-cap', 'pbi']],
    ['l1', 3, 'Legado|Legacy', 'Relatório de vendas 2019|2019 sales report', 2900, 410, 'Ninguém abre há mais de um ano: candidato a desligar.|Nobody has opened it for over a year: a switch-off candidate.', []],
    ['l2', 3, 'Legado|Legacy', 'Planilha de previsão antiga|Old forecast spreadsheet', 1700, 380, 'Substituída pelo SAP IBP, mas ainda no servidor.|Replaced by SAP IBP but still on the server.', []],
    ['l3', 3, 'Legado|Legacy', 'Painel de metas de 2021|2021 targets dashboard', 1200, 520, 'Metas antigas que confundem quem chega.|Old targets that confuse newcomers.', []],
    // Sistemas
    ['sap-mm', 4, 'ERP|ERP', 'SAP S/4HANA MM|SAP S/4HANA MM', 6800, 1, 'Compras, estoque e cadastro de materiais.|Purchasing, inventory and material master.', ['t-mat', 't-est']],
    ['sap-pp', 4, 'ERP|ERP', 'SAP S/4HANA PP|SAP S/4HANA PP', 5400, 1, 'Ordens de produção, lista técnica e roteiros.|Production orders, bills of materials and routings.', ['t-op', 't-bom', 't-rot']],
    ['sap-sd', 4, 'ERP|ERP', 'SAP S/4HANA SD|SAP S/4HANA SD', 7200, 0, 'Pedidos, remessas e faturamento.|Sales orders, deliveries and billing.', ['t-ped', 't-entregas', 't-vendas', 't-cli']],
    ['sap-fi', 4, 'ERP|ERP', 'SAP S/4HANA FI/CO|SAP S/4HANA FI/CO', 4100, 2, 'Custo padrão, margem e resultado.|Standard cost, margin and P&L.', ['t-orc', 't-cal']],
    ['ibp-d', 4, 'Planejamento|Planning', 'SAP IBP Demand|SAP IBP Demand', 3500, 1, 'Previsão estatística e ajustes do demand planner.|Statistical forecast and demand planner adjustments.', ['t-prev', 't-vendas']],
    ['ibp-s', 4, 'Planejamento|Planning', 'SAP IBP Supply|SAP IBP Supply', 3200, 1, 'Plano de supply com restrição de capacidade.|Capacity-constrained supply plan.', ['t-cap', 't-est', 't-cons']],
    ['ibp-sop', 4, 'Planejamento|Planning', 'SAP IBP S&OP|SAP IBP S&OP', 2100, 4, 'Cenários e o plano de consenso do mês.|Scenarios and the monthly consensus plan.', ['t-cons', 't-orc']],
    ['lake', 4, 'Dados|Data', 'Data lake|Data lake', 9000, 0, 'Cópia diária do SAP, do mercado e da qualidade.|Daily copy of SAP, market and quality data.', ['sap-sd', 'sap-mm', 'sap-pp', 'mkt-data', 'lims', 'wms']],
    ['dw', 4, 'Dados|Data', 'Data warehouse|Data warehouse', 8200, 0, 'Tabelas tratadas e com regra única para os painéis.|Clean tables with one set of rules for the dashboards.', ['lake', 't-vendas', 't-est', 't-ped', 't-prev', 't-cons', 't-mercado']],
    ['pbi', 4, 'Dados|Data', 'Power BI|Power BI', 7600, 0, 'Onde os painéis moram e são publicados.|Where the dashboards live and get published.', ['dw']],
    ['py', 4, 'Dados|Data', 'Python (modelos)|Python (models)', 1400, 7, 'Modelos de previsão testados fora do IBP.|Forecast models tested outside IBP.', ['lake', 't-vendas']],
    ['excel', 4, 'Dados|Data', 'Excel|Excel', 1100, 3, 'Ainda usado para ajustes rápidos antes da reunião.|Still used for quick tweaks before the meeting.', ['t-cons']],
    ['wms', 4, 'Dados|Data', 'WMS do CD|DC WMS', 4300, 0, 'Endereço, lote e validade de cada palete.|Location, batch and expiry of every pallet.', ['t-est']],
    ['lims', 4, 'Dados|Data', 'LIMS (qualidade)|LIMS (quality)', 2000, 2, 'Resultados de análise e status de cada lote.|Test results and status of every batch.', []],
    ['mkt-data', 4, 'Dados|Data', 'Base de auditoria de mercado|Market audit data', 3000, 5, 'Sell-out das farmácias por região, comprado de um provedor.|Pharmacy sell-out by region, bought from a provider.', []],
    // Dados e tabelas
    ['t-mat', 5, 'Mestres|Master data', 'Cadastro de materiais|Material master', 900, 3, 'Item, família, BU, validade e unidade.|Item, family, BU, shelf life and unit.', []],
    ['t-cli', 5, 'Mestres|Master data', 'Cadastro de clientes|Customer master', 700, 6, 'Cliente, canal, região e prazo de entrega.|Customer, channel, region and delivery lead time.', []],
    ['t-bom', 5, 'Mestres|Master data', 'Lista técnica (BOM)|Bill of materials', 1100, 15, 'Insumos e embalagens de cada produto.|Raw and packaging materials of each product.', ['t-mat']],
    ['t-rot', 5, 'Mestres|Master data', 'Roteiro de produção|Routing', 600, 21, 'Linha, tempo de setup e velocidade de cada item.|Line, setup time and speed of each item.', ['t-mat']],
    ['t-cal', 5, 'Mestres|Master data', 'Calendário fiscal|Fiscal calendar', 50, 60, 'Semanas e meses que todos os painéis usam.|Weeks and months every dashboard uses.', []],
    ['t-vendas', 5, 'Transacionais|Transactions', 'Vendas faturadas|Billed sales', 9800, 0, 'Uma linha por nota fiscal e item.|One row per invoice line.', ['t-mat', 't-cli', 't-cal']],
    ['t-ped', 5, 'Transacionais|Transactions', 'Carteira de pedidos|Order book', 7400, 0, 'Pedidos em aberto, com data pedida e prometida.|Open orders, with requested and promised dates.', ['t-mat', 't-cli']],
    ['t-est', 5, 'Transacionais|Transactions', 'Posição de estoque por lote|Stock by batch', 8800, 0, 'Saldo diário por item, lote, validade e local.|Daily balance by item, batch, expiry and location.', ['t-mat', 'wms']],
    ['t-op', 5, 'Transacionais|Transactions', 'Ordens de produção|Production orders', 5100, 1, 'Ordem, linha, quantidade planejada e real.|Order, line, planned and actual quantity.', ['t-mat', 't-rot']],
    ['t-entregas', 5, 'Transacionais|Transactions', 'Entregas e remessas|Deliveries', 6900, 0, 'Saída do CD e chegada no cliente.|Leaving the DC and arriving at the customer.', ['t-ped', 'transp']],
    ['t-prev', 5, 'Planejamento|Planning', 'Previsão estatística|Statistical forecast', 4800, 1, '24 meses por item e cliente, gerada no IBP.|24 months by item and customer, generated in IBP.', ['t-vendas', 't-cal']],
    ['t-cons', 5, 'Planejamento|Planning', 'Previsão de consenso|Consensus forecast', 4100, 4, 'A previsão aprovada na reunião executiva.|The forecast approved in the executive meeting.', ['t-prev']],
    ['t-cap', 5, 'Planejamento|Planning', 'Capacidade das linhas|Line capacity', 800, 10, 'Horas disponíveis por linha e turno.|Available hours per line and shift.', ['t-rot', 'linhas']],
    ['t-mercado', 5, 'Planejamento|Planning', 'Sell-out por região|Sell-out by region', 5600, 5, 'Venda das farmácias, mês a mês.|Pharmacy sales, month by month.', ['mkt-data']],
    ['t-orc', 5, 'Planejamento|Planning', 'Orçamento anual|Annual budget', 300, 45, 'Meta de volume e valor do ano.|Volume and value target for the year.', ['t-cal']],
    // Portfólio
    ['bu-gen', 6, 'Unidades de negócio|Business units', 'BU Genéricos|Generics BU', 3900, 2, 'Muito volume, preço baixo e briga de estoque no canal.|High volume, low price and a fight over channel stock.', ['dist', 'redes', 'gov', 'mape', 'sit', 't-mat']],
    ['bu-otc', 6, 'Unidades de negócio|Business units', 'BU OTC (sem receita)|OTC BU', 3300, 4, 'Vendas com campanha e sazonalidade forte.|Campaign-driven sales with strong seasonality.', ['redes', 'ecom', 'p-mercado', 't-mat']],
    ['bu-hosp', 6, 'Unidades de negócio|Business units', 'BU Hospitalar|Hospital BU', 2400, 3, 'Pedidos de hospital e licitação, com prazo curto.|Hospital and tender orders with short lead times.', ['hosp', 'gov', 'otif', 't-mat']],
    ['bu-onco', 6, 'Unidades de negócio|Business units', 'BU Oncologia|Oncology BU', 1200, 5, 'Pouco volume, alto valor e cadeia fria.|Low volume, high value and cold chain.', ['hosp', 'venc', 'imp', 't-mat']],
    ['lanc', 6, 'Ciclo de vida|Lifecycle', 'Lançamentos|Launches', 700, 6, 'Itens novos sem histórico, previstos por analogia.|New items with no history, forecast by analogy.', ['t-mat', 'dem']],
    ['desc', 6, 'Ciclo de vida|Lifecycle', 'Descontinuações|Discontinuations', 400, 11, 'Itens saindo, com risco de virar SLOB.|Items being phased out, at risk of becoming SLOB.', ['slob', 't-mat']],
    // Canais e clientes
    ['dist', 7, 'Canais|Channels', 'Distribuidores|Distributors', 4400, 1, 'Compram em volume e abastecem as farmácias pequenas.|Buy in volume and supply small pharmacies.', ['t-cli', 't-ped']],
    ['redes', 7, 'Canais|Channels', 'Redes de farmácia|Pharmacy chains', 4000, 1, 'Compra direta, com acordo de nível de serviço.|Direct purchase with a service-level agreement.', ['t-cli', 't-ped', 'ns']],
    ['hosp', 7, 'Canais|Channels', 'Hospitais|Hospitals', 2100, 2, 'Pedido urgente e item de alto valor.|Urgent orders and high-value items.', ['t-cli', 't-ped']],
    ['gov', 7, 'Canais|Channels', 'Governo e licitações|Government tenders', 1600, 12, 'Volume grande, data fixa e multa por atraso.|Large volume, fixed date and late-delivery penalties.', ['t-cli', 't-ped']],
    ['ecom', 7, 'Canais|Channels', 'E-commerce|E-commerce', 900, 3, 'Pedido pequeno, entrega rápida.|Small orders, fast delivery.', ['t-cli', 't-ped']],
    // Fábrica e logística
    ['fab', 8, 'Produção|Production', 'Fábrica local|Local plant', 3000, 1, 'Sólidos e líquidos, três turnos.|Solids and liquids, three shifts.', ['linhas', 'sap-pp']],
    ['linhas', 8, 'Produção|Production', 'Linhas de embalagem|Packaging lines', 2600, 1, 'Seis linhas, o gargalo mais comum do plano.|Six lines, the most common bottleneck in the plan.', ['t-op']],
    ['ql', 8, 'Produção|Production', 'Liberação de lotes (CQ)|Batch release (QC)', 1500, 2, 'Análise e laudo antes de o lote poder sair.|Testing and certificate before a batch can ship.', ['lims', 't-op']],
    ['cd', 8, 'Logística|Logistics', 'Centro de distribuição|Distribution center', 4600, 0, 'Recebe da fábrica e da importação e separa os pedidos.|Receives from the plant and imports and picks orders.', ['wms', 't-est', 't-entregas']],
    ['imp', 8, 'Logística|Logistics', 'Importação de insumos|Raw material imports', 1300, 8, 'Princípio ativo vindo de fora, com 90 dias de trânsito.|Active ingredient from abroad, with 90 days in transit.', ['sap-mm', 'lt']],
    ['transp', 8, 'Logística|Logistics', 'Transportadoras|Carriers', 1800, 2, 'Levam do CD ao cliente; parte do OTIF depende delas.|Carry goods from the DC to the customer; part of OTIF depends on them.', ['t-entregas']],
  ];

  const en = document.documentElement.lang === 'en';
  const lado = (s) => { const [pt, e] = s.split('|'); return en ? (e || pt) : pt; };
  const HOJE = '2026-12-22';
  const dataDe = (d) => { const t = new Date(HOJE + 'T12:00:00'); t.setDate(t.getDate() - d); return t.toISOString().slice(0, 10); };
  const pastas = AREAS.map(lado);
  // Ordena por área e subárea, como o gerador do vault faz com pastas.
  const ordem = I.map((x, k) => k).sort((a, b) => I[a][1] - I[b][1] || 0);
  const idx = {}; ordem.forEach((k, n) => { idx[I[k][0]] = n; });
  const links = [], quebra = [];
  ordem.forEach((k) => I[k][7].forEach((alvo) => { if (alvo in idx) links.push([idx[I[k][0]], idx[alvo], 1]); else quebra.push(I[k][0] + '>' + alvo); }));
  if (quebra.length) console.warn('Atlas de BI: ligações sem item', quebra);
  const ent = new Array(I.length).fill(0), sai = new Array(I.length).fill(0);
  links.forEach(([a, b]) => { sai[a] += 1; ent[b] += 1; });
  const notas = ordem.map((k, n) => {
    const [, area, sub, nome, vol, dias] = I[k];
    return [lado(nome), pastas[area] + '/' + lado(sub) + '/' + lado(nome), area, lado(sub), vol, dataDe(dias), '', '', [], ent[n], sai[n]];
  });
  window.CEREBRO = {
    gerado: HOJE + ' 09:00', hoje: HOJE, vault: 'Meridara', pastas, notas, links, quebrados: 0,
    desc: ordem.map((k) => lado(I[k][6])),
  };
})();
