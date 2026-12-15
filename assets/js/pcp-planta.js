// Postos da fábrica local (nível Planta): o caminho do produto numa fábrica de sólidos orais, da matéria-prima ao
// palete. Cada posto tem a posição da etiqueta na maquete (mapa-pcp-cena.js usa as mesmas posições para as máquinas),
// o que acontece ali, os KPIs, as transações do SAP S/4HANA, o que o IBP usa dali e os links para o portfólio.
// Números fictícios, coerentes com o resto do mapa: o IFA do analgésico chegou 2 dias atrasado no navio e o blister
// (linha 2) é o gargalo do mês, a 96% de ocupação.
import { statusKpi, SKUS, LINHAS, LINKS_SITE as L } from './pcp-dados.js';

const s = (cod, pt, en) => ({ cod, pt, en });
const n = (produto, app, pt, en) => ({ produto, app, pt, en });
// k(rótulo pt, rótulo en, valor, unidade, sentido, meta ou [min, max])
const k = (pt, en, valor, un, sentido, alvo) => {
  const x = { pt, en, valor, un, sentido };
  if (sentido === 'faixa') { x.min = alvo[0]; x.max = alvo[1]; } else if (alvo != null) x.meta = alvo;
  x.status = sentido ? statusKpi({ valor, meta: x.meta, min: x.min, max: x.max, sentido, tol: sentido === 'faixa' ? (x.max - x.min) * 0.15 : Math.max(0.5, Math.abs(x.meta) * 0.04) }) : 'ok';
  return x;
};

export const AREAS = {
  mp: { cor: '#C98A2B', pt: 'Matéria-prima', en: 'Raw materials' },
  producao: { cor: '#3E8EF7', pt: 'Produção', en: 'Production' },
  embalagem: { cor: '#1FA971', pt: 'Embalagem', en: 'Packaging' }
};

const IBP_MRP = n('IBP', 'Supply planning', 'O plano de suprimentos aprovado vira necessidade no MRP do S/4HANA', 'The approved supply plan becomes a requirement in S/4HANA MRP');
const IBP_CAP = n('IBP', 'Supply planning', 'A linha é um recurso com capacidade em horas por semana; o otimizador não passa do teto', 'The line is a resource with weekly hour capacity; the optimizer stays under the ceiling');
const IBP_EST = n('IBP', 'Inventory optimization', 'Calcula o estoque de segurança de cada material pelo lead time e pela variação', 'Sets each material’s safety stock from lead time and variability');
const IBP_RESP = n('IBP', 'Response and Supply', 'Quando falta material, decide quais pedidos esperam e quais saem primeiro', 'When material is short, decides which orders wait and which go first');

