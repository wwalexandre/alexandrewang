// O IBP por trás do mapa: o processo (o ciclo mensal), a ferramenta (SAP IBP: dados mestres, key figures,
// módulos e algoritmos) e quem faz o quê (RACI). Cada local, rota e painel do mapa aponta para cá.
// Dados fictícios da Meridara. Sem DOM: roda no navegador e no teste.
import { LOCAIS, ROTAS } from './pcp-rede.js';

const t = (pt, en) => ({ pt, en });
const LOC = Object.fromEntries(LOCAIS.map(l => [l.id, l]));
const ROTA = Object.fromEntries(ROTAS.map(r => [r.id, r]));

// ---------- o que é IBP ----------
export const O_QUE_E = t(
  'IBP (Integrated Business Planning) é o S&OP que fecha com a estratégia e com o financeiro: um único plano por mês, em volume e em reais, decidido pela diretoria. O SAP IBP é a ferramenta que roda esse processo. Este mapa é a visão de rede do IBP: cada local é um dado mestre, cada número é um key figure e cada decisão tem um dono.',
  'IBP (Integrated Business Planning) is S&OP tied to strategy and finance: one plan per month, in volume and in money, decided by leadership. SAP IBP is the tool that runs this process. This map is the network view of IBP: every site is master data, every number is a key figure and every decision has an owner.'
);

// ---------- os times da Meridara (colunas da RACI) ----------
const time = (id, curto, pt, en) => ({ id, curto, nome: t(pt, en) });
export const TIMES = [
  time('dem', t('Demanda', 'Demand'), 'Planejamento de demanda', 'Demand planning'),
  time('sup', t('Supply', 'Supply'), 'Supply e PCP', 'Supply and production planning'),
  time('com', t('Comex', 'Trade'), 'Compras e comércio exterior', 'Procurement and foreign trade'),
  time('log', t('Logística', 'Logistics'), 'Logística e distribuição', 'Logistics and distribution'),
  time('cml', t('Comercial', 'Sales'), 'Comercial e marketing', 'Sales and marketing'),
  time('fin', t('Finanças', 'Finance'), 'Finanças e controladoria', 'Finance and controlling'),
  time('qua', t('Qualidade', 'Quality'), 'Qualidade e regulatório', 'Quality and regulatory'),
  time('dir', t('Diretoria', 'Leadership'), 'Diretoria (reunião executiva)', 'Leadership (executive review)')
];
export const PAPEIS = {
  R: t('Responsável: faz o trabalho', 'Responsible: does the work'),
  A: t('Aprovador: responde pelo resultado e decide (só um por linha)', 'Accountable: owns the outcome and decides (only one per row)'),
  C: t('Consultado: dá informação antes da decisão', 'Consulted: gives input before the decision'),
  I: t('Informado: fica sabendo depois', 'Informed: is told afterwards')
};

// ---------- módulos do SAP IBP e onde cada um aparece no mapa ----------
const mod = (id, nome, pt, en, onde) => ({ id, nome, oque: t(pt, en), onde });
export const MODULOS = [
  mod('demand', 'SAP IBP for Demand', 'Previsão estatística por item e região, consenso com o comercial e demand sensing para as próximas semanas.', 'Statistical forecast by item and region, consensus with sales and demand sensing for the coming weeks.', { nivel: 'brasil', modo: 'estados' }),
  mod('inventory', 'SAP IBP for Inventory', 'Estoque de segurança recomendado em cada CD e em cada hospital, pelo nível de serviço e pela variação da demanda e do lead time.', 'Recommended safety stock at every DC and hospital, from the service level and the variation in demand and lead time.', { nivel: 'brasil', modo: 'cobertura' }),
  mod('supply', 'SAP IBP for Response and Supply', 'Plano de suprimentos da rede inteira (fábricas do grupo, portos, Anápolis e CDs), deployment e, por pedido, a alocação quando falta.', 'Supply plan for the whole network (group plants, ports, Anápolis and DCs), deployment and, order by order, allocation when supply is short.', { nivel: 'mundo' }),
  mod('sop', 'SAP IBP for Sales and Operations', 'As 5 reuniões do mês, as versões e os cenários do plano, em volume e em reais.', 'The 5 monthly meetings, plan versions and scenarios, in volume and in money.', { nivel: 'planta' }),
  mod('tower', 'SAP Supply Chain Control Tower', 'Os KPIs do topo do mapa e os alertas: cobertura abaixo do mínimo, rota atrasada, lote perto de vencer.', 'The KPIs at the top of the map and the alerts: cover below minimum, late route, batch close to expiry.', { acao: 'alertas' })
];

