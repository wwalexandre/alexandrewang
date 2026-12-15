// O que o mapa 3D mostra em cada nível (mundo, Brasil e planta): KPIs com o filtro de BU, status e etiqueta de cada
// local e de cada rota, os textos de S&OP e de SAP de cada tipo, os alertas da fábrica e da rede juntos e os textos
// da interface dos níveis. Lê os dados de pcp-dados.js e pcp-rede.js. Sem DOM: roda no navegador e no teste.
import { statusKpi, alertas, acharKpi, KPIS_TOPO, HIST, ETAPAS, LINKS_SITE as L } from './pcp-dados.js';
import { cidadeDe, BUS, LOCAIS, ROTAS, SKUS_REDE, MATERIAIS, ESTOQUES, CONSIGNADO, CANAL, KPI_DEF, KPI_MENSAL, alertasRede, REGIOES, ROTULOS,
  INCOTERMS, DOCUMENTOS, DOCS_CONSIGNACAO, documentosDaRota as idsDocs, FRETE_KG, VIAGEM, pesoCarga } from './pcp-rede.js';

const t = (pt, en) => ({ pt, en });
const soma = (l, f) => l.reduce((s, x) => s + f(x), 0);
const unicos = l => [...new Set(l)];
export const LOC = Object.fromEntries(LOCAIS.map(l => [l.id, l]));
export const ROTA = Object.fromEntries(ROTAS.map(r => [r.id, r]));
const SKU = Object.fromEntries(SKUS_REDE.map(s => [s.id, s]));
const TODAS = BUS.map(b => b.id);

export const NIVEIS_MAPA = ['mundo', 'brasil', 'planta'];
const PESO_ST = { critico: 0, atencao: 1, ok: 2, neutro: 3 };
// o pior status de uma lista (crítico ganha de atenção, que ganha de ok)
export const pior = lista => lista.reduce((a, b) => ((PESO_ST[b] ?? 3) < (PESO_ST[a] ?? 3) ? b : a), 'neutro');
const porAtraso = dias => (dias <= 0 ? 'ok' : dias <= 3 ? 'atencao' : 'critico');

// ---------- onde cada coisa aparece ----------
export const nivelDoLocal = id => (LOC[id].tipo === 'fabrica-exterior' ? 'mundo' : 'brasil');
export const nivelDaRota = id => (LOC[ROTA[id].de].tipo === 'fabrica-exterior' ? 'mundo' : 'brasil');
export const FABRICAS_GRUPO = LOCAIS.filter(l => l.tipo === 'fabrica-exterior').map(l => l.id);
export const CDS = LOCAIS.filter(l => l.tipo === 'cd-nacional' || l.tipo === 'cd-regional').map(l => l.id);
export const HOSPITAIS = LOCAIS.filter(l => l.tipo === 'hospital').map(l => l.id);
// cada cenário de rede repinta o nível onde ele acontece
export const NIVEL_CENARIO = { navio: 'mundo', greve: 'brasil', pico: 'brasil', capacidade: 'planta', consignacao: 'brasil' };

// ---------- BUs de cada rota e de cada local ----------
const buDe = c => (c === 'IFA' ? 'farma' : SKU[c].bu);
const valorMes = c => (c === 'IFA' ? MATERIAIS[0].valorMes : SKU[c].demandaMes * SKU[c].custo);
export function busDaRota(id) {
  const r = ROTA[id], de = LOC[r.de];
  if (r.cargas.length) return unicos(r.cargas.map(buDe));
  if (r.para === 'fabrica-anapolis') return ['farma'];             // o IFA do analgésico
  if (r.de === 'fabrica-anapolis') return ['farma', 'consumo'];    // o que a fábrica local faz
  const chegam = ROTAS.filter(x => x.ativa && x.para === r.de && x.cargas.length);
  if (chegam.length && r.modal === 'rodoviario' && (de.tipo === 'porto' || de.tipo === 'aeroporto')) return unicos(chegam.flatMap(x => x.cargas).filter(c => c !== 'IFA').map(buDe));
  return TODAS;
}
export function busDoLocal(id) {
  const l = LOC[id];
  if (l.tipo === 'fabrica-exterior') return unicos(ROTAS.filter(r => r.de === id && r.ativa).flatMap(r => r.cargas.map(buDe)));
  if (l.tipo === 'porto' || l.tipo === 'aeroporto') {
    const rotas = ROTAS.filter(r => r.ativa && (r.para === id || r.de === id));
    return rotas.length ? unicos(rotas.flatMap(r => busDaRota(r.id))) : TODAS;
  }
  if (l.tipo === 'fabrica' || l.tipo === 'distribuidor' || l.tipo === 'rede') return ['farma', 'consumo'];
  if (l.tipo === 'hospital') return ['medtech'];
  return TODAS;
}
export const atendeBu = (bus, bu) => bu === 'todas' || bus.includes(bu);

// ---------- KPIs: soma ou média ponderada dos 12 meses, com o filtro de BU ----------
const somaDe = def => def.classe === 'metrica' || def.un === 'itens';
function linhasKpi(kpi, { bu = 'todas', locais, mes = 12 } = {}) {
  let l = KPI_MENSAL.filter(r => r.kpi === kpi && r.mes === mes && (!locais || locais.includes(r.local)));
  if (bu !== 'todas' && l.some(r => r.bu !== 'todas')) l = l.filter(r => r.bu === bu);
  return l;
}
export function agregar(kpi, opc = {}) {
  const l = linhasKpi(kpi, opc), def = KPI_DEF[kpi];
  if (!l.length) return null;
  if (somaDe(def)) return soma(l, r => r.valor);
  const p = soma(l, r => r.peso);
  return p ? soma(l, r => r.valor * r.peso) / p : null;
}
export const serieKpi = (kpi, opc = {}) => Array.from({ length: 12 }, (_, i) => agregar(kpi, { ...opc, mes: i + 1 }));

// meta, faixa ou teto do KPI (a cobertura tem uma faixa por BU)
function alvoDe(def, bu) {
  if (def.porBu) return bu === 'todas' ? { sentido: 'faixa', porBu: true, tol: def.tol } : { sentido: 'faixa', min: def.porBu[bu][0], max: def.porBu[bu][1], tol: def.tol };
  if (!def.sentido) return {};
  return { sentido: def.sentido, meta: def.meta, min: def.min, max: def.max, tol: def.tol };
}
function statusDe(kpi, valor, bu, locais) {
  const def = KPI_DEF[kpi];
  if (valor == null) return 'neutro';
  if (def.porBu && bu === 'todas') return pior(BUS.map(b => statusDe(kpi, agregar(kpi, { bu: b.id, locais }), b.id, locais)));
  const alvo = alvoDe(def, bu);
  return alvo.sentido ? statusKpi({ valor, ...alvo }) : 'neutro';
}
export function lerKpi(kpi, { bu = 'todas', locais, serie } = {}) {
  const def = KPI_DEF[kpi], valor = agregar(kpi, { bu, locais });
  const k = { kpi, def, un: def.un, valor, na: valor == null, status: statusDe(kpi, valor, bu, locais), ...alvoDe(def, bu) };
  if (serie) k.serie = serieKpi(kpi, { bu, locais });
  return k;
}

// No mundo, a BU escolhe as fábricas do grupo que mandam algo dela; os valores em R$ ficam só com a parte da BU.
function parteBu(fab, bu, kpi) {
  const rotas = ROTAS.filter(r => r.de === fab && r.ativa);
  const fracao = r => { const tudo = soma(r.cargas, valorMes); return tudo ? soma(r.cargas.filter(c => buDe(c) === bu), valorMes) / tudo : 0; };
  const peso = r => (kpi === 'frete-internacional' ? r.freteMes : soma(r.cargas, valorMes) * (kpi === 'estoque-transito' ? r.transito : 1));
  const total = soma(rotas, peso);
  return total ? soma(rotas, r => peso(r) * fracao(r)) / total : 0;
}
export const fabricasDaBu = bu => (bu === 'todas' ? FABRICAS_GRUPO : FABRICAS_GRUPO.filter(f => parteBu(f, bu, 'valor') > 0));
function lerKpiMundo(kpi, bu, serie) {
  const fabs = fabricasDaBu(bu);
  if (!fabs.length) return { kpi, def: KPI_DEF[kpi], un: KPI_DEF[kpi].un, valor: null, na: true, status: 'neutro' };
  if (bu === 'todas' || !somaDe(KPI_DEF[kpi])) return lerKpi(kpi, { locais: fabs, serie });
  const mes = m => soma(fabs, f => (agregar(kpi, { locais: [f], mes: m }) || 0) * parteBu(f, bu, kpi));
  const k = { kpi, def: KPI_DEF[kpi], un: KPI_DEF[kpi].un, valor: mes(12), na: false, status: 'neutro' };
  if (serie) k.serie = Array.from({ length: 12 }, (_, i) => mes(i + 1));
  return k;
}

