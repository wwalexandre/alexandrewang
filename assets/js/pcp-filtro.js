// O filtro do mapa: BU, produto, estratégia (MTS, MTO, campanha, consignação) e canal de venda.
// Cada filtro vira uma lista de itens; o mapa mostra só os locais e as rotas por onde esses itens passam.
// Sem DOM: roda no navegador e no teste.
import { SKUS_REDE, ROTAS, LOCAIS } from './pcp-rede.js';
import { CANAIS_VENDA, ESTRATEGIA_SKU } from './pcp-canais.js';

const unicos = l => [...new Set(l)];
export const FILTRO_INICIAL = Object.freeze({ bu: 'todas', sku: 'todos', estrategia: 'todas', canal: 'todos' });
const SKU = Object.fromEntries(SKUS_REDE.map(s => [s.id, s]));
const LOC = Object.fromEntries(LOCAIS.map(l => [l.id, l]));
const ROTA = Object.fromEntries(ROTAS.map(r => [r.id, r]));
const TIPOS = Object.fromEntries(ESTRATEGIA_SKU.map(e => [e.sku, e.tipos]));
const CD_DA_REGIAO = { SE: 'cd-nacional', S: 'cd-sul', NE: 'cd-nordeste', CO: 'cd-centrooeste', N: 'cd-norte' };

// o que cada canal vende (as BUs batem com as do canal)
export const SKUS_DO_CANAL = {
  rede: ['FAR-01', 'FAR-02', 'FAR-03', 'CON-01', 'CON-02', 'CON-03', 'CON-04'],
  distribuidor: ['FAR-01', 'FAR-02', 'FAR-03', 'FAR-06', 'MED-05', 'CON-01', 'CON-02', 'CON-03', 'CON-04'],
  franquia: ['FAR-01', 'FAR-02', 'FAR-03', 'CON-01', 'CON-02', 'CON-03', 'CON-04'],
  consignacao: ['MED-01', 'MED-02', 'MED-03'],
  hospital: ['FAR-04', 'FAR-05', 'FAR-06', 'MED-04', 'MED-05'],
  governo: ['FAR-02', 'FAR-03', 'FAR-05'],
  consumidor: ['CON-01', 'CON-02', 'CON-03', 'CON-04']
};
// a estratégia de um item depende do canal: o anti-hipertensivo é MTS na farmácia e MTO na licitação
export function estrategiasNoCanal(sku, canal) {
  const tipos = TIPOS[sku];
  if (canal === 'consignacao') return ['consignacao'];
  if (canal === 'governo') return tipos.includes('MTO') ? ['MTO'] : tipos;
  const fora = tipos.filter(x => x !== 'consignacao' && !(x === 'MTO' && tipos.includes('MTS')));
  return fora.length ? fora : tipos;
}
// os clientes do mapa e o canal de cada um; a licitação sai dos CDs regionais e a loja online, do CD nacional
export function canaisDoLocal(id) {
  const l = LOC[id];
  if (l.tipo === 'hospital') return ['hospital', 'consignacao'];
  if (l.tipo === 'distribuidor') return ['distribuidor'];
  if (l.tipo === 'rede') return id === 'rede-curitiba' ? ['franquia'] : ['rede'];
  return [];
}

export function itensDoFiltro(f = FILTRO_INICIAL) {
  return SKUS_REDE.map(s => s.id).filter(s => {
    if (f.bu !== 'todas' && SKU[s].bu !== f.bu) return false;
    if (f.sku !== 'todos' && s !== f.sku) return false;
    const canais = f.canal === 'todos' ? Object.keys(SKUS_DO_CANAL) : [f.canal];
    return canais.some(c => SKUS_DO_CANAL[c].includes(s) && (f.estrategia === 'todas' || estrategiasNoCanal(s, c).includes(f.estrategia)));
  });
}
export function canaisDoFiltro(f = FILTRO_INICIAL) {
  const itens = itensDoFiltro(f);
  return CANAIS_VENDA.map(c => c.id).filter(c => (f.canal === 'todos' || c === f.canal)
    && itens.some(s => SKUS_DO_CANAL[c].includes(s) && (f.estrategia === 'todas' || estrategiasNoCanal(s, c).includes(f.estrategia))));
}
// a BU que vale para os indicadores: a escolhida ou, se o filtro deixa itens de uma BU só, essa BU
export function buDoFiltro(f = FILTRO_INICIAL) {
  if (f.bu !== 'todas') return f.bu;
  const bus = unicos(itensDoFiltro(f).map(s => SKU[s].bu));
  return bus.length === 1 ? bus[0] : 'todas';
}
export const filtroAtivo = f => f.sku !== 'todos' || f.estrategia !== 'todas' || f.canal !== 'todos';