// ---------- dados mestres: o que cada coisa do mapa é dentro do SAP IBP ----------
const dm = (id, pt, en, exemplo) => ({ id, oque: t(pt, en), exemplo });
export const DADOS_MESTRES = [
  dm('Location', 'Os locais com estoque: as 3 fábricas do grupo, a fábrica de Anápolis, os 5 CDs e, na Meridara, cada hospital consignado (o estoque lá ainda é nosso).', 'Sites that hold stock: the 3 group plants, the Anápolis plant, the 5 DCs and, at Meridara, each consignment hospital (the stock there is still ours).', 'cd-nacional'),
  dm('Product', 'Os 15 itens, com BU, família, validade e estratégia (MTS, MTO, campanha, consignação) como atributos.', 'The 15 items, with BU, family, shelf life and strategy (MTS, MTO, campaign, consignment) as attributes.', null),
  dm('Customer', 'Quem compra: redes, franquia, distribuidores, hospitais, governo e a loja online. A região do cliente vira atributo para planejar por estado.', 'Who buys: chains, franchise, wholesalers, hospitals, government and the online store. The customer region becomes an attribute to plan by state.', 'rede-rio'),
  dm('Location Product', 'O item em cada local: estoque, estoque de segurança, lote mínimo e se é comprado ou produzido.', 'The item at each site: stock, safety stock, minimum lot and whether it is bought or made.', 'cd-sul'),
  dm('Location Source', 'Cada rota entre dois locais: de onde vem, por qual modal e com que lead time. É a linha do mapa.', 'Each route between two sites: where it comes from, by which mode and with what lead time. It is the line on the map.', 'r-eu-ar'),
  dm('Customer Source', 'Qual CD atende cada cliente e cada região: o Norte sai de Manaus, o Sul de Curitiba.', 'Which DC serves each customer and region: the North ships from Manaus, the South from Curitiba.', 'cd-norte'),
  dm('Production Source', 'A receita da fábrica local: IFA e embalagem entram, o analgésico sai.', 'The local plant recipe: API and packaging go in, the painkiller comes out.', 'fabrica-anapolis'),
  dm('Resource', 'A capacidade das linhas de Anápolis em horas por semana. O blister é o gargalo.', 'The capacity of the Anápolis lines in hours per week. Blistering is the bottleneck.', 'fabrica-anapolis')
];