export const KPIS_NIVEL = {
  mundo: ['aderencia-grupo', 'atraso-chegada', 'lead-time', 'custo-landed', 'estoque-transito', 'frete-internacional'],
  brasil: ['otif-cd', 'cobertura-cd', 'ocupacao-cd', 'risco-ruptura', 'consignado-valor', 'consignado-vencimento']
};
// KPIs do topo de cada nível. Na planta, com uma BU escolhida, a previsão e o OTIF passam a ser os da BU.
const DA_PLANTA = { 'demanda.wmape': 'wmape', 'demanda.vies': 'bias', 'demanda.fva': 'fva', 'expedicao.otif': 'otif-cd' };
export function kpisDoNivel(nivel, bu = 'todas') {
  if (nivel === 'mundo') return KPIS_NIVEL.mundo.map(k => lerKpiMundo(k, bu, true));
  if (nivel === 'brasil') return KPIS_NIVEL.brasil.map(k => lerKpi(k, { bu, serie: true }));
  return KPIS_TOPO.map(ref => {
    const { kpi } = acharKpi(ref);
    if (bu === 'todas') return { ref, kpi: ref, un: kpi.un.trim(), valor: kpi.valor, na: false, status: statusKpi(kpi), sentido: kpi.sentido, meta: kpi.meta, min: kpi.min, max: kpi.max, tol: kpi.tol, serie: HIST[ref], planta: true };
    if (DA_PLANTA[ref]) return { ref, ...lerKpi(DA_PLANTA[ref], { bu, serie: true }) };
    // aderência ao MPS e blister: a fábrica local faz Farma e Consumo, não MedTech
    if (bu === 'medtech') return { ref, kpi: ref, un: kpi.un.trim(), valor: null, na: true, status: 'neutro', planta: true };
    return { ref, kpi: ref, un: kpi.un.trim(), valor: kpi.valor, na: false, status: statusKpi(kpi), sentido: kpi.sentido, meta: kpi.meta, min: kpi.min, max: kpi.max, tol: kpi.tol, serie: HIST[ref], planta: true };
  });
}

// ---------- cada local: KPIs, status e etiqueta ----------
const kpiDerivado = (kpi, valor, un, alvo, status) => ({ kpi, def: null, un, valor, na: valor == null, status: status || (alvo && alvo.sentido ? statusKpi({ valor, ...alvo }) : 'neutro'), ...(alvo || {}) });
const RAZAO_CANAL = { sentido: 'faixa', min: 0.95, max: 1.05, tol: 0.1 }; // sell-in ÷ sell-out: fora de 0,95 a 1,05 o estoque do canal mexe
const MIN_CONSIG = { sentido: 'maior', meta: 30, tol: 0 };            // kit com menos de 30 dias de uso no hospital é crítico
export function chegadas(id) { return ROTAS.filter(r => r.ativa && r.para === id); }
export function kpisDoLocal(id, bu = 'todas') {
  const l = LOC[id], um = [id];
  switch (l.tipo) {
    case 'fabrica-exterior': return ['aderencia-grupo', 'atraso-chegada', 'lead-time', 'custo-landed', 'estoque-transito', 'frete-internacional'].map(k => lerKpi(k, { locais: um, serie: true }));
    case 'cd-nacional': case 'cd-regional': return ['otif-cd', 'cobertura-cd', 'ocupacao-cd', 'risco-ruptura', 'frete-caixa'].map(k => lerKpi(k, { bu, locais: um, serie: true }));
    case 'hospital': {
      const itens = CONSIGNADO.filter(x => x.local === id);
      return [...['consignado-valor', 'consignado-giro', 'consignado-vencimento'].map(k => lerKpi(k, { locais: um, serie: true })),
        kpiDerivado('consignado-menor', Math.min(...itens.map(x => x.cobertura)), 'dias', MIN_CONSIG)];
    }
    case 'distribuidor': case 'rede': {
      const c = CANAL.find(x => x.local === id);
      return [lerKpi('sell-in', { locais: um, serie: true }), lerKpi('sell-out', { locais: um, serie: true }), { ...lerKpi('sellin-sellout', { locais: um, serie: true }), ...RAZAO_CANAL, status: statusKpi({ valor: c.sellIn / c.sellOut, ...RAZAO_CANAL }) }];
    }
    case 'porto': case 'aeroporto': {
      const rotas = chegadas(id);
      if (!rotas.length) return [];
      const atraso = Math.max(...rotas.map(r => r.atraso));
      return [kpiDerivado('chegadas', rotas.length, 'rotas'), kpiDerivado('atraso-max', atraso, 'dias', null, porAtraso(atraso)),
        kpiDerivado('valor-chegando', soma(rotas, r => soma(r.cargas, valorMes)), 'R$')];
    }
    case 'fabrica': {
      const { kpi } = acharKpi('capacidade.gargalo');
      return [kpiDerivado('blister', kpi.valor, '%', { sentido: 'menor', meta: 85, tol: 5 })];
    }
    default: return [];
  }
}
// status de um local no mapa, conforme o modo de cor (no Brasil: status, cobertura, OTIF ou ocupação)
export function statusDoLocal(id, bu = 'todas', modo = 'status') {
  if (!atendeBu(busDoLocal(id), bu)) return 'neutro';
  const l = LOC[id], ks = kpisDoLocal(id, bu), de = k => (ks.find(x => x.kpi === k) || {}).status || 'neutro';
  if (l.tipo === 'cd-nacional' || l.tipo === 'cd-regional') {
    if (modo === 'cobertura') return de('cobertura-cd');
    if (modo === 'otif') return de('otif-cd');
    if (modo === 'ocupacao') return de('ocupacao-cd');
    return pior([de('otif-cd'), de('cobertura-cd'), de('ocupacao-cd')]);
  }
  if (l.tipo === 'hospital') return modo === 'status' ? pior([de('consignado-vencimento'), de('consignado-menor')]) : modo === 'cobertura' ? de('consignado-menor') : 'neutro';
  if (l.tipo === 'fabrica-exterior') return pior([de('aderencia-grupo'), de('atraso-chegada')]);
  if (modo !== 'status') return l.tipo === 'fabrica' && modo === 'ocupacao' ? de('blister') : 'neutro';
  return pior(ks.map(k => k.status));
}
export const statusDaRota = id => (ROTA[id].ativa ? porAtraso(ROTA[id].atraso) : 'neutro');