// os itens que cada rota leva; null quando a rota leva de tudo (transferência entre CDs e cabotagem)
const ehPortoOuAero = id => LOC[id].tipo === 'porto' || LOC[id].tipo === 'aeroporto';
export function skusDaRota(id) {
  const r = ROTA[id], conv = c => (c === 'IFA' ? 'FAR-01' : c); // o IFA vira o analgésico na fábrica local
  if (r.cargas.length) return unicos(r.cargas.map(conv));
  if (LOC[r.para].tipo === 'fabrica') return ['FAR-01'];
  if (LOC[r.de].tipo === 'fabrica') return SKUS_REDE.filter(s => s.origem === 'br').map(s => s.id);
  if (ehPortoOuAero(r.de) && !ehPortoOuAero(r.para)) {
    const chegam = ROTAS.filter(x => x.ativa && x.para === r.de && x.cargas.length).flatMap(x => x.cargas).filter(c => c !== 'IFA');
    // porta de entrada de contingência, sem chegada hoje: serve para qualquer item importado
    return chegam.length ? unicos(chegam) : SKUS_REDE.filter(s => s.origem !== 'br').map(s => s.id);
  }
  return null;
}
// o CD aonde a rota chega no fim: Santos → Manaus (cabotagem) → CD Norte
function cdFinal(id, n = 0) {
  if (/^cd-/.test(LOC[id].tipo)) return id;
  if (n > 4) return null;
  const prox = ROTAS.filter(r => r.de === id).sort((a, b) => b.ativa - a.ativa)[0];
  return prox ? cdFinal(prox.para, n + 1) : CD_DA_REGIAO[LOC[id].regiao] || null;
}

// o que aparece no mapa com o filtro: itens, canais, locais e rotas
export function mapaDoFiltro(f = FILTRO_INICIAL) {
  const itens = itensDoFiltro(f), canais = canaisDoFiltro(f), setI = new Set(itens), setC = new Set(canais);
  const locais = new Set(['hub-brasil']), rotas = new Set();
  if (!itens.length) return { itens, canais, locais, rotas, bu: buDoFiltro(f), vazio: true };
  LOCAIS.filter(l => canaisDoLocal(l.id).some(c => setC.has(c))).forEach(l => locais.add(l.id));
  const regioes = new Set([...locais].filter(id => LOC[id]).map(id => LOC[id].regiao));
  Object.entries(CD_DA_REGIAO).forEach(([reg, cd]) => { if (cd === 'cd-nacional' || setC.has('governo') || regioes.has(reg)) locais.add(cd); });
  ROTAS.forEach(r => {
    const sk = skusDaRota(r.id);
    const leva = sk ? sk.some(s => setI.has(s)) : true;
    const fim = cdFinal(r.para), destinoOk = !fim || locais.has(fim) || LOC[r.para].tipo === 'fabrica';
    if (leva && destinoOk) rotas.add(r.id);
  });
  // o fornecedor e a porta de entrada só aparecem se alguma rota visível passa por eles;
  // a rota de contingência (inativa) só traz o local que não tem nenhuma rota ativa
  const temAtiva = id => ROTAS.some(r => r.ativa && (r.de === id || r.para === id));
  rotas.forEach(id => { const r = ROTA[id]; [r.de, r.para].forEach(x => { if (r.ativa || !temAtiva(x)) locais.add(x); }); });
  if (itens.some(s => SKU[s].origem === 'br')) locais.add('fabrica-anapolis');
  // uma rota só fica se as duas pontas ficaram (a do porto sem chegada nenhuma sai junto)
  [...rotas].forEach(id => { if (!locais.has(ROTA[id].de) || !locais.has(ROTA[id].para)) rotas.delete(id); });
  return { itens, canais, locais, rotas, bu: buDoFiltro(f), vazio: false };
}

export const UI_FILTRO = {
  pt: { botao: 'Filtros', titulo: 'Filtrar o mapa', intro: 'O que não entra no filtro sai do mapa: fábricas, rotas, portos, CDs, clientes e as colunas dos estados.',
    produto: 'Produto', todosProdutos: 'Todos os produtos', estrategia: 'Estratégia', todas: 'Todas', canal: 'Canal de venda', todos: 'Todos',
    limpar: 'Limpar filtros', fechar: 'Fechar', resumo: (i, c, l) => `${i} ${i === 1 ? 'item' : 'itens'} · ${c} ${c === 1 ? 'canal' : 'canais'} · ${l} locais no mapa`,
    vazio: 'Nenhum item atende a esse filtro. Troque a estratégia ou o canal.', kpiBu: 'Os indicadores do topo seguem a BU dos itens filtrados.',
    estrategias: { MTS: 'MTS', MTO: 'MTO', campanha: 'Campanha', consignacao: 'Consignado' },
    canais: { rede: 'Redes de farmácias', distribuidor: 'Distribuidor', franquia: 'Franquia', consignacao: 'Consignação', hospital: 'Hospital direto', governo: 'Licitação', consumidor: 'Loja online' } },
  en: { botao: 'Filters', titulo: 'Filter the map', intro: 'Whatever falls outside the filter leaves the map: plants, routes, ports, DCs, customers and the state columns.',
    produto: 'Product', todosProdutos: 'All products', estrategia: 'Strategy', todas: 'All', canal: 'Sales channel', todos: 'All',
    limpar: 'Clear filters', fechar: 'Close', resumo: (i, c, l) => `${i} ${i === 1 ? 'item' : 'items'} · ${c} ${c === 1 ? 'channel' : 'channels'} · ${l} places on the map`,
    vazio: 'No item matches this filter. Change the strategy or the channel.', kpiBu: 'The KPIs at the top follow the BU of the filtered items.',
    estrategias: { MTS: 'MTS', MTO: 'MTO', campanha: 'Campaign', consignacao: 'Consignment' },
    canais: { rede: 'Pharmacy chains', distribuidor: 'Wholesaler', franquia: 'Franchise', consignacao: 'Consignment', hospital: 'Direct to hospital', governo: 'Public tender', consumidor: 'Online store' } }
};