// ---------- algoritmos (operadores de planejamento) ----------
export const ALGORITMOS = {
  estatistica: t({ nome: 'Previsão estatística', oque: 'Suavização exponencial para item estável e Croston para item de demanda intermitente. O erro vira WMAPE e viés na revisão de demanda.' },
    { nome: 'Statistical forecast', oque: 'Exponential smoothing for stable items and Croston for intermittent ones. The error becomes WMAPE and bias in the demand review.' }),
  sensing: t({ nome: 'Demand sensing', oque: 'Corrige as próximas semanas com pedidos em carteira e sell-out. Serve para a dengue, que muda de uma semana para outra.' },
    { nome: 'Demand sensing', oque: 'Corrects the coming weeks with open orders and sell-out. Useful for dengue, which changes week to week.' }),
  segmentacao: t({ nome: 'Segmentação ABC/XYZ', oque: 'Classifica os itens por receita (ABC) e pela variação mês a mês (XYZ). Cada grupo ganha uma política: AZ pede mais estoque e revisão semanal.' },
    { nome: 'ABC/XYZ segmentation', oque: 'Ranks items by revenue (ABC) and by month-to-month variation (XYZ). Each group gets a policy: AZ needs more stock and a weekly review.' }),
  meio: t({ nome: 'Otimização de estoque multinível', oque: 'Calcula o estoque de segurança de cada local olhando a rede toda: estoque no CD nacional protege os regionais.' },
    { nome: 'Multi-stage inventory optimization', oque: 'Calculates safety stock at each site looking at the whole network: stock at the national DC protects the regional ones.' }),
  heuristica: t({ nome: 'Heurística de supply', oque: 'Leva a demanda dos CDs para trás, rota por rota, até a fábrica do grupo, sem restrição: mostra a necessidade bruta.' },
    { nome: 'Supply heuristic', oque: 'Pushes DC demand backwards, route by route, to the group plant, unconstrained: shows the gross requirement.' }),
  otimizador: t({ nome: 'Otimizador de supply', oque: 'Escolhe fonte, modal e quantidade pelo menor custo, respeitando a capacidade das linhas e o lead time das rotas.' },
    { nome: 'Supply optimizer', oque: 'Chooses source, mode and quantity at the lowest cost, within line capacity and route lead times.' }),
  deployment: t({ nome: 'Deployment com fair share', oque: 'Divide o que chegou entre os CDs. Na falta, a regra pode ser proporcional à demanda ou igualar a cobertura: é o simulador de falta do mapa.' },
    { nome: 'Deployment with fair share', oque: 'Splits what arrived between the DCs. When short, the rule can be proportional to demand or equal cover: it is the map’s shortage simulator.' }),
  response: t({ nome: 'Planejamento por pedido (Response)', oque: 'Confirma pedido a pedido e realoca pela prioridade do cliente: hospital e campanha pública antes do varejo.' },
    { nome: 'Order-based planning (Response)', oque: 'Confirms order by order and reallocates by customer priority: hospitals and public campaigns before retail.' }),
  alertas: t({ nome: 'Alertas do Control Tower', oque: 'Regras que avisam sozinhas: cobertura abaixo do mínimo, rota com atraso, consignado vencendo em 90 dias.' },
    { nome: 'Control Tower alerts', oque: 'Rules that warn on their own: cover below minimum, late route, consignment expiring in 90 days.' })
};