// ---------- números com a vírgula certa ----------
const nf = (lg, d = 1) => new Intl.NumberFormat(lg === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const numero = (v, lg, d = 1) => nf(lg, d).format(v);
export function reaisCurto(v, lg) {
  const a = Math.abs(v);
  if (a >= 1e6) return 'R$ ' + nf(lg, a >= 1e7 ? 1 : 2).format(v / 1e6) + (lg === 'en' ? ' M' : ' mi');
  if (a >= 1e3) return 'R$ ' + nf(lg, 0).format(v / 1e3) + (lg === 'en' ? ' k' : ' mil');
  return 'R$ ' + nf(lg, 0).format(v);
}
const COM_SINAL = new Set(['bias', 'fva', 'gap-orcamento', 'demanda.vies', 'demanda.fva']);
export function valorTexto(k, lg) {
  if (k.na || k.valor == null) return lg === 'en' ? 'n/a' : 'n/d';
  const v = k.valor, sinal = COM_SINAL.has(k.kpi) && v > 0 ? '+' : '';
  switch (k.un) {
    case 'R$': return reaisCurto(v, lg);
    case 'dias': return sinal + numero(v, lg) + (lg === 'en' ? (v === 1 ? ' day' : ' days') : (v === 1 ? ' dia' : ' dias'));
    case 'x': return numero(v, lg, 2) + 'x';
    case 'pp': return sinal + numero(v, lg) + ' pp';
    case 'itens': return numero(v, lg, 0) + (lg === 'en' ? (v === 1 ? ' item' : ' items') : (v === 1 ? ' item' : ' itens'));
    case 'rotas': return numero(v, lg, 0) + (lg === 'en' ? (v === 1 ? ' route' : ' routes') : (v === 1 ? ' rota' : ' rotas'));
    case '%': return sinal + numero(v, lg) + '%';
    default: return sinal + numero(v, lg) + (k.un ? ' ' + k.un : '');
  }
}
// "meta 95%", "teto 85%", "faixa 20 a 45 dias", "faixa por BU" ou a classe (indicador, métrica)
export function alvoTexto(k, lg) {
  const U = UI_REDE[lg], u = x => valorTexto({ ...k, valor: x, kpi: '' }, lg);
  if (k.porBu) return U.faixaPorBu;
  if (k.sentido === 'faixa') return U.faixa + ' ' + numero(k.min, lg, 2) + ' ' + U.a + ' ' + u(k.max);
  if (k.sentido === 'menor') return (k.un === '%' ? U.teto : U.metaAte) + ' ' + u(k.meta);
  if (k.sentido === 'maior') return U.meta + ' ' + u(k.meta);
  return k.def ? U.classe[k.def.classe] : '';
}

// etiqueta de cada local: título curto e a linha com o número do modo de cor
export function rotuloDoLocal(id, bu, modo, lg) {
  const l = LOC[id], U = UI_REDE[lg], ks = kpisDoLocal(id, bu), k = x => ks.find(y => y.kpi === x);
  const curto = l.nome[lg].split(' · ')[0];
  switch (l.tipo) {
    case 'fabrica-exterior': return { titulo: cidadeDe(l, lg), linha: valorTexto(k('aderencia-grupo'), lg) + ' ' + U.aderenciaCurta + ' · ' + valorTexto(k('lead-time'), lg) };
    case 'cd-nacional': case 'cd-regional': {
      const otif = 'OTIF ' + valorTexto(k('otif-cd'), lg), cob = valorTexto(k('cobertura-cd'), lg), oc = valorTexto(k('ocupacao-cd'), lg) + ' ' + U.ocupadoCurto;
      return { titulo: curto, linha: modo === 'otif' ? otif : modo === 'cobertura' ? cob : modo === 'ocupacao' ? oc : otif + ' · ' + cob };
    }
    case 'hospital': return { titulo: curto.replace(/^Hospital /, '') + ' · ' + cidadeDe(l, lg), linha: valorTexto(k('consignado-valor'), lg) + ' · ' + valorTexto(k('consignado-menor'), lg) };
    case 'distribuidor': case 'rede': return { titulo: curto.replace(/^(Distribuidor|Distributor|Rede de farmácias|Pharmacy chain) /, '') + ' · ' + cidadeDe(l, lg), linha: U.razaoCurta + ' ' + numero(k('sellin-sellout').valor, lg, 2) };
    case 'porto': case 'aeroporto': {
      const rotas = chegadas(id);
      if (!rotas.length) return { titulo: curto, linha: U.contingencia };
      const at = Math.max(...rotas.map(r => r.atraso));
      return { titulo: curto, linha: valorTexto(k('valor-chegando'), lg) + U.porMes + (at ? ' · +' + at + ' ' + U.diasCurto : '') };
    }
    case 'fabrica': return { titulo: U.fabricaCurta, linha: U.blister + ' ' + valorTexto(k('blister'), lg) + ' · ' + U.entrar };
    default: return { titulo: curto, linha: '' };
  }
}
export function rotuloDaRota(id, lg) {
  const r = ROTA[id], U = UI_REDE[lg];
  return { titulo: ROTULOS[lg][r.modal] + ' · ' + r.transito + ' ' + U.diasCurto, linha: r.atraso ? '+' + r.atraso + ' ' + U.diasAtraso : U.semAtraso };
}
// a etiqueta da rota no mundo muda com o modo: avião x navio mostra o valor por quilo; Incoterm mostra o termo e onde o risco passa
export function rotuloDaRotaModo(id, lg, modo) {
  const r = ROTA[id], U = UI_REDE[lg];
  if (modo === 'modal' && r.pesoMes) { const m = modalDaRota(id, lg); return { titulo: ROTULOS[lg][r.modal] + ' · ' + m.valorKgTxt, linha: U.freteSobre + ' ' + m.freteValorTxt }; }
  if (modo === 'incoterm' && r.incoterm) { const i = incotermDaRota(id, lg); return { titulo: i.codigo + ' ' + i.local.replace(/^(Aeroporto|Porto|Fábrica) de |^Port of /, '').replace(/ (Airport|plant)$/, ''), linha: U.riscoPassa + ' ' + i.paradas[i.risco].toLowerCase() }; }
  return rotuloDaRota(id, lg);
}

// ---------- o que cada tipo de local e de rota é, o que muda no S&OP e onde fica no SAP ----------
const s = (cod, pt, en) => ({ cod, pt, en });
const n = (produto, app, pt, en) => ({ produto, app, pt, en });
export const TEXTO_LOCAL = {
  'fabrica-exterior': t(
    { oque: 'Fábrica do grupo em outro país. Vende para a filial do Brasil por pedido entre empresas do grupo, com preço de transferência, e embarca de navio ou de avião.',
      sop: 'Entra na revisão de suprimentos como restrição: o lead time longo obriga a fechar o plano de importação 2 a 3 meses antes. Um atraso aqui vira falta no CD semanas depois, e a aderência baixa da fábrica da Ásia é o primeiro risco do mês.' },
    { oque: 'Group plant in another country. It sells to the Brazil affiliate through intercompany orders at transfer price and ships by sea or air.',
      sop: 'It enters the supply review as a constraint: the long lead time forces the import plan to be locked 2 to 3 months ahead. A delay here becomes a DC shortage weeks later, and the low adherence of the Asia plant is the first risk of the month.' }),
  porto: t(
    { oque: 'Porto de chegada das importações por navio. A carga passa pelo desembaraço aduaneiro e segue de caminhão para o CD nacional ou para a fábrica.',
      sop: 'O tempo de porto e de alfândega entra no lead time. Greve ou fila no porto atrasa todos os navios ao mesmo tempo, então o plano já deixa uma rota alternativa combinada.' },
    { oque: 'Arrival port for sea imports. Cargo clears customs and goes by truck to the national DC or to the plant.',
      sop: 'Port and customs time is part of the lead time. A strike or a queue at the port delays every vessel at once, so the plan keeps an alternative route agreed in advance.' }),
  aeroporto: t(
    { oque: 'Chegada da carga aérea: itens caros, refrigerados ou urgentes, como o oncológico, a vacina e as próteses.',
      sop: 'O avião custa várias vezes o navio, mas corta semanas de lead time. No S&OP é a alavanca para salvar a venda quando o navio atrasa, e o custo extra vai para a reconciliação financeira.' },
    { oque: 'Air cargo arrival: expensive, refrigerated or urgent items, such as the oncology drug, the vaccine and the implants.',
      sop: 'Air costs several times the sea freight but cuts weeks of lead time. In S&OP it is the lever to save sales when the vessel is late, and the extra cost goes to the financial reconciliation.' }),
  fabrica: t(
    { oque: 'A fábrica local, em Anápolis: compressão, blister e embalagem dos comprimidos da Farma e dos produtos da Consumo.',
      sop: 'O blister é o gargalo da rede. Clique para entrar na fábrica e ver o ciclo de IBP, o MPS e as linhas.' },
    { oque: 'The local plant in Anápolis: tableting, blistering and packaging of Pharma tablets and Consumer products.',
      sop: 'Blistering is the network bottleneck. Click to go inside the plant and see the IBP cycle, the MPS and the lines.' }),
  'cd-nacional': t(
    { oque: 'Recebe a produção de Anápolis e as importações, abastece os 4 CDs regionais e atende direto os clientes do Sudeste.',
      sop: 'É o pulmão da rede: o deployment decide quanto estoque fica aqui e quanto desce para cada região. Com a ocupação perto do teto, antecipar compra ou produção esbarra no espaço.' },
    { oque: 'Receives the Anápolis output and the imports, supplies the 4 regional DCs and serves Southeast customers directly.',
      sop: 'It is the buffer of the network: deployment decides how much stock stays here and how much goes to each region. With space usage near the ceiling, buying or producing earlier runs into lack of room.' }),
  'cd-regional': t(
    { oque: 'Atende os clientes da região com entrega curta. É abastecido pelo CD nacional por transferência entre centros.',
      sop: 'A cobertura de cada BU no CD mostra onde vai faltar primeiro. No S&OP, a escolha é transferir de outro CD, antecipar a reposição ou aceitar o risco de ruptura na região.' },
    { oque: 'Serves customers in the region with short delivery times. It is supplied by the national DC through plant-to-plant transfers.',
      sop: 'Each BU cover at the DC shows where stock will run out first. In S&OP the choice is to transfer from another DC, bring replenishment forward or accept the stockout risk in the region.' }),
  distribuidor: t(
    { oque: 'Compra da empresa e revende para farmácias independentes e hospitais menores da região.',
      sop: 'Sell-in maior que o sell-out quer dizer estoque acumulando no distribuidor: o pedido do mês que vem tende a cair. A previsão olha o sell-out, não só o pedido.' },
    { oque: 'Buys from the company and resells to independent pharmacies and smaller hospitals in the region.',
      sop: 'Sell-in above sell-out means stock is building up at the distributor: next month’s order tends to drop. The forecast looks at sell-out, not just the order.' }),
  rede: t(
    { oque: 'Rede de farmácias que compra direto e informa a venda de cada loja.',
      sop: 'O sell-out da rede é o sinal de demanda mais limpo. Promoções e acordos de exposição entram como premissa na revisão da demanda.' },
    { oque: 'Pharmacy chain that buys directly and reports the sales of each store.',
      sop: 'The chain’s sell-out is the cleanest demand signal. Promotions and display deals go in as assumptions in the demand review.' }),
  hospital: t(
    { oque: 'Hospital com estoque consignado: os kits de prótese e os stents ficam no hospital, mas continuam sendo da empresa até a cirurgia.',
      sop: 'O estoque no cliente conta na cobertura e no capital empatado. Giro baixo prende dinheiro, kit perto de vencer precisa ir para quem usa mais e kit faltando vira cirurgia adiada.' },
    { oque: 'Hospital with consignment stock: implant kits and stents stay at the hospital but belong to the company until surgery.',
      sop: 'Stock at the customer counts in cover and in tied-up capital. Low turns lock money, kits close to expiry must move to who uses more and a missing kit becomes a postponed surgery.' })
};
const ERP_TRANSF = [
  s('ME21N', 'Pedido de transferência tipo UB, de um centro para outro', 'Stock transport order, type UB, from one plant to another'),
  s('VL10B', 'Cria a remessa do pedido de transferência', 'Creates the delivery for the transport order'),
  s('MB5T', 'Estoque em trânsito: saiu da origem e ainda não entrou no destino', 'Stock in transit: left the origin and not yet received'),
  s('MIGO', 'Entrada da mercadoria no centro de destino', 'Goods receipt at the receiving plant')
];
const IBP_REDE = [
  n('IBP', 'Deployment', 'Divide o estoque disponível entre os CDs conforme a necessidade e a cobertura de cada um', 'Splits available stock between DCs by each one’s need and cover'),
  n('IBP', 'Response and Supply', 'Replaneja e prioriza pedidos quando não dá para atender todo mundo', 'Replans and prioritises orders when not everyone can be served')
];
const ERP_IMPORT = [
  s('ME21N', 'Pedido de transferência entre empresas do grupo, com o centro da fábrica de origem como fornecedor', 'Intercompany stock transport order, with the origin plant as the supplying plant'),
  s('VL10B', 'A fábrica de origem cria a remessa e embarca', 'The origin plant creates the delivery and ships'),
  s('MB5T', 'Estoque em trânsito durante a viagem', 'Stock in transit during the trip'),
  s('MIGO', 'Entrada no Brasil depois do desembaraço aduaneiro', 'Receipt in Brazil after customs clearance')
];
const IBP_IMPORT = [
  n('IBP', 'Supply planning', 'Plano de suprimentos entre empresas do grupo, com o lead time de cada rota', 'Intercompany supply plan, with each route’s lead time'),
  n('IBP', 'Response and Supply', 'Confirma a data e realoca quando a fábrica do grupo não atende tudo', 'Confirms the date and reallocates when the group plant cannot supply everything')
];
export const SAP_LOCAL = {
  'fabrica-exterior': { erp: ERP_IMPORT, ibp: IBP_IMPORT },
  porto: { erp: [s('MIGO', 'Entrada da carga importada, depois da liberação', 'Receipt of the imported cargo after release'), s('MB5T', 'O que ainda está em trânsito para o Brasil', 'What is still in transit to Brazil')], ibp: [IBP_IMPORT[1]] },
  aeroporto: { erp: [s('MIGO', 'Entrada da carga aérea, depois da liberação', 'Receipt of the air cargo after release'), s('MB5T', 'O que ainda está em trânsito para o Brasil', 'What is still in transit to Brazil')], ibp: [IBP_IMPORT[1]] },
  fabrica: { erp: [s('MD04', 'Necessidades e estoque do analgésico', 'Painkiller requirements and stock')], ibp: [IBP_IMPORT[0]] },
  'cd-nacional': { erp: [...ERP_TRANSF, s('MMBE', 'Estoque por centro, depósito e lote', 'Stock by plant, storage location and batch')], ibp: IBP_REDE },
  'cd-regional': { erp: [...ERP_TRANSF, s('MMBE', 'Estoque por centro, depósito e lote', 'Stock by plant, storage location and batch')], ibp: IBP_REDE },
  distribuidor: { erp: [s('VA01', 'Pedido de venda do cliente', 'Customer sales order'), s('VL01N', 'Remessa para o cliente', 'Outbound delivery to the customer'), s('VF01', 'Faturamento: é o sell-in', 'Billing: this is the sell-in')],
    ibp: [n('IBP', 'Demand planning', 'O sell-out informado pelo cliente entra como sinal de demanda', 'Sell-out reported by the customer goes in as a demand signal')] },
  rede: { erp: [s('VA01', 'Pedido de venda da rede', 'Chain sales order'), s('VL01N', 'Remessa para o CD da rede', 'Delivery to the chain’s DC'), s('VF01', 'Faturamento: é o sell-in', 'Billing: this is the sell-in')],
    ibp: [n('IBP', 'Demand planning', 'O sell-out de cada loja entra como sinal de demanda', 'Each store’s sell-out goes in as a demand signal')] },
  hospital: {
    erp: [s('KB', 'Reposição da consignação: o kit vai para o hospital e continua da empresa', 'Consignment fill-up: the kit goes to the hospital and stays company-owned'),
      s('KE', 'Consumo: a cirurgia usou o kit e o hospital é faturado', 'Consignment issue: surgery used the kit and the hospital is billed'),
      s('KA', 'Retirada: o kit parado volta para o CD', 'Consignment pick-up: the idle kit goes back to the DC'),
      s('KR', 'Devolução de um consumo já faturado', 'Return of an issue already billed'),
      s('W', 'Estoque especial do cliente em consignação', 'Special stock: customer consignment'),
      s('MB58', 'Lista o estoque em consignação em cada cliente', 'Lists consignment stock at each customer')],
    ibp: [n('IBP', 'Inventory optimization', 'Estoque-alvo de cada hospital pelo consumo e pelo prazo de reposição', 'Target stock for each hospital from usage and replenishment time'), IBP_REDE[1]]
  }
};
export const TEXTO_ROTA = {
  importacao: t(
    { oque: 'Importação da fábrica do grupo até o Brasil. O lead time soma produção, viagem, porto, alfândega e liberação da qualidade.', sop: 'Cada dia de atraso consome a cobertura da rede. O S&OP decide quando vale pagar o avião e quando aceitar o risco.' },
    { oque: 'Import from the group plant to Brazil. The lead time adds production, transit, port, customs and quality release.', sop: 'Each day of delay eats into network cover. S&OP decides when air freight is worth paying for and when to accept the risk.' }),
  transferencia: t(
    { oque: 'Caminhão entre a origem e o CD, numa transferência entre centros da mesma empresa.', sop: 'O deployment decide quanto vai em cada caminhão. Frete por caixa alto pede carga mais cheia ou reposição menos frequente.' },
    { oque: 'Truck between origin and DC, as a transfer between plants of the same company.', sop: 'Deployment decides how much goes on each truck. A high freight per case calls for fuller loads or less frequent replenishment.' }),
  cabotagem: t(
    { oque: 'Navio pela costa até Manaus: mais barato que a estrada para o Norte, mas leva 16 dias de viagem.', sop: 'O Norte fica no fim do lead time mais longo da rede: precisa de mais cobertura e é o primeiro a sentir uma greve no porto de Santos.' },
    { oque: 'Coastal vessel to Manaus: cheaper than road to the North, but 16 days at sea.', sop: 'The North sits at the end of the longest lead time in the network: it needs more cover and is the first to feel a strike at the port of Santos.' }),
  abastecimento: t(
    { oque: 'Leva o IFA importado do porto até a fábrica de Anápolis.', sop: 'Sem IFA o blister para: o MRP da fábrica depende desta rota e do navio da Ásia.' },
    { oque: 'Takes the imported API from the port to the Anápolis plant.', sop: 'No API, no blistering: the plant MRP depends on this route and on the vessel from Asia.' }),
  emergencia: t(
    { oque: 'Rota de contingência, combinada mas parada. Só aparece quando um cenário precisa dela.', sop: 'Fica pronta no plano, mas só entra quando a reunião executiva aprova o custo extra.' },
    { oque: 'Contingency route, agreed but idle. It only shows up when a scenario needs it.', sop: 'It is ready in the plan but only used when the executive meeting approves the extra cost.' })
};
export const SAP_ROTA = {
  importacao: { erp: ERP_IMPORT, ibp: IBP_IMPORT },
  transferencia: { erp: ERP_TRANSF, ibp: IBP_REDE },
  cabotagem: { erp: [...ERP_TRANSF.slice(0, 2), s('MB5T', 'Os 16 dias de mar ficam como estoque em trânsito', 'The 16 days at sea stay as stock in transit'), ERP_TRANSF[3]], ibp: IBP_REDE },
  abastecimento: { erp: [s('MIGO', 'Entrada do IFA na fábrica, em quarentena', 'API receipt at the plant, in quarantine'), s('QA32', 'Liberação do lote pelo controle de qualidade', 'Batch release by quality control')], ibp: [IBP_IMPORT[0]] },
  emergencia: { erp: ERP_TRANSF, ibp: [IBP_REDE[1]] }
};
export const LINKS_LOCAL = {
  'fabrica-exterior': [L.incoterms, L.importacao, L.lideres, L.aquisicoes], porto: [L.importacao, L.validador, L.invoices], aeroporto: [L.importacao, L.incoterms],
  fabrica: [L.fabrica, L.mps], 'cd-nacional': [L.cobertura, L.ruptura, L.vencimentos], 'cd-regional': [L.cobertura, L.ruptura],
  distribuidor: [L.forecast, L.comercial], rede: [L.forecast, L.comercial, L.ruptura], hospital: [L.vencimentos, L.cobertura]
};
export const LINKS_ROTA = { importacao: [L.incoterms, L.importacao, L.validador, L.invoices], transferencia: [L.ruptura, L.cobertura], cabotagem: [L.cobertura, L.ruptura], abastecimento: [L.pedido, L.importacao], emergencia: [L.ruptura] };
export function tipoDaRota(id) {
  const r = ROTA[id];
  if (!r.ativa) return 'emergencia';
  if (LOC[r.de].tipo === 'fabrica-exterior') return 'importacao';
  if (r.para === 'fabrica-anapolis') return 'abastecimento';
  return r.modal === 'cabotagem' ? 'cabotagem' : 'transferencia';
}
// ---------- avião ou navio: por que cada rota usa o modal que usa ----------
export const CORES_MODAL = { aviao: '#0EA5C6', navio: '#334E68' };
export function modalDaRota(id, lg) {
  const r = ROTA[id];
  if (!r.pesoMes) return null;
  const valor = soma(r.cargas, valorMes), kg = valor / r.pesoMes, fv = r.freteMes / valor * 100;
  return { modal: r.modal, motivo: r.motivoModal ? r.motivoModal[lg] : '', valor, peso: r.pesoMes, valorKg: kg, freteValor: fv,
    valorKgTxt: 'R$ ' + numero(kg, lg, 0) + '/kg', pesoTxt: numero(r.pesoMes, lg, 0) + ' kg', freteValorTxt: numero(fv, lg, 1) + '%' };
}

// E se a rota trocasse de modal? Frete do mês, dias de viagem e o dinheiro parado em trânsito.
const frio = c => c !== 'IFA' && SKU[c].cadeiaFria;
function freteRef(r, modal) {
  if (modal === 'navio') return soma(r.cargas, c => pesoCarga(c)) * FRETE_KG.navio[r.de];
  return soma(r.cargas, c => pesoCarga(c) * (frio(c) ? FRETE_KG.aviaoFrio : FRETE_KG.aviao));
}
export function trocaModal(id, lg) {
  const r = ROTA[id];
  if (!r.pesoMes) return null;
  const alt = r.modal === 'navio' ? 'aviao' : 'navio', U = UI_REDE[lg], valor = soma(r.cargas, valorMes);
  const frete = r.ativa ? r.freteMes : freteRef(r, r.modal), freteAlt = freteRef(r, alt);
  const dias = VIAGEM[r.de][alt] - VIAGEM[r.de][r.modal];
  const temFrio = r.cargas.some(frio);
  const nota = alt === 'navio' ? (temFrio ? U.trocaFrio : r.cargas.some(c => c !== 'IFA' && SKU[c].consignado) ? U.trocaConsig : U.trocaNavio) : U.trocaAviao;
  return { alt, frete, freteAlt, dFrete: freteAlt - frete, dias, nota, valor, transito: r.transito, transitoAlt: r.transito + dias,
    parado: valor / 30 * r.transito, paradoAlt: valor / 30 * (r.transito + dias), freteValor: frete / valor * 100, freteValorAlt: freteAlt / valor * 100 };
}

// ---------- Incoterms 2020: quem paga o quê e onde o risco muda de lado ----------
export const CORES_INCOTERM = { F: '#D946EF', C: '#F97316', D: '#0891B2' };
const PARADAS = {
  navio: t(['Fábrica', 'Transportador', 'Cais de origem', 'A bordo', 'Porto de destino', 'Descarregado'], ['Plant', 'Carrier', 'Origin quay', 'On board', 'Destination port', 'Unloaded']),
  aviao: t(['Fábrica', 'Transportador', 'Aeroporto de origem', 'No avião', 'Aeroporto de destino', 'Descarregado'], ['Plant', 'Carrier', 'Origin airport', 'On the plane', 'Destination airport', 'Unloaded'])
};
const TXT_INCOTERM = {
  FCA: t({ resumo: 'A fábrica entrega a carga ao transportador que a Meridara Brasil contratou. Dali em diante, frete, seguro e risco são do comprador.',
    sop: 'Quem contrata o voo é a Meridara Brasil, então a data de embarque entra no plano com o lead time dela. Em troca, qualquer dano desde a fábrica é problema do Brasil: o seguro tem que estar no custo landed.' },
  { resumo: 'The plant hands the cargo to the carrier Meridara Brazil hired. From there on, freight, insurance and risk belong to the buyer.',
    sop: 'Meridara Brazil books the flight, so the shipping date enters the plan with its own lead time. In return, any damage from the plant onwards is Brazil’s problem: insurance has to be in the landed cost.' }),
  FOB: t({ resumo: 'A fábrica paga até a carga subir no navio em Antuérpia. O frete marítimo, o seguro e o risco da viagem são da Meridara Brasil.',
    sop: 'A Meridara Brasil escolhe o armador e o navio, então controla a data de saída e negocia o frete. O FOB só vale para navio: no avião, o termo equivalente é o FCA.' },
  { resumo: 'The plant pays until the cargo is loaded on the vessel in Antwerp. Sea freight, insurance and the voyage risk belong to Meridara Brazil.',
    sop: 'Meridara Brazil picks the carrier and the vessel, so it controls the sailing date and negotiates the freight. FOB only works for sea: for air, the matching term is FCA.' }),
  CIF: t({ resumo: 'A fábrica da Ásia paga o frete e o seguro mínimo até Santos, mas o risco passa para a Meridara Brasil assim que a carga sobe a bordo na China.',
    sop: 'O custo vai até Santos, o risco não. Quem escolheu o navio foi a fábrica, e os 2 dias de atraso desta rota vêm de uma escolha que o comprador não fez. O seguro do CIF é o mínimo (cláusula C): para o IFA, vale contratar cobertura extra.' },
  { resumo: 'The Asian plant pays the freight and minimum insurance to Santos, but the risk passes to Meridara Brazil as soon as the cargo is loaded in China.',
    sop: 'The cost goes to Santos, the risk does not. The plant chose the vessel, and this route’s 2 days of delay come from a choice the buyer did not make. CIF insurance is the minimum (clause C): for the API, extra cover is worth buying.' }),
  DAP: t({ resumo: 'A fábrica da Europa paga o voo até Guarulhos e carrega o risco até o avião pousar. Descarregar, desembaraçar e pagar os impostos fica com a Meridara Brasil.',
    sop: 'Para a vacina e o oncológico, o DAP tira do Brasil o risco da viagem. Mas a anuência da Anvisa e a DUIMP continuam do lado de cá: é no aeroporto que o lead time costuma estourar.' },
  { resumo: 'The European plant pays the flight to Guarulhos and carries the risk until the plane lands. Unloading, clearance and duties stay with Meridara Brazil.',
    sop: 'For the vaccine and the oncology drug, DAP takes the voyage risk off Brazil. But the Anvisa approval and the import declaration stay on this side: the airport is where the lead time usually blows up.' }),
  CPT: t({ resumo: 'Contingência: a fábrica paga o voo até Guarulhos, mas o risco passa na entrega ao transportador, ainda na China.',
    sop: 'Funciona como o CFR do navio, mas vale para o avião: o custo vai até o destino e o risco fica na origem. Só é usado quando o IFA precisa voar porque o navio atrasou demais.' },
  { resumo: 'Contingency: the plant pays the flight to Guarulhos, but the risk passes when the cargo is handed to the carrier, still in China.',
    sop: 'It works like CFR for sea, but for air: the cost goes to the destination and the risk stays at the origin. Used only when the API has to fly because the vessel is far too late.' })
};
export function incotermDaRota(id, lg) {
  const r = ROTA[id];
  if (!r.incoterm) return null;
  const I = INCOTERMS[r.incoterm], x = TXT_INCOTERM[r.incoterm][lg];
  return { codigo: r.incoterm, grupo: I.grupo, nome: I.nome, local: r.localIncoterm[lg], custo: I.custo, risco: I.risco, seguro: I.seguro, soMar: I.soMar,
    paradas: PARADAS[r.modal === 'navio' ? 'navio' : 'aviao'][lg], resumo: x.resumo, sop: x.sop };
}
// onde o risco passa, como fração da curva da rota (0 = fábrica, 1 = descarregado)
export const U_PARADA = [0, 0.04, 0.08, 0.12, 0.96, 1];
export const INCOTERMS_DEF = INCOTERMS;

// ---------- documentos de cada trecho ----------
const EMITE = { pt: { vendedor: 'Fábrica do grupo', comprador: 'Meridara Brasil', transportador: 'Transportador', anvisa: 'Anvisa', cliente: 'Hospital' },
  en: { vendedor: 'Group plant', comprador: 'Meridara Brazil', transportador: 'Carrier', anvisa: 'Anvisa', cliente: 'Hospital' } };
const docTxt = (id, lg) => ({ id, nome: DOCUMENTOS[id].nome[lg], oque: DOCUMENTOS[id].oque[lg], emite: DOCUMENTOS[id].emite, quem: EMITE[lg][DOCUMENTOS[id].emite] });
export const documentosDaRota = (id, lg) => idsDocs(id).map(d => docTxt(d, lg));
export const documentosConsignacao = lg => DOCS_CONSIGNACAO.map(d => docTxt(d, lg));

// ---------- onde cada publicação e cada projeto do site aparece no mapa ----------
const NOME_TIPO_ROTA = { pt: { importacao: 'Rota de importação', transferencia: 'Transferência entre CDs', cabotagem: 'Cabotagem', abastecimento: 'Abastecimento da fábrica', emergencia: 'Envio de emergência' },
  en: { importacao: 'Import route', transferencia: 'Transfer between DCs', cabotagem: 'Coastal shipping', abastecimento: 'Plant supply', emergencia: 'Emergency shipment' } };
export function ondeNoMapa(lg) {
  const mapa = new Map(Object.values(L).filter(l => l.tipo !== 'trajetoria').map(l => [l.u, { link: l, lugares: [] }]));
  const add = (l, x) => { const e = mapa.get(l.u); if (e && !e.lugares.some(y => y.tipo === x.tipo && y.id === x.id)) e.lugares.push(x); };
  Object.entries(LINKS_ROTA).forEach(([tipo, ls]) => {
    const r = ROTAS.find(x => x.ativa && tipoDaRota(x.id) === tipo);
    if (r) ls.forEach(l => add(l, { nivel: nivelDaRota(r.id), tipo: 'rota', id: r.id, nome: NOME_TIPO_ROTA[lg][tipo] }));
  });
  Object.entries(LINKS_LOCAL).forEach(([tipo, ls]) => {
    const loc = LOCAIS.find(x => x.tipo === tipo);
    ls.forEach(l => add(l, { nivel: nivelDoLocal(loc.id), tipo: 'local', id: loc.id, nome: ROTULOS[lg][tipo] }));
  });
  ETAPAS.forEach(e => e.links.forEach(l => add(l, { nivel: 'planta', tipo: 'etapa', id: e.id, nome: e.txt[lg].nome })));
  const ord = { mundo: 0, brasil: 1, planta: 2 };
  return [...mapa.values()].map(e => ({ ...e, lugares: e.lugares.sort((a, b) => ord[a.nivel] - ord[b.nivel]) }));
}

// o que vem em cada rota: SKU (ou o IFA), BU e valor por mês
export function cargasDaRota(id, lg) {
  return ROTA[id].cargas.map(c => ({ id: c, bu: buDe(c), nome: c === 'IFA' ? MATERIAIS[0].nome[lg] : SKU[c].nome[lg], valor: valorMes(c) }));
}
export const transitoDaRota = id => { const r = ROTA[id]; return soma(r.cargas, valorMes) * r.transito / 30; };
// itens do CD abaixo do mínimo de cobertura, do pior para o melhor
export function itensAbaixo(cd, bu = 'todas', lg = 'pt') {
  return ESTOQUES.filter(x => x.local === cd && x.cobertura < SKU[x.sku].min && (bu === 'todas' || SKU[x.sku].bu === bu))
    .sort((a, b) => a.cobertura / SKU[a.sku].min - b.cobertura / SKU[b.sku].min)
    .map(x => ({ sku: x.sku, bu: SKU[x.sku].bu, nome: SKU[x.sku].nome[lg], cobertura: x.cobertura, min: SKU[x.sku].min, max: SKU[x.sku].max }));
}
export function consignadoDoHospital(id, lg = 'pt') {
  return CONSIGNADO.filter(x => x.local === id).map(x => ({ ...x, nome: SKU[x.sku].nome[lg], status: x.cobertura < 30 ? 'critico' : x.vence90d > 0 ? 'atencao' : 'ok' }));
}
export const canalDoCliente = id => CANAL.find(x => x.local === id);

// ---------- alertas: a fábrica, a rede e as fábricas do grupo juntas, críticos primeiro ----------
export function alertasMapa(lg) {
  const lista = alertas(lg).map(a => ({ nivel: 'planta', tipo: 'etapa', id: a.etapa, status: a.status, texto: a.texto }));
  for (const a of alertasRede(lg)) lista.push(a.rota ? { nivel: nivelDaRota(a.rota), tipo: 'rota', id: a.rota, status: a.status, texto: a.texto } : { nivel: nivelDoLocal(a.local), tipo: 'local', id: a.local, status: a.status, texto: a.texto });
  for (const f of FABRICAS_GRUPO) {
    const k = lerKpi('aderencia-grupo', { locais: [f] });
    if (k.status !== 'ok') lista.push({ nivel: 'mundo', tipo: 'local', id: f, status: k.status, texto: LOC[f].nome[lg] + ': ' + (lg === 'en' ? 'adherence ' : 'aderência ') + valorTexto(k, lg) + ' (' + alvoTexto(k, lg) + ')' });
  }
  const ord = { mundo: 0, brasil: 1, planta: 2 };
  return lista.sort((a, b) => (PESO_ST[a.status] - PESO_ST[b.status]) || (ord[a.nivel] - ord[b.nivel]));
}

// ---------- textos da interface dos níveis ----------
export const UI_REDE = {
  pt: {
    niveis: { mundo: 'Mundo', brasil: 'Brasil', planta: 'Planta' }, nivelAria: 'Nível do mapa', buAria: 'Filtrar por BU', todas: 'Todas',
    nivelTitulo: { mundo: 'Mundo: as fábricas do grupo e as rotas até o Brasil', brasil: 'Brasil: portos, CDs, clientes e consignação', planta: 'Planta: a fábrica de Anápolis e o ciclo de IBP' },
    nivelKicker: { mundo: 'Nível mundo', brasil: 'Nível Brasil', planta: 'Nível planta' },
    entrar: 'entrar', entrarBrasil: 'Entrar no Brasil', entrarFabrica: 'Entrar na fábrica', hubBrasil: 'Brasil', hubLinha: 'portos, CDs e clientes · entrar',
    modos: { status: 'Status', cobertura: 'Cobertura', otif: 'OTIF', ocupacao: 'Ocupação' },
    legenda: { semAtraso: 'Sem atraso', atraso: 'Até 3 dias de atraso', atrasoForte: 'Mais de 3 dias', navio: 'Navio', aviao: 'Avião', caminhao: 'Caminhão', cabotagem: 'Cabotagem', foraBu: 'Fora da BU' },
    grupos: { fabricasGrupo: 'Fábricas do grupo', rotas: 'Rotas de importação', chegada: 'Chegada', entrada: 'Portos e aeroportos', fabrica: 'Fábrica', cds: 'CDs', hospitais: 'Hospitais com consignação' },
    kpiCurto: { 'aderencia-grupo': 'Aderência do grupo', 'atraso-chegada': 'Atraso médio', 'lead-time': 'Lead time', 'custo-landed': 'Custo landed', 'estoque-transito': 'Em trânsito', 'frete-internacional': 'Frete no mês',
      'otif-cd': 'OTIF dos CDs', 'cobertura-cd': 'Cobertura', 'ocupacao-cd': 'Ocupação dos CDs', 'risco-ruptura': 'Abaixo do mínimo', 'consignado-valor': 'Consignado', 'consignado-vencimento': 'Vence em 90 dias',
      'frete-caixa': 'Frete por caixa', 'consignado-giro': 'Giro da consignação', 'consignado-menor': 'Kit com menos uso', 'sell-in': 'Sell-in', 'sell-out': 'Sell-out', 'sellin-sellout': 'Sell-in ÷ sell-out',
      chegadas: 'Rotas chegando', 'atraso-max': 'Maior atraso', 'valor-chegando': 'Valor por mês', blister: 'Ocupação do blister' },
    oQueMuda: 'O que muda no S&OP', bus: 'BUs atendidas', rotas: 'Rotas que passam aqui', cargas: 'O que vem nesta rota', consignado: 'Kits no hospital', abaixoMin: 'Itens abaixo do mínimo', nenhumAbaixo: 'Nenhum item abaixo do mínimo.',
    cobBu: 'Por BU', erp: 'No ERP (transação)', ibp: 'No SAP IBP', canal: 'Sell-in e sell-out em dezembro', rotaKicker: 'Rota', localKicker: 'Local',
    transito: 'Trânsito', leadTime: 'Lead time', atraso: 'Atraso', freteMes: 'Frete no mês', distancia: 'Distância', emTransito: 'Em trânsito agora', valorMes: 'Valor por mês',
    qtd: 'un.', usoDias: 'dias de uso', vence: 'vencem em 90 d', naoSeAplica: 'não se aplica',
    semImportacao: 'A Consumo é toda feita na fábrica de Anápolis: nada vem de fora.', semConsignacao: 'Só a MedTech tem estoque consignado nos hospitais.', semFabrica: 'A MedTech não usa a fábrica local: tudo vem das fábricas do grupo.',
    dono: 'Dono', decisao: 'Decisão', verNoMapa: 'Ver no mapa', classe: { kpi: 'KPI', indicador: 'Indicador', metrica: 'Métrica' },
    faixaPorBu: 'faixa por BU', faixa: 'faixa', a: 'a', meta: 'meta', teto: 'teto', metaAte: 'meta até',
    aderenciaCurta: 'aderência', ocupadoCurto: 'ocupado', razaoCurta: 'sell-in ÷ sell-out', contingencia: 'contingência', porMes: '/mês', diasCurto: 'd', diasAtraso: 'dias de atraso', semAtraso: 'no prazo',
    fabricaCurta: 'Fábrica Anápolis', blister: 'blister',
    tituloCenarios: 'E se? Cenários da rede em dezembro', cenAcao: 'Ação', cenOtif: 'OTIF projetado', cenCusto: 'Custo extra no mês', cenRisco: 'Receita em risco no mês', cenAtual: 'Plano atual', cenReset: 'Voltar ao plano atual',
    cenCob: { IFA: 'Cobertura do IFA na fábrica', 'cd-norte': 'Cobertura do CD Norte', 'MED-02': 'Kits de joelho no hospital', sku: 'Cobertura do analgésico' },
    cenNivel: 'O mapa mostra este cenário no nível', alertasNivel: { mundo: 'Mundo', brasil: 'Brasil', planta: 'Fábrica' },
    botNivel: { mundo: 'Clique no Brasil para entrar.', brasil: 'Clique na fábrica de Anápolis para entrar.', planta: 'Esta é a fábrica por dentro.' },
    anuncio: 'Nível', stKpi: { ok: 'Na meta', atencao: 'Atenção', critico: 'Crítico' },
    modosMundo: { status: 'Status', modal: 'Avião x navio', incoterm: 'Incoterm' },
    legModal: { aviao: 'Avião: caro por kg, urgente ou refrigerado', navio: 'Navio: volume e pouco valor por kg' },
    legIncoterm: { F: 'Grupo F: o comprador paga o frete principal', C: 'Grupo C: o vendedor paga o frete, o risco passa na origem', D: 'Grupo D: o vendedor leva até o destino', bandeira: 'Onde o risco passa' },
    porqueModal: { aviao: 'Por que avião', navio: 'Por que navio' }, valorKg: 'Valor por kg', pesoMes: 'Peso no mês', freteSobre: 'frete =', freteValor: 'Frete sobre o valor',
    incoterm: 'Incoterm', incFrete: 'Frete', incRisco: 'Risco', incVendedor: 'Vendedor', incComprador: 'Comprador', riscoPassa: 'risco passa:', custoAte: 'O vendedor paga o transporte até', riscoEm: 'O risco passa para o comprador em',
    seguroC: 'O vendedor contrata o seguro mínimo (cláusula C).', seguroNao: 'Ninguém é obrigado a contratar seguro: quem fica com o risco decide.', soMar: 'Termo só para navio.',
    incSap: 'No SAP, o Incoterm e o local ficam no cabeçalho do pedido de compra (ME21N, aba Remessa/fatura) e vêm do cadastro de compras do fornecedor no BP.',
    trocaTitulo: { navio: 'E se viesse de navio?', aviao: 'E se viesse de avião?' }, trocaFreteMes: 'Frete no mês', trocaViagem: 'Viagem', trocaParado: 'Dinheiro parado em trânsito', trocaFreteValor: 'Frete sobre o valor',
    trocaFrio: 'A vacina iria em contêiner refrigerado por semanas: qualquer falha de temperatura perde o lote inteiro, e o estoque de segurança teria que cobrir a viagem mais longa.',
    trocaConsig: 'Os kits ficam consignados nos hospitais: com semanas a mais de viagem, a rede precisaria de muito mais kits parados para não desmarcar cirurgia.',
    trocaNavio: 'O frete cai, mas o lead time sobe e o estoque de segurança tem que cobrir a viagem mais longa.',
    trocaAviao: 'O frete por quilo sobe muitas vezes. Só compensa como contingência, quando a falta custa mais que o voo.',
    documentos: 'Documentos do trecho', docsConsig: 'Documentos da consignação', emite: 'Quem emite',
    portfolio: 'Portfólio', tituloPortfolio: 'Onde cada publicação e cada projeto aparece no mapa', portfolioIntro: 'O mapa junta tudo o que está no site. Clique num lugar para ir até ele no mapa, ou no título para abrir o texto.',
    publicacoes: 'Publicações', projetos: 'Projetos'
  },
  en: {
    niveis: { mundo: 'World', brasil: 'Brazil', planta: 'Plant' }, nivelAria: 'Map level', buAria: 'Filter by BU', todas: 'All',
    nivelTitulo: { mundo: 'World: the group plants and the routes to Brazil', brasil: 'Brazil: ports, DCs, customers and consignment', planta: 'Plant: the Anápolis plant and the IBP cycle' },
    nivelKicker: { mundo: 'World level', brasil: 'Brazil level', planta: 'Plant level' },
    entrar: 'go in', entrarBrasil: 'Go into Brazil', entrarFabrica: 'Go into the plant', hubBrasil: 'Brazil', hubLinha: 'ports, DCs and customers · go in',
    modos: { status: 'Status', cobertura: 'Cover', otif: 'OTIF', ocupacao: 'Space' },
    legenda: { semAtraso: 'No delay', atraso: 'Up to 3 days late', atrasoForte: 'Over 3 days', navio: 'Vessel', aviao: 'Air', caminhao: 'Truck', cabotagem: 'Coastal', foraBu: 'Outside the BU' },
    grupos: { fabricasGrupo: 'Group plants', rotas: 'Import routes', chegada: 'Arrival', entrada: 'Ports and airports', fabrica: 'Plant', cds: 'DCs', hospitais: 'Hospitals with consignment' },
    kpiCurto: { 'aderencia-grupo': 'Group adherence', 'atraso-chegada': 'Average delay', 'lead-time': 'Lead time', 'custo-landed': 'Landed cost', 'estoque-transito': 'In transit', 'frete-internacional': 'Freight this month',
      'otif-cd': 'DC OTIF', 'cobertura-cd': 'Cover', 'ocupacao-cd': 'DC space usage', 'risco-ruptura': 'Below minimum', 'consignado-valor': 'Consignment', 'consignado-vencimento': 'Expires in 90 days',
      'frete-caixa': 'Freight per case', 'consignado-giro': 'Consignment turns', 'consignado-menor': 'Lowest-use kit', 'sell-in': 'Sell-in', 'sell-out': 'Sell-out', 'sellin-sellout': 'Sell-in ÷ sell-out',
      chegadas: 'Routes arriving', 'atraso-max': 'Longest delay', 'valor-chegando': 'Value per month', blister: 'Blistering load' },
    oQueMuda: 'What changes in S&OP', bus: 'BUs served', rotas: 'Routes through here', cargas: 'What comes on this route', consignado: 'Kits at the hospital', abaixoMin: 'Items below minimum', nenhumAbaixo: 'No item below minimum.',
    cobBu: 'By BU', erp: 'In the ERP (transaction)', ibp: 'In SAP IBP', canal: 'Sell-in and sell-out in December', rotaKicker: 'Route', localKicker: 'Site',
    transito: 'Transit', leadTime: 'Lead time', atraso: 'Delay', freteMes: 'Freight this month', distancia: 'Distance', emTransito: 'In transit now', valorMes: 'Value per month',
    qtd: 'units', usoDias: 'days of use', vence: 'expire in 90 d', naoSeAplica: 'not applicable',
    semImportacao: 'Consumer is fully made at the Anápolis plant: nothing comes from abroad.', semConsignacao: 'Only MedTech keeps consignment stock at hospitals.', semFabrica: 'MedTech does not use the local plant: everything comes from the group plants.',
    dono: 'Owner', decisao: 'Decision', verNoMapa: 'See on the map', classe: { kpi: 'KPI', indicador: 'Indicator', metrica: 'Metric' },
    faixaPorBu: 'range by BU', faixa: 'range', a: 'to', meta: 'target', teto: 'ceiling', metaAte: 'target up to',
    aderenciaCurta: 'adherence', ocupadoCurto: 'used', razaoCurta: 'sell-in ÷ sell-out', contingencia: 'contingency', porMes: '/month', diasCurto: 'd', diasAtraso: 'days late', semAtraso: 'on time',
    fabricaCurta: 'Anápolis plant', blister: 'blistering',
    tituloCenarios: 'What if? Network scenarios in December', cenAcao: 'Action', cenOtif: 'Projected OTIF', cenCusto: 'Extra cost this month', cenRisco: 'Revenue at risk this month', cenAtual: 'Current plan', cenReset: 'Back to the current plan',
    cenCob: { IFA: 'API cover at the plant', 'cd-norte': 'North DC cover', 'MED-02': 'Knee kits at the hospital', sku: 'Painkiller cover' },
    cenNivel: 'The map shows this scenario at the level', alertasNivel: { mundo: 'World', brasil: 'Brazil', planta: 'Plant' },
    botNivel: { mundo: 'Click Brazil to go in.', brasil: 'Click the Anápolis plant to go in.', planta: 'This is the plant inside.' },
    anuncio: 'Level', stKpi: { ok: 'On target', atencao: 'Attention', critico: 'Critical' },
    modosMundo: { status: 'Status', modal: 'Air x sea', incoterm: 'Incoterm' },
    legModal: { aviao: 'Air: costly per kg, urgent or refrigerated', navio: 'Sea: volume and low value per kg' },
    legIncoterm: { F: 'F group: the buyer pays the main freight', C: 'C group: the seller pays freight, risk passes at origin', D: 'D group: the seller delivers to destination', bandeira: 'Where the risk passes' },
    porqueModal: { aviao: 'Why air', navio: 'Why sea' }, valorKg: 'Value per kg', pesoMes: 'Weight this month', freteSobre: 'freight =', freteValor: 'Freight over value',
    incoterm: 'Incoterm', incFrete: 'Freight', incRisco: 'Risk', incVendedor: 'Seller', incComprador: 'Buyer', riscoPassa: 'risk passes:', custoAte: 'The seller pays transport up to', riscoEm: 'The risk passes to the buyer at',
    seguroC: 'The seller buys the minimum insurance (clause C).', seguroNao: 'Nobody is required to buy insurance: whoever holds the risk decides.', soMar: 'Sea-only term.',
    incSap: 'In SAP, the Incoterm and its place sit in the purchase order header (ME21N, Delivery/Invoice tab) and come from the supplier purchasing data in the BP.',
    trocaTitulo: { navio: 'What if it came by sea?', aviao: 'What if it came by air?' }, trocaFreteMes: 'Freight this month', trocaViagem: 'Voyage', trocaParado: 'Money sitting in transit', trocaFreteValor: 'Freight over value',
    trocaFrio: 'The vaccine would travel for weeks in a reefer container: any temperature failure loses the whole batch, and safety stock would have to cover the longer voyage.',
    trocaConsig: 'The kits sit on consignment in hospitals: with weeks more at sea, the network would need far more idle kits to avoid cancelling surgeries.',
    trocaNavio: 'Freight drops, but lead time goes up and safety stock has to cover the longer voyage.',
    trocaAviao: 'Freight per kilo goes up many times. It only pays off as a contingency, when the shortage costs more than the flight.',
    documentos: 'Documents on this leg', docsConsig: 'Consignment documents', emite: 'Issued by',
    portfolio: 'Portfolio', tituloPortfolio: 'Where each post and each project shows up on the map', portfolioIntro: 'The map brings together everything on the site. Click a place to fly to it, or the title to open the text.',
    publicacoes: 'Posts', projetos: 'Projects'
  }
};
export const nomeRegiao = (r, lg) => REGIOES[r][lg];