export const POSTOS = [
  // ------------------------------------------------ matéria-prima
  { id: 'doca', area: 'mp', pos: [2.6, 4.6, -17.6],
    pt: { nome: 'Recebimento e doca', curto: 'Recebimento', oque: 'A carga chega com a nota e o certificado de análise do fornecedor. Confere quantidade, lote e validade, e tudo entra bloqueado: nada vai para a produção antes da qualidade liberar.' },
    en: { nome: 'Receiving dock', curto: 'Receiving', oque: 'The load arrives with the invoice and the supplier’s certificate of analysis. Quantity, batch and expiry are checked, and everything goes in blocked: nothing reaches production before quality releases it.' },
    kpis: [k('Doca até a quarentena', 'Dock to quarantine', 3.5, 'h', 'menor', 4), k('OTIF dos fornecedores', 'Supplier OTIF', 91, '%', 'maior', 95), k('Lotes recebidos no mês', 'Batches received this month', 46, 'lotes')],
    sap: [s('MIGO', 'Entrada da mercadoria direto em estoque em controle de qualidade (tipo 101)', 'Goods receipt straight into quality inspection stock (movement 101)'), s('QA32', 'A entrada cria o lote de inspeção da qualidade', 'The receipt creates the quality inspection lot'), s('ME2M', 'Pedidos em aberto por material', 'Open purchase orders by material')],
    ibp: [IBP_RESP], links: [L.importacao, L.incoterms, L.invoices] },
  { id: 'ifa', area: 'mp', pos: [-7.6, 4.5, -15.8],
    pt: { nome: 'IFA importado', curto: 'IFA importado', oque: 'O insumo farmacêutico ativo vem da fábrica do grupo na Ásia, de navio, em tambores. É o material mais caro e o de maior lead time: este mês o lote do analgésico chegou 2 dias atrasado e a cobertura caiu abaixo da faixa.' },
    en: { nome: 'Imported API', curto: 'Imported API', oque: 'The active pharmaceutical ingredient comes from the group plant in Asia, by sea, in drums. It is the most expensive material with the longest lead time: this month the painkiller batch arrived 2 days late and cover fell below range.' },
    kpis: [k('Cobertura do IFA do analgésico', 'Painkiller API cover', 9, 'dias', 'faixa', [15, 30]), k('Lead time do navio', 'Sea lead time', 32, 'dias', 'menor', 35), k('Atraso do último lote', 'Last batch delay', 2, 'dias', 'menor', 1)],
    sap: [s('MD04', 'Necessidade e estoque do IFA, dia a dia', 'API requirements and stock, day by day'), s('ME21N', 'Pedido de transferência para a fábrica do grupo', 'Stock transport order to the group plant'), s('MMBE', 'Estoque por situação: livre, em qualidade e bloqueado', 'Stock by status: unrestricted, in quality and blocked')],
    ibp: [IBP_EST, IBP_MRP], links: [L.importacao, L.pedido] },
  { id: 'excipientes', area: 'mp', pos: [-2.4, 4.5, -15.8],
    pt: { nome: 'Excipientes', curto: 'Excipientes', oque: 'Amido, celulose, lactose e estearato, em sacos e big bags, de fornecedores nacionais. Lead time curto, compra por ponto de pedido. O risco aqui é a validade, não a falta.' },
    en: { nome: 'Excipients', curto: 'Excipients', oque: 'Starch, cellulose, lactose and stearate, in bags and big bags from local suppliers. Short lead time, bought on a reorder point. The risk here is expiry, not shortage.' },
    kpis: [k('Cobertura média', 'Average cover', 34, 'dias', 'faixa', [20, 45]), k('Lotes a 90 dias do vencimento', 'Batches within 90 days of expiry', 2, '%', 'menor', 3)],
    sap: [s('MD04', 'Necessidade e estoque de cada excipiente', 'Requirements and stock of each excipient'), s('MB52', 'Estoque por depósito e lote', 'Stock by storage location and batch'), s('MSC3N', 'Validade e características do lote', 'Batch expiry and characteristics')],
    ibp: [IBP_MRP], links: [L.pedido, L.cobertura] },
  { id: 'quarentena', area: 'mp', pos: [2.6, 2.6, -15.2],
    pt: { nome: 'Quarentena', curto: 'Quarentena', oque: 'Área demarcada em amarelo. O lote fica aqui até o laboratório analisar e a qualidade decidir: libera, reprova ou pede nova amostra. Cada dia a mais aqui é um dia a menos de cobertura para o PCP.' },
    en: { nome: 'Quarantine', curto: 'Quarantine', oque: 'Area marked in yellow. The batch stays here until the lab tests it and quality decides: release, reject or resample. Every extra day here is one day less of cover for planning.' },
    kpis: [k('Tempo de liberação do lote', 'Batch release time', 6.5, 'dias', 'menor', 5), k('Lotes em quarentena', 'Batches in quarantine', 7, 'lotes'), k('Lotes reprovados no mês', 'Rejected batches this month', 0.9, '%', 'menor', 2)],
    sap: [s('QA32', 'Lotes de inspeção em aberto e há quanto tempo', 'Open inspection lots and how long they have been waiting'), s('QA11', 'Decisão de uso: o estoque passa para livre ou bloqueado', 'Usage decision: stock moves to unrestricted or blocked'), s('MSC2N', 'Situação e validade do lote', 'Batch status and expiry')],
    ibp: [n('IBP', 'Supply planning', 'O tempo de liberação entra no lead time do material; sem ele o plano conta com estoque que ainda não pode ser usado', 'Release time is part of the material’s lead time; without it the plan counts on stock that cannot be used yet')], links: [L.validador] },
  { id: 'liberado', area: 'mp', pos: [-5.0, 4.5, -11.6],
    pt: { nome: 'Liberado pela qualidade', curto: 'Liberado', oque: 'Faixa verde: só o que a qualidade aprovou. Sai daqui por FEFO, o que vence primeiro sai primeiro, para a pesagem de cada ordem.' },
    en: { nome: 'Released by quality', curto: 'Released', oque: 'Green zone: only what quality approved. It leaves by FEFO, first expired first out, to the weighing of each order.' },
    kpis: [k('Acuracidade do inventário', 'Inventory accuracy', 98.7, '%', 'maior', 99), k('Saídas por FEFO', 'FEFO picks', 100, '%', 'maior', 100)],
    sap: [s('MB1B', 'Transferência do almoxarifado para a área de produção (tipo 311)', 'Transfer from the warehouse to the production area (movement 311)'), s('MB52', 'Estoque livre por lote', 'Unrestricted stock by batch'), s('MI01', 'Inventário cíclico', 'Cycle count')],
    ibp: [IBP_EST], links: [L.cobertura, L.vencimentos] },
  { id: 'embPrimaria', area: 'mp', pos: [1.4, 2.3, -9.9],
    pt: { nome: 'Embalagem primária', curto: 'Filme e alumínio', oque: 'Bobinas de filme PVC/PVDC e de alumínio do blister: tocam o comprimido, então entram como matéria-prima, com lote e análise. O alumínio está curto porque o sábado extra no blister consome mais.' },
    en: { nome: 'Primary packaging', curto: 'Film and foil', oque: 'Reels of PVC/PVDC film and aluminium foil for the blister: they touch the tablet, so they come in like raw material, with batch and testing. Foil is short because the extra Saturday on the blister uses more.' },
    kpis: [k('Cobertura do filme', 'Film cover', 21, 'dias', 'faixa', [15, 40]), k('Cobertura do alumínio', 'Foil cover', 12, 'dias', 'faixa', [15, 40])],
    sap: [s('CS03', 'Lista de materiais: quanto filme e alumínio por caixa', 'Bill of materials: how much film and foil per case'), s('MD04', 'Necessidade das bobinas, semana a semana', 'Reel requirements, week by week')],
    ibp: [IBP_MRP, IBP_RESP], links: [L.pedido, L.mps] },
  { id: 'embSecundaria', area: 'mp', pos: [3.9, 2.3, -9.9],
    pt: { nome: 'Embalagem secundária', curto: 'Cartucho e bula', oque: 'Cartucho, bula e caixa de embarque. Não tocam o produto, mas têm texto regulado: cada mudança de arte cria uma versão nova e a antiga tem de acabar antes, ou vira perda.' },
    en: { nome: 'Secondary packaging', curto: 'Carton and leaflet', oque: 'Carton, leaflet and shipping case. They do not touch the product, but their text is regulated: each artwork change creates a new version and the old one must run out first, or it becomes waste.' },
    kpis: [k('Cobertura de cartucho', 'Carton cover', 26, 'dias', 'faixa', [15, 40]), k('Perda por troca de arte', 'Loss from artwork change', 1.8, '%', 'menor', 2)],
    sap: [s('CS03', 'Lista de materiais: cartucho, bula e caixa de cada item', 'Bill of materials: carton, leaflet and case for each item'), s('CC01', 'Mudança de engenharia para a arte nova, com data de validade', 'Engineering change for the new artwork, with an effective date'), s('MD04', 'Necessidade de cada versão', 'Requirements for each version')],
    ibp: [IBP_MRP], links: [L.pedido, L.mps] },
  { id: 'pesagem', area: 'mp', pos: [-11.4, 3.5, -2.4],
    pt: { nome: 'Pesagem e dispensação', curto: 'Pesagem', oque: 'Sala com fluxo de ar unidirecional. Cada componente da ordem é pesado, etiquetado e conferido por leitura do código, e o kit segue junto para a granulação. É o primeiro ponto em que o material passa a ser de uma ordem.' },
    en: { nome: 'Weighing and dispensing', curto: 'Weighing', oque: 'Room with unidirectional airflow. Each component of the order is weighed, labelled and checked by barcode scan, and the kit moves together to granulation. It is the first point where the material belongs to an order.' },
    kpis: [k('RFT da pesagem', 'Weighing RFT', 99.2, '%', 'maior', 99), k('Ordens pesadas no prazo', 'Orders weighed on time', 94, '%', 'maior', 98)],
    sap: [s('COR3', 'Ordem de processo com a lista de componentes', 'Process order with its component list'), s('MIGO', 'Baixa dos componentes pesados na ordem (tipo 261)', 'Issue of the weighed components to the order (movement 261)')],
    ibp: [IBP_MRP], links: [L.fabrica] },
  // ------------------------------------------------ produção (área limpa)
  { id: 'granulacao', area: 'producao', pos: [-11.5, 3.4, 3],
    pt: { nome: 'Granulação', curto: 'Granulação', oque: 'Mistura o IFA com os excipientes e um líquido aglutinante até formar grânulos. Os parâmetros (tempo, velocidade, quantidade de líquido) vêm da receita mestre.' },
    en: { nome: 'Granulation', curto: 'Granulation', oque: 'Mixes the API with excipients and a binder liquid until it forms granules. The parameters (time, speed, liquid amount) come from the master recipe.' },
    kpis: [k('RFT', 'RFT', 97, '%', 'maior', 98), k('Tempo de ciclo', 'Cycle time', 3.2, 'h', 'menor', 3.5)],
    sap: [s('C201', 'Receita mestre: fases, parâmetros e recursos', 'Master recipe: phases, parameters and resources'), s('CS01', 'Lista de materiais do granulado', 'Bill of materials of the granulate'), s('COR1', 'Cria a ordem de processo', 'Creates the process order')],
    ibp: [IBP_CAP], links: [L.fabrica, L.mps] },
  { id: 'secagem', area: 'producao', pos: [-9.2, 4.0, 3],
    pt: { nome: 'Secagem', curto: 'Secagem', oque: 'Secador de leito fluidizado: ar quente passa por baixo dos grânulos até a umidade ficar na faixa da receita. Fora da faixa, o comprimido quebra ou gruda.' },
    en: { nome: 'Drying', curto: 'Drying', oque: 'Fluid bed dryer: hot air flows up through the granules until moisture is within the recipe range. Out of range, the tablet breaks or sticks.' },
    kpis: [k('Umidade dentro da faixa', 'Moisture within range', 99, '%', 'maior', 98), k('Tempo de secagem', 'Drying time', 75, 'min', 'menor', 90)],
    sap: [s('COR6N', 'Confirmação da fase: tempo e quantidade', 'Phase confirmation: time and quantity'), s('QE51N', 'Resultado do controle em processo (umidade)', 'In-process control result (moisture)')],
    ibp: [IBP_CAP], links: [L.fabrica] },
  { id: 'mistura', area: 'producao', pos: [-6.9, 3.8, 3],
    pt: { nome: 'Mistura', curto: 'Mistura', oque: 'O granulado seco vai para o contentor (bin) com o lubrificante e gira até ficar uniforme. A uniformidade de conteúdo garante a mesma dose em todo comprimido.' },
    en: { nome: 'Blending', curto: 'Blending', oque: 'The dry granulate goes into the bin with the lubricant and tumbles until uniform. Content uniformity guarantees the same dose in every tablet.' },
    kpis: [k('Uniformidade aprovada', 'Uniformity passed', 100, '%', 'maior', 100), k('Limpeza entre produtos', 'Changeover cleaning', 1.5, 'h', 'menor', 2)],
    sap: [s('COR6N', 'Confirmação da fase de mistura', 'Blending phase confirmation'), s('QA32', 'Amostra de uniformidade', 'Uniformity sample')],
    ibp: [IBP_CAP], links: [L.fabrica] },
  { id: 'compressao', area: 'producao', pos: [-4.6, 3.2, 3],
    pt: { nome: 'Compressão', curto: 'Compressão', oque: 'A compressora rotativa prensa o pó em comprimidos. Peso, dureza e friabilidade são medidos a cada intervalo. Trocar de produto pede limpeza e troca de punções: é aqui que o sequenciamento economiza horas.' },
    en: { nome: 'Compression', curto: 'Compression', oque: 'The rotary press compresses powder into tablets. Weight, hardness and friability are measured at intervals. Switching products needs cleaning and a punch change: this is where sequencing saves hours.' },
    kpis: [k('OEE', 'OEE', 72, '%', 'maior', 75), k('Perdas', 'Losses', 1.9, '%', 'menor', 2), k('Setup e limpeza', 'Setup and cleaning', 2.5, 'h', 'menor', 3)],
    sap: [s('COR6N', 'Apontamento: quantidade boa, refugo e paradas', 'Confirmation: good quantity, scrap and downtime'), s('CM01', 'Carga do recurso por semana', 'Resource load by week')],
    ibp: [IBP_CAP], links: [L.fabrica, L.mps] },
  { id: 'revestimento', area: 'producao', pos: [-2.4, 3.1, 3],
    pt: { nome: 'Revestimento', curto: 'Revestimento', oque: 'O comprimido gira num tambor perfurado enquanto recebe o filme de cobertura: protege da umidade, mascara o gosto e dá a cor do produto.' },
    en: { nome: 'Coating', curto: 'Coating', oque: 'Tablets tumble in a perforated drum while the film coat is sprayed on: it protects from moisture, masks taste and gives the product its colour.' },
    kpis: [k('RFT', 'RFT', 96, '%', 'maior', 98), k('Ganho de peso do filme', 'Coating weight gain', 3, '%', 'faixa', [2.5, 3.5])],
    sap: [s('COR6N', 'Confirmação e entrada do granel na ordem', 'Confirmation and bulk receipt from the order'), s('QE51N', 'Resultado do controle em processo', 'In-process control result')],
    ibp: [IBP_CAP], links: [L.fabrica] },
  // ------------------------------------------------ embalagem
  { id: 'blister', area: 'embalagem', pos: [1.4, 2.9, 3.2],
    pt: { nome: 'Blisteradeira (embalagem primária)', curto: 'Blister', oque: 'Forma as cavidades no filme, coloca os comprimidos, sela com o alumínio e corta as cartelas. É o gargalo do mês: a linha 2 está a 96%, acima do teto de 85%, e o sábado extra aprovado no S&OP sai daqui.' },
    en: { nome: 'Blister machine (primary packaging)', curto: 'Blister', oque: 'Forms cavities in the film, places the tablets, seals with foil and cuts the cards. It is the month’s bottleneck: line 2 runs at 96%, above the 85% ceiling, and the extra Saturday approved in S&OP comes from here.' },
    kpis: [k('OEE', 'OEE', 61, '%', 'maior', 70), k('Ocupação da linha 2', 'Line 2 load', 96, '%', 'menor', 85), k('Troca de formato', 'Format changeover', 3.5, 'h', 'menor', 3)],
    sap: [s('COR1', 'Ordem de embalagem, que consome o granel e o material de embalagem', 'Packaging order, consuming bulk and packaging material'), s('COR6N', 'Apontamento por turno', 'Shift confirmation'), s('CM01', 'Carga da blisteradeira, semana a semana', 'Blister machine load, week by week')],
    ibp: [IBP_CAP, IBP_RESP], links: [L.mps, L.fabrica] },
  { id: 'encartuchamento', area: 'embalagem', pos: [4.0, 2.7, 3.2],
    pt: { nome: 'Encartuchadeira (secundária)', curto: 'Encartuchadeira', oque: 'Dobra o cartucho, coloca as cartelas e a bula e fecha. Um sensor confere se a bula está lá e se o código do cartucho é o da ordem.' },
    en: { nome: 'Cartoner (secondary)', curto: 'Cartoner', oque: 'Folds the carton, inserts the cards and the leaflet and closes it. A sensor checks the leaflet is there and the carton code matches the order.' },
    kpis: [k('OEE', 'OEE', 70, '%', 'maior', 70), k('Rejeição', 'Rejects', 0.8, '%', 'menor', 1)],
    sap: [s('COR6N', 'Apontamento da ordem de embalagem', 'Packaging order confirmation'), s('CS03', 'Confere cartucho e bula da lista de materiais', 'Checks carton and leaflet against the bill of materials')],
    ibp: [IBP_CAP], links: [L.fabrica] },
  { id: 'checkweigher', area: 'embalagem', pos: [6.3, 2.3, 3.2],
    pt: { nome: 'Balança de checagem', curto: 'Checkweigher', oque: 'Pesa cada cartucho em movimento. Peso fora da faixa quer dizer cartela ou bula faltando: o cartucho é desviado na hora.' },
    en: { nome: 'Checkweigher', curto: 'Checkweigher', oque: 'Weighs every carton on the move. Weight out of range means a missing card or leaflet: the carton is diverted at once.' },
    kpis: [k('Rejeição', 'Rejects', 0.4, '%', 'menor', 0.5), k('Falso rejeito', 'False rejects', 0.1, '%', 'menor', 0.2)],
    sap: [s('QE51N', 'Resultado da inspeção em processo', 'In-process inspection result')],
    ibp: [], links: [L.automacoes] },
  { id: 'serializacao', area: 'embalagem', pos: [8.1, 3.0, 3.2],
    pt: { nome: 'Serialização e rastreabilidade', curto: 'Serialização', oque: 'Imprime em cada cartucho o código 2D com número de série, lote e validade, e uma câmera confere a leitura. Depois agrega: quais cartuchos foram para qual caixa e qual caixa para qual palete.' },
    en: { nome: 'Serialization and traceability', curto: 'Serialization', oque: 'Prints a 2D code with serial number, batch and expiry on each carton, and a camera verifies it. Then it aggregates: which cartons went into which case and which case onto which pallet.' },
    kpis: [k('Códigos lidos', 'Codes verified', 99.8, '%', 'maior', 99.5), k('Agregação completa', 'Complete aggregation', 100, '%', 'maior', 100)],
    sap: [s('ATTP', 'SAP Advanced Track and Trace: números de série e agregação', 'SAP Advanced Track and Trace: serial numbers and aggregation'), s('MSC3N', 'Lote e validade impressos', 'Printed batch and expiry')],
    ibp: [], links: [L.validador, L.automacoes] },
  { id: 'paletizacao', area: 'embalagem', pos: [10.1, 2.7, 3.2],
    pt: { nome: 'Caixa de embarque e palete', curto: 'Paletização', oque: 'Embalagem terciária: os cartuchos vão para a caixa de embarque, as caixas para o palete, que é filmado e etiquetado. O palete entra no estoque em qualidade e vai para o armazém de produto acabado, onde espera a liberação do lote.' },
    en: { nome: 'Shipping case and pallet', curto: 'Palletizing', oque: 'Tertiary packaging: cartons go into the shipping case, cases onto the pallet, which is wrapped and labelled. The pallet goes into quality stock and moves to the finished goods warehouse, where it waits for batch release.' },
    kpis: [k('Da linha ao armazém', 'Line to warehouse', 2, 'h', 'menor', 4), k('Paletes no padrão', 'Pallets to standard', 99, '%', 'maior', 98)],
    sap: [s('COR6N', 'Entrada do produto acabado da ordem (tipo 101)', 'Finished goods receipt from the order (movement 101)'), s('MB1B', 'Transferência para o armazém de produto acabado', 'Transfer to the finished goods warehouse'), s('QA11', 'Liberação do lote final pela qualidade', 'Final batch release by quality')],
    ibp: [n('IBP', 'Supply planning', 'O que entra liberado vira estoque disponível para o deployment entre os CDs', 'What is released becomes available stock for deployment across DCs')], links: [L.cobertura, L.ruptura] }
];
export const POSTO = Object.fromEntries(POSTOS.map(p => [p.id, p]));