// ---------- RACI: o ciclo do mês e as decisões que aparecem no mapa ----------
// papeis: R, A, RA (faz e responde), C, I. Cada linha tem um A só e pelo menos um R.
const linha = (id, grupo, pt, en, modulo, onde, papeis) => ({ id, grupo, atividade: t(pt, en), modulo, onde, papeis });
export const RACI = [
  linha('portfolio', 'ciclo', 'Revisão de portfólio: lançar, descontinuar, mudar embalagem', 'Portfolio review: launch, discontinue, repack', 'sop', { nivel: 'planta', etapa: 'portfolio' },
    { dem: 'C', sup: 'C', com: 'I', log: 'I', cml: 'R', fin: 'C', qua: 'C', dir: 'A' }),
  linha('demanda', 'ciclo', 'Revisão de demanda: número de consenso por item e região', 'Demand review: consensus number by item and region', 'demand', { nivel: 'brasil', modo: 'estados' },
    { dem: 'R', sup: 'I', com: 'I', log: 'I', cml: 'A', fin: 'C', qua: 'I', dir: 'I' }),
  linha('suprimentos', 'ciclo', 'Revisão de supply: plano com restrição de capacidade, rota e fornecedor', 'Supply review: plan constrained by capacity, route and supplier', 'supply', { nivel: 'mundo' },
    { dem: 'C', sup: 'RA', com: 'C', log: 'C', cml: 'I', fin: 'I', qua: 'C', dir: 'I' }),
  linha('reconciliacao', 'ciclo', 'Reconciliação: o plano em reais contra o orçamento', 'Reconciliation: the plan in money against the budget', 'sop', { nivel: 'planta', etapa: 'reconciliacao' },
    { dem: 'C', sup: 'C', com: 'I', log: 'I', cml: 'C', fin: 'R', qua: 'I', dir: 'A' }),
  linha('executiva', 'ciclo', 'Reunião executiva: decidir os gaps e aprovar o plano', 'Executive review: decide the gaps and approve the plan', 'sop', { nivel: 'planta', etapa: 'executiva' },
    { dem: 'C', sup: 'R', com: 'I', log: 'I', cml: 'C', fin: 'C', qua: 'I', dir: 'A' }),
  linha('segmentacao', 'decisao', 'Segmentar ABC/XYZ e definir o estoque de segurança', 'Segment ABC/XYZ and set safety stock', 'inventory', { nivel: 'brasil', modo: 'estados' },
    { dem: 'R', sup: 'A', com: 'I', log: 'I', cml: 'I', fin: 'C', qua: 'I', dir: 'I' }),
  linha('campanha', 'decisao', 'Montar o estoque da campanha da vacina (validade e cadeia fria)', 'Build the vaccine campaign stock (shelf life and cold chain)', 'supply', { nivel: 'brasil', modo: 'estados', sku: 'FAR-05' },
    { dem: 'R', sup: 'R', com: 'C', log: 'C', cml: 'C', fin: 'C', qua: 'C', dir: 'A' }),
  linha('modal', 'decisao', 'Escolher avião ou navio em cada rota', 'Choose air or sea on each route', 'supply', { nivel: 'mundo', modoMundo: 'modal' },
    { dem: 'I', sup: 'RA', com: 'R', log: 'I', cml: 'I', fin: 'C', qua: 'C', dir: 'I' }),
  linha('importacao', 'decisao', 'Liberar a importação: Incoterm, documentos, LPCO e DUIMP', 'Clear the import: Incoterm, documents, LPCO and DUIMP', 'supply', { nivel: 'mundo', modoMundo: 'incoterm' },
    { dem: '', sup: 'I', com: 'RA', log: 'I', cml: '', fin: 'C', qua: 'R', dir: '' }),
  linha('alocacao', 'decisao', 'Dividir o produto entre as regiões quando falta', 'Split product between regions when short', 'supply', { nivel: 'brasil', modo: 'estados', leitura: 'alocacao' },
    { dem: 'C', sup: 'R', com: 'I', log: 'I', cml: 'C', fin: 'C', qua: '', dir: 'A' }),
  linha('consignado', 'decisao', 'Repor o consignado e conferir o inventário no hospital', 'Replenish consignment and count the stock at the hospital', 'inventory', { nivel: 'brasil', local: 'hosp-recife' },
    { dem: 'I', sup: 'C', com: '', log: 'R', cml: 'A', fin: 'C', qua: 'C', dir: '' }),
  linha('licitacao', 'decisao', 'Responder a licitação e cumprir o cronograma', 'Bid on the tender and meet the schedule', 'sop', { nivel: 'brasil', local: 'cd-centrooeste' },
    { dem: 'I', sup: 'C', com: '', log: 'C', cml: 'RA', fin: 'C', qua: 'C', dir: 'I' })
];
// nome curto de cada linha, para a tabela e para os cartões
const CURTO = {
  portfolio: t('Portfólio', 'Portfolio'), demanda: t('Demanda', 'Demand'), suprimentos: t('Supply', 'Supply'), reconciliacao: t('Reconciliação', 'Reconciliation'),
  executiva: t('Reunião executiva', 'Executive review'), segmentacao: t('ABC/XYZ e estoque de segurança', 'ABC/XYZ and safety stock'), campanha: t('Campanha da vacina', 'Vaccine campaign'),
  modal: t('Avião ou navio', 'Air or sea'), importacao: t('Liberar a importação', 'Clear the import'), alocacao: t('Divisão na falta', 'Split when short'),
  consignado: t('Consignado', 'Consignment'), licitacao: t('Licitação', 'Public tender')
};
RACI.forEach(l => { l.curto = CURTO[l.id]; });
export const RACI_ID = Object.fromEntries(RACI.map(l => [l.id, l]));
export const quem = (id, papel) => TIMES.filter(x => (RACI_ID[id].papeis[x.id] || '').includes(papel)).map(x => x.id);

// ---------- o que cada local e cada rota é no SAP IBP ----------
const ibp = (dm, kf, alg, raci) => ({ dm, kf, alg, raci });
const POR_TIPO = {
  'fabrica-exterior': ibp(['Location', 'Location Source'], ['Dependent Location Demand', 'Transport Receipt', 'Projected Inventory'], ['heuristica', 'otimizador'], ['suprimentos', 'modal']),
  porto: ibp(['Location', 'Location Source'], ['Transport Receipt', 'Projected Inventory'], ['otimizador'], ['importacao']),
  aeroporto: ibp(['Location', 'Location Source'], ['Transport Receipt', 'Projected Inventory'], ['otimizador'], ['importacao', 'modal']),
  fabrica: ibp(['Location', 'Production Source', 'Resource'], ['Production Receipt', 'Capacity Usage', 'Capacity Supply'], ['otimizador'], ['suprimentos']),
  'cd-nacional': ibp(['Location', 'Location Product', 'Customer Source'], ['Projected Inventory', 'Safety Stock', 'Recommended Safety Stock', 'Dependent Location Demand'], ['meio', 'deployment'], ['alocacao', 'segmentacao']),
  'cd-regional': ibp(['Location', 'Location Product', 'Customer Source'], ['Projected Inventory', 'Safety Stock', 'Recommended Safety Stock', 'Transport Receipt'], ['meio', 'deployment'], ['alocacao', 'segmentacao']),
  distribuidor: ibp(['Customer', 'Customer Source'], ['Consensus Demand', 'Sales Forecast', 'Sell-out'], ['estatistica', 'sensing'], ['demanda']),
  rede: ibp(['Customer', 'Customer Source'], ['Consensus Demand', 'Sales Forecast', 'Sell-out'], ['estatistica', 'sensing'], ['demanda']),
  hospital: ibp(['Customer', 'Location', 'Location Product'], ['Consensus Demand', 'Projected Inventory', 'Recommended Safety Stock'], ['meio', 'response'], ['consignado', 'alocacao'])
};
export function ibpDoLocal(id) {
  const l = LOC[id]; if (!l) return null;
  const base = POR_TIPO[l.tipo]; if (!base) return null;
  return id === 'cd-centrooeste' ? { ...base, raci: [...base.raci, 'licitacao'] } : base;
}
export function ibpDaRota(id) {
  const r = ROTA[id]; if (!r) return null;
  if (LOCAIS.find(l => l.id === r.de).tipo === 'fabrica-exterior') return ibp(['Location Source'], ['Transport Receipt', 'Transport Lead Time', 'In-Transit Inventory'], ['heuristica', 'otimizador'], ['modal', 'importacao']);
  if (r.para === 'fabrica-anapolis') return ibp(['Location Source', 'Production Source'], ['Transport Receipt', 'Dependent Location Demand'], ['heuristica'], ['suprimentos']);
  return ibp(['Location Source'], ['Transport Receipt', 'Dependent Location Demand', 'Projected Inventory'], ['deployment'], ['alocacao']);
}

// ---------- integração com o ERP ----------
export const INTEGRACAO = t(
  'O S/4HANA manda para o IBP os dados mestres e o histórico (CPI-DS, em lote, todo dia). No Response, pedidos e estoques chegam em tempo real (RTI). O plano aprovado volta para o ERP como requisição de compra, ordem planejada e pedido de transferência entre centros (STO).',
  'S/4HANA sends master data and history to IBP (CPI-DS, in daily batches). In Response, orders and stock arrive in real time (RTI). The approved plan goes back to the ERP as purchase requisitions, planned orders and stock transport orders (STO).'
);

export const UI_IBP = {
  pt: { botao: 'IBP', titulo: 'O IBP por trás do mapa', ciclo: 'O ciclo do mês', decisoes: 'Decisões que aparecem no mapa', modulos: 'Os módulos do SAP IBP',
    dadosMestres: 'Dados mestres: o que cada coisa do mapa é no IBP', algoritmos: 'Algoritmos', raci: 'Quem faz o quê (RACI)', integracao: 'Integração com o ERP',
    raciIntro: 'Uma linha por atividade e uma coluna por time. Cada linha tem um único A: quem responde pelo resultado.', verNoMapa: 'Ver no mapa', atividade: 'Atividade',
    noIbp: 'No SAP IBP', dm: 'Dado mestre', kf: 'Key figures', alg: 'Algoritmo', quemDecide: 'Quem decide', responsavel: 'R', aprovador: 'A', consultado: 'C', modulo: 'Módulo' },
  en: { botao: 'IBP', titulo: 'The IBP behind the map', ciclo: 'The monthly cycle', decisoes: 'Decisions you see on the map', modulos: 'SAP IBP modules',
    dadosMestres: 'Master data: what each thing on the map is in IBP', algoritmos: 'Algorithms', raci: 'Who does what (RACI)', integracao: 'ERP integration',
    raciIntro: 'One row per activity and one column per team. Each row has a single A: who owns the outcome.', verNoMapa: 'See on the map', atividade: 'Activity',
    noIbp: 'In SAP IBP', dm: 'Master data', kf: 'Key figures', alg: 'Algorithm', quemDecide: 'Who decides', responsavel: 'R', aprovador: 'A', consultado: 'C', modulo: 'Module' }
};