// status do posto: o pior KPI com meta
const PESO = { ok: 0, atencao: 1, critico: 2 };
export const statusPosto = p => p.kpis.filter(x => x.sentido).reduce((a, x) => (PESO[x.status] > PESO[a] ? x.status : a), 'ok');

// as linhas de embalagem: produtos, OEE, capacidade e o que a linha tem de diferente
export const LINHAS_INFO = {
  L1: { produtos: ['CON-01', 'CON-03', 'CON-04'], oee: 71, capacidade: 2100, setup: 2.0,
    pt: 'Efervescentes e mastigáveis: tubo para a vitamina C, blister para o antiácido e o cálcio.', en: 'Effervescent and chewable: tube for vitamin C, blister for the antacid and calcium.' },
  L2: { produtos: ['FAR-01', 'FAR-02', 'FAR-03'], oee: 61, capacidade: 2400, setup: 3.5,
    pt: 'Comprimidos de Farma em blister. É o gargalo: 96% de ocupação, e o analgésico está abaixo da faixa de cobertura.', en: 'Farma tablets in blister. It is the bottleneck: 96% load, and the painkiller is below its cover range.' },
  L3: { produtos: ['CON-02'], oee: 69, capacidade: 1500, setup: 2.5,
    pt: 'Pastilhas em blister e cartucho. Roda 2 turnos; a pastilha de cereja sai do portfólio em março.', en: 'Lozenges in blister and carton. Runs 2 shifts; the cherry lozenge leaves the portfolio in March.' }
};
export const kpisDaLinha = id => {
  const l = LINHAS[id], i = LINHAS_INFO[id];
  return [k('OEE', 'OEE', i.oee, '%', 'maior', 70), k('Ocupação', 'Load', l.ocupacao, '%', 'menor', 85), k('Capacidade', 'Capacity', i.capacidade, 'cx/h'), k('Setup médio', 'Average setup', i.setup, 'h', 'menor', 3)];
};
export const skusDaLinha = id => LINHAS_INFO[id].produtos.map(x => SKUS.find(sk => sk.id === x)).filter(Boolean);
export const SAP_LINHA = [s('COR1', 'Ordem de embalagem por item e lote', 'Packaging order by item and batch'), s('COR6N', 'Apontamento por turno: boas, refugo e paradas', 'Shift confirmation: good, scrap and downtime'), s('CM01', 'Carga da linha, semana a semana', 'Line load, week by week')];
export const IBP_LINHA = [IBP_CAP, IBP_MRP];
export const LINKS_LINHA = [L.mps, L.fabrica];

export const UI_PLANTA = {
  pt: { modo: 'Processo', todas: 'Tudo', kicker: 'Fábrica local', linhaKicker: 'Linha de embalagem', produtos: 'Produtos da linha', turnos: 'turnos',
    caminho: 'Caminho do produto', area: 'Área', cobertura: 'cobertura', faixa: 'faixa', dias: 'dias', ver: 'Ver na maquete' },
  en: { modo: 'Process', todas: 'All', kicker: 'Local plant', linhaKicker: 'Packaging line', produtos: 'Products on the line', turnos: 'shifts',
    caminho: 'Product path', area: 'Area', cobertura: 'cover', faixa: 'range', dias: 'days', ver: 'Show on the model' }
};
// ordem do caminho do produto, para o "anterior" e "próximo" do cartão
export const CAMINHO = POSTOS.map(p => p.id);
