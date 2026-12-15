// Confere os dados do mapa 3D do S&OP e IBP (assets/js/pcp-dados.js e pcp-rede.js) e os CSVs do Power BI.
// Rodar com: node scripts/testar_mapa_pcp.mjs
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { EMPRESA, ETAPAS, LINHAS, LINHA_GARGALO, SKUS, SKU_FOCO, PRECO_CAIXA, TOUR, KPIS_TOPO, UI, statusKpi, statusEtapa, acharKpi, HIST, DEF_KPI, simular, CENARIO_BASE, alertas, IBP } from '../assets/js/pcp-dados.js';
import { BUS, LOCAIS, ROTAS, SKUS_REDE, MATERIAIS, ESTOQUES, CONSIGNADO, CANAL, ORCAMENTO, KPI_DEF, KPI_MENSAL, CENARIOS_REDE, simularRede, cobertura, financeiro, alertasRede, ROTULOS } from '../assets/js/pcp-rede.js';
import { gerarCsvs, PASTA } from './gerar_csv_mapa.mjs';
import * as RM from '../assets/js/pcp-rede-mapa.js';
import * as PL from '../assets/js/pcp-planta.js';

let falhas = 0, ok = 0;
const checar = (cond, msg) => { if (cond) ok++; else { falhas++; console.error('FALHOU: ' + msg); } };
const perto = (a, b, tol) => Math.abs(a - b) <= tol;
const STATUS = ['ok', 'atencao', 'critico'];

// 1. Regra de status
checar(statusKpi({ valor: 78, meta: 80, sentido: 'maior', tol: 5 }) === 'atencao', 'acurácia 78 com meta 80 é atenção');
checar(statusKpi({ valor: 70, meta: 80, sentido: 'maior', tol: 5 }) === 'critico', 'acurácia 70 com meta 80 é crítico');
checar(statusKpi({ valor: 82, meta: 80, sentido: 'maior', tol: 5 }) === 'ok', 'acurácia 82 com meta 80 é ok');
checar(statusKpi({ valor: 96, meta: 85, sentido: 'menor', tol: 5 }) === 'critico', 'ocupação 96 com teto 85 é crítico');
checar(statusKpi({ valor: 88, meta: 85, sentido: 'menor', tol: 5 }) === 'atencao', 'ocupação 88 com teto 85 é atenção');
checar(statusKpi({ valor: 78, meta: 85, sentido: 'menor', tol: 5 }) === 'ok', 'ocupação 78 com teto 85 é ok');
checar(statusKpi({ valor: 22, min: 15, max: 30, sentido: 'faixa', tol: 5 }) === 'ok', 'cobertura 22 na faixa 15 a 30 é ok');
checar(statusKpi({ valor: 12, min: 15, max: 30, sentido: 'faixa', tol: 5 }) === 'atencao', 'cobertura 12 na faixa 15 a 30 é atenção');
checar(statusKpi({ valor: 6, min: 15, max: 30, sentido: 'faixa', tol: 5 }) === 'critico', 'cobertura 6 na faixa 15 a 30 é crítico');
checar(statusKpi({ valor: 41, min: 15, max: 30, sentido: 'faixa', tol: 5 }) === 'critico', 'cobertura 41 na faixa 15 a 30 é crítico');

// 2. Etapas completas e iguais nas duas línguas
const NIVEIS = ['ibp', 'tatico', 'operacional', 'execucao', 'indicadores'];
const ids = new Set();
checar(ETAPAS.length >= 10, 'pelo menos 10 etapas');
for (const e of ETAPAS) {
  checar(!ids.has(e.id), 'id repetido: ' + e.id); ids.add(e.id);
  checar(NIVEIS.includes(e.nivel), e.id + ': nível válido');
  checar(typeof e.zona === 'string' && e.zona, e.id + ': tem zona');
  checar(Array.isArray(e.sap) && e.sap.length > 0, e.id + ': tem transação SAP');
  checar(Array.isArray(e.kpis) && e.kpis.length > 0, e.id + ': tem KPI');
  for (const k of e.kpis) {
    checar(['maior', 'menor', 'faixa'].includes(k.sentido), e.id + '.' + k.id + ': sentido válido');
    checar(typeof k.valor === 'number', e.id + '.' + k.id + ': valor numérico');
    checar(STATUS.includes(statusKpi(k)), e.id + '.' + k.id + ': status calculável');
  }
  for (const lg of ['pt', 'en']) {
    const t = e.txt[lg];
    checar(!!t, e.id + ': texto em ' + lg);
    if (!t) continue;
    for (const campo of ['nome', 'curto', 'horizonte', 'frequencia', 'oque']) checar(typeof t[campo] === 'string' && t[campo].length > 0, e.id + '.' + lg + ': ' + campo);
    checar(Array.isArray(t.entradas) && t.entradas.length >= 2, e.id + '.' + lg + ': entradas');
    checar(Array.isArray(t.saidas) && t.saidas.length >= 1, e.id + '.' + lg + ': saídas');
    for (const k of e.kpis) checar(typeof t.kpi[k.id] === 'string', e.id + '.' + lg + ': nome do KPI ' + k.id);
  }
  checar(e.txt.pt.entradas.length === e.txt.en.entradas.length, e.id + ': mesmas entradas em PT e EN');
  checar(e.txt.pt.saidas.length === e.txt.en.saidas.length, e.id + ': mesmas saídas em PT e EN');
  checar(STATUS.includes(statusEtapa(e)), e.id + ': status da etapa');
  checar(typeof UI.pt.kc[e.id] === 'string' && typeof UI.en.kc[e.id] === 'string', e.id + ': rótulo curto do KPI na etiqueta, PT e EN');
}
for (const id of ['portfolio', 'demanda', 'suprimentos', 'reconciliacao', 'executiva', 'mps', 'mrp', 'capacidade', 'programacao', 'producao', 'estoque', 'expedicao', 'indicadores']) checar(ids.has(id), 'etapa pedida existe: ' + id);
checar(!ids.has('sop'), 'a etapa única de S&OP virou as 5 reuniões do ciclo de IBP');

// 2b. Ciclo de IBP: 5 reuniões, em ordem, no andar de cima
checar(JSON.stringify(IBP) === JSON.stringify(['portfolio', 'demanda', 'suprimentos', 'reconciliacao', 'executiva']), 'ciclo de IBP com as 5 reuniões em ordem');
for (const id of IBP) { const e = ETAPAS.find(x => x.id === id); checar(e && e.nivel === 'ibp', id + ': nível ibp'); checar(e && e.txt.pt.semana && e.txt.en.semana, id + ': semana do ciclo em PT e EN'); }
checar(ETAPAS.map(e => e.ordem).join() === ETAPAS.map((e, i) => i + 1).join(), 'ordem das etapas de 1 a N, sem buraco');

// 2c. SAP na nuvem e links para o portfólio
for (const e of ETAPAS) {
  checar(Array.isArray(e.nuvem) && e.nuvem.length >= 1 && e.nuvem.every(n => n.app && n.pt && n.en && ['IBP', 'S/4HANA Cloud', 'SAC'].includes(n.produto)), e.id + ': app do SAP na nuvem com produto, nome e explicação');
  checar(Array.isArray(e.links) && e.links.length >= 1, e.id + ': pelo menos um link para o portfólio');
  for (const l of e.links || []) {
    checar(/^(\.\.\/index\.html#trajetoria|(projetos|publicacoes)\/[a-z0-9-]+\.html)$/.test(l.u), e.id + ': link no formato do site: ' + l.u);
    checar(['projeto', 'publicacao', 'trajetoria'].includes(l.tipo) && l.pt && l.en, e.id + ': link com tipo e texto PT/EN');
    if (!l.u.startsWith('..')) checar(existsSync(new URL('../' + l.u, import.meta.url)), e.id + ': página do link existe: ' + l.u);
  }
}

// 2d. Histórico e definição dos KPIs do topo (KPI tem meta, dono e decisão)
for (const ref of KPIS_TOPO) {
  const h = HIST[ref], a = acharKpi(ref);
  checar(Array.isArray(h) && h.length === 12 && h.every(v => typeof v === 'number'), ref + ': 12 meses de histórico');
  checar(a && h && h[11] === a.kpi.valor, ref + ': dezembro do histórico igual ao valor atual');
  const d = DEF_KPI[ref];
  checar(d && d.pt && d.en && d.pt.formula && d.en.formula && d.pt.oque && d.en.oque && d.chave && IBP.includes(d.reuniao), ref + ': definição, fórmula, key figure e reunião do IBP');
  checar(d && d.pt.dono && d.en.dono && d.pt.decisao && d.en.decisao, ref + ': KPI tem dono e decisão em PT e EN');
}

// 2e. Cenários "E se?" da linha gargalo
const base = simular(CENARIO_BASE);
checar(Math.round(base.ocupacaoGargalo) === 96, 'cenário base: gargalo a 96% (veio ' + base.ocupacaoGargalo + ')');
checar(Math.round(base.coberturaFoco) === 19, 'cenário base: analgésico com 19 dias depois do plano');
checar(perto(base.otif, 93.5, 0.15), 'cenário base: OTIF 93,5 (veio ' + base.otif + ')');
checar(base.atendimento === 1 && base.custoExtra === 0 && base.receitaRisco === 0, 'cenário base: atende tudo, sem custo extra');
const sab = simular({ ...CENARIO_BASE, sabado: true });
checar(sab.ocupacaoGargalo < 85 && sab.otif >= 95 && sab.custoExtra > 0, 'sábado no gargalo: ocupação abaixo do teto, OTIF na meta e custo extra');
const pico = simular({ ...CENARIO_BASE, demanda: 20 });
checar(pico.ocupacaoGargalo > 100 && pico.atendimento < 1 && pico.receitaRisco > 0 && pico.otif < base.otif, 'demanda +20%: não cabe, receita em risco e OTIF pior');
const atraso = simular({ ...CENARIO_BASE, atrasoIfa: 5 });
checar(atraso.ocupacaoGargalo > base.ocupacaoGargalo && atraso.otif < base.otif, 'IFA 5 dias atrasado: ocupação sobe e OTIF cai');
checar(STATUS.includes(base.status.ocupacaoGargalo) && STATUS.includes(sab.status.otif), 'cenário devolve status de cada resultado');

// 2f. Alertas no estilo Control Tower
const al = alertas('pt');
checar(al.length >= 5, 'pelo menos 5 alertas com os dados atuais');
checar(al.every(a => ETAPAS.some(e => e.id === a.etapa) && ['atencao', 'critico'].includes(a.status) && a.texto), 'alerta aponta para etapa, tem status e texto');
checar(al[0].status === 'critico', 'alertas críticos vêm primeiro');
checar(al.some(a => /gargalo/i.test(a.texto)) && al.some(a => /Antiácido/.test(a.texto)), 'alerta do gargalo e do antiácido abaixo da faixa');
checar(alertas('en').length === al.length, 'mesmos alertas em inglês');

// 3. Referências cruzadas
for (const ref of KPIS_TOPO) checar(!!acharKpi(ref), 'KPI do topo existe: ' + ref);
for (const l of ['pt', 'en']) checar(Array.isArray(UI[l].topo) && UI[l].topo.length === KPIS_TOPO.length, 'rótulos curtos da faixa do topo em ' + l);
checar(TOUR.length >= 6, 'tour com pelo menos 6 passos');
for (const p of TOUR) {
  checar(ids.has(p.etapa), 'passo do tour aponta para etapa existente: ' + p.etapa);
  checar(!!(p.txt.pt && p.txt.en), 'passo do tour em PT e EN: ' + p.etapa);
}
checar(['L1', 'L2', 'L3'].every(l => typeof LINHAS[l].ocupacao === 'number'), 'ocupação das 3 linhas');
checar(LINHA_GARGALO in LINHAS && Object.values(LINHAS).every(l => l.ocupacao <= LINHAS[LINHA_GARGALO].ocupacao), 'a linha gargalo é a mais ocupada');
checar(SKUS.length >= 6 && SKUS.every(s => s.cobertura > 0 && s.min < s.max), 'SKUs com cobertura e faixa');
checar(Object.keys(UI.pt).sort().join() === Object.keys(UI.en).sort().join(), 'mesmas chaves de interface em PT e EN');
checar(typeof EMPRESA === 'string' && EMPRESA.length > 3 && UI.pt.tut[0].includes(EMPRESA) && UI.en.tut[0].includes(EMPRESA), 'o tutorial apresenta a empresa pelo nome, nas duas línguas');

// 4. A rede: BUs, locais e rotas
const unicos = (lista, nome) => checar(new Set(lista.map(x => x.id)).size === lista.length, nome + ': ids sem repetição');
const bilingue = (o, nome) => checar(o && o.pt && o.en, nome + ': texto em PT e EN');
checar(BUS.map(b => b.id).join() === 'farma,medtech,consumo', '3 BUs: farma, medtech e consumo');
BUS.forEach(b => { bilingue(b.nome, b.id); bilingue(b.resumo, b.id + '.resumo'); });

const LOC = Object.fromEntries(LOCAIS.map(l => [l.id, l]));
unicos(LOCAIS, 'locais');
const TIPOS = ['fabrica-exterior', 'porto', 'aeroporto', 'fabrica', 'cd-nacional', 'cd-regional', 'distribuidor', 'rede', 'hospital'];
for (const l of LOCAIS) {
  checar(TIPOS.includes(l.tipo), l.id + ': tipo válido');
  checar(Math.abs(l.lat) <= 90 && Math.abs(l.lon) <= 180 && !(l.lat === 0 && l.lon === 0), l.id + ': latitude e longitude');
  checar(l.cidade && l.pais, l.id + ': cidade e país');
  bilingue(l.nome, l.id);
  if (l.pais === 'BR') checar(l.lat > -34 && l.lat < 6 && l.lon > -74 && l.lon < -34 && l.regiao, l.id + ': dentro do Brasil e com região');
  if (['distribuidor', 'rede', 'hospital'].includes(l.tipo)) checar(LOC[l.cd] && LOC[l.cd].tipo.startsWith('cd-'), l.id + ': atendido por um CD');
}
const doTipo = t => LOCAIS.filter(l => l.tipo === t);
checar(doTipo('fabrica-exterior').length === 3 && new Set(doTipo('fabrica-exterior').map(l => l.continente)).size === 3, '3 fábricas do grupo, em 3 continentes');
checar(doTipo('fabrica').length === 1 && doTipo('cd-nacional').length === 1, 'uma fábrica local e um CD nacional');
checar(doTipo('cd-regional').map(l => l.regiao).sort().join() === 'CO,N,NE,S', 'CDs regionais no Sul, Nordeste, Centro-Oeste e Norte');
checar(doTipo('porto').length >= 3 && doTipo('aeroporto').length >= 2, 'portos e aeroportos');
checar(doTipo('distribuidor').length >= 3 && doTipo('rede').length >= 3 && doTipo('hospital').length >= 6, 'distribuidores, redes e hospitais');

const haversine = (a, b) => {
  const r = x => x * Math.PI / 180, s = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
};
const ROTA = Object.fromEntries(ROTAS.map(r => [r.id, r]));
unicos(ROTAS, 'rotas');
for (const r of ROTAS) {
  const a = LOC[r.de], b = LOC[r.para];
  checar(a && b, r.id + ': origem e destino existem');
  if (!a || !b) continue;
  checar(['navio', 'aviao', 'rodoviario', 'cabotagem'].includes(r.modal), r.id + ': modal válido');
  checar(r.transito >= 1 && r.transito <= r.lead && r.atraso >= 0 && r.freteMes >= 0, r.id + ': trânsito, lead time, atraso e frete');
  checar(typeof r.ativa === 'boolean', r.id + ': ativa ou de emergência');
  const gc = haversine(a, b);
  checar(r.distKm >= gc * 0.95 && r.distKm <= Math.max(gc * 2.5, gc + 60), r.id + ': distância coerente com o mapa (' + r.distKm + ' km contra ' + Math.round(gc) + ' em linha reta)');
  if (a.tipo === 'fabrica-exterior') checar(b.pais === 'BR' && b.tipo === (r.modal === 'navio' ? 'porto' : 'aeroporto'), r.id + ': navio chega em porto e avião em aeroporto');
}
checar(doTipo('fabrica-exterior').every(f => ROTAS.some(r => r.de === f.id && r.ativa)), 'toda fábrica do grupo tem rota ativa até o Brasil');
checar(ROTAS.some(r => r.modal === 'cabotagem' && r.ativa), 'o Norte é abastecido por cabotagem');

// 5. SKUs, estoques e consignação
const SKU = Object.fromEntries(SKUS_REDE.map(s => [s.id, s]));
unicos(SKUS_REDE, 'SKUs');
for (const s of SKUS_REDE) {
  checar(BUS.some(b => b.id === s.bu), s.id + ': BU');
  checar(s.origem === 'br' || LOC[s.origem]?.tipo === 'fabrica-exterior', s.id + ': origem');
  checar(s.preco > s.custo && s.custo > 0 && s.demandaMes > 0 && s.min < s.max, s.id + ': preço, custo, demanda e faixa');
  checar(!s.consignado || s.bu === 'medtech', s.id + ': consignação só na MedTech');
  bilingue(s.nome, s.id);
  if (s.origem !== 'br') {
    const rs = ROTAS.filter(r => r.ativa && r.cargas?.includes(s.id));
    checar(rs.length === 1 && rs[0].de === s.origem, s.id + ': importado chega por uma rota ativa da fábrica de origem');
  }
}
BUS.forEach(b => checar(SKUS_REDE.filter(s => s.bu === b.id).length >= 4, b.id + ': pelo menos 4 SKUs'));
checar(MATERIAIS.length >= 1 && ROTAS.filter(r => r.ativa && r.cargas?.includes('IFA')).length === 1, 'o IFA do grupo tem uma rota ativa');

const CDS = LOCAIS.filter(l => l.tipo.startsWith('cd-'));
checar(ESTOQUES.length === CDS.length * SKUS_REDE.length, 'estoque de todo SKU em todo CD');
for (const x of ESTOQUES) {
  const chave = x.local + '/' + x.sku;
  checar(SKU[x.sku] && LOC[x.local], chave + ': SKU e CD existem');
  checar(Number.isInteger(x.quantidade) && x.quantidade >= 0 && x.demandaDia > 0, chave + ': quantidade inteira');
  checar(perto(x.cobertura, x.quantidade / x.demandaDia, 0.06), chave + ': cobertura = quantidade sobre demanda do dia');
  checar(x.valor === x.quantidade * SKU[x.sku].custo && x.vence90d >= 0 && x.vence90d <= x.quantidade, chave + ': valor e itens perto do vencimento');
}
// a demanda das regiões soma a demanda do Brasil
for (const s of SKUS_REDE) checar(perto(ESTOQUES.filter(x => x.sku === s.id).reduce((t, x) => t + x.demandaDia, 0) * 30, s.demandaMes, 0.5), s.id + ': regiões somam a demanda do Brasil');

// a fábrica 3D mostra os mesmos números da rede
for (const s of SKUS) {
  const r = SKU[s.id];
  checar(r && r.origem === 'br' && r.min === s.min && r.max === s.max && r.nome.pt === s.pt && r.nome.en === s.en, s.id + ': item da fábrica igual ao catálogo da rede');
  checar(r && Math.round(cobertura({ sku: s.id })) === s.cobertura, s.id + ': cobertura da fábrica = cobertura da rede (' + Math.round(cobertura({ sku: s.id })) + ' x ' + s.cobertura + ')');
}
checar(SKU_FOCO === SKUS_REDE[0].id && SKU[SKU_FOCO].preco === PRECO_CAIXA, 'preço da caixa do item foco igual no plano da linha e no catálogo');
const locais = SKUS_REDE.filter(s => s.origem === 'br').map(s => s.id);
const cobLocal = ESTOQUES.filter(x => locais.includes(x.sku)).reduce((t, x) => [t[0] + x.quantidade, t[1] + x.demandaDia], [0, 0]);
checar(acharKpi('estoque.cobertura').kpi.valor === Math.round(cobLocal[0] / cobLocal[1]), 'KPI de cobertura do armazém bate com o estoque da rede (' + Math.round(cobLocal[0] / cobLocal[1]) + ')');

checar(CONSIGNADO.length === doTipo('hospital').length * SKUS_REDE.filter(s => s.consignado).length, 'consignação de todo item consignado em todo hospital');
for (const c of CONSIGNADO) {
  checar(LOC[c.local]?.tipo === 'hospital' && SKU[c.sku]?.consignado, c.local + '/' + c.sku + ': hospital e item consignado');
  checar(Number.isInteger(c.quantidade) && c.quantidade >= 0 && c.consumoMes > 0 && c.vence90d <= c.quantidade && c.valor === c.quantidade * SKU[c.sku].custo, c.local + '/' + c.sku + ': quantidade, consumo, validade e valor');
}
for (const c of CANAL) checar(['distribuidor', 'rede'].includes(LOC[c.local]?.tipo) && c.sellIn > 0 && c.sellOut > 0, c.local + ': sell-in e sell-out');
checar(CANAL.length === doTipo('distribuidor').length + doTipo('rede').length, 'sell-in e sell-out de todo distribuidor e rede');

// 6. Fechamento em valor por BU, igual ao número da reconciliação
const fin = financeiro();
checar(fin.length === 3 && BUS.every(b => ORCAMENTO[b.id] > 0), 'plano e orçamento das 3 BUs');
const soma = k => fin.reduce((t, x) => t + x[k], 0);
checar(perto((soma('receita') / soma('orcamento') - 1) * 100, acharKpi('reconciliacao.gapOrc').kpi.valor, 0.1), 'gap de receita contra orçamento bate com a reconciliação');
checar(perto((1 - soma('custo') / soma('receita')) * 100, acharKpi('reconciliacao.margem').kpi.valor, 0.5), 'margem bruta bate com a reconciliação');

// 7. Dicionário de métricas, indicadores e KPIs e o histórico de 12 meses
unicos(Object.values(KPI_DEF), 'KPIs');
for (const [id, d] of Object.entries(KPI_DEF)) {
  checar(d.id === id && ['kpi', 'indicador', 'metrica'].includes(d.classe) && ['mundo', 'brasil', 'ibp'].includes(d.nivel), id + ': classe e nível');
  for (const lg of ['pt', 'en']) checar(d[lg]?.nome && d[lg]?.oque && d[lg]?.formula, id + '.' + lg + ': nome, o que é e fórmula');
  if (d.classe === 'kpi') {
    checar(['maior', 'menor', 'faixa'].includes(d.sentido) && (d.sentido === 'faixa' ? d.porBu || d.min < d.max : typeof d.meta === 'number'), id + ': KPI tem meta');
    for (const lg of ['pt', 'en']) checar(d[lg].dono && d[lg].decisao, id + '.' + lg + ': KPI tem dono e decisão');
  }
}
checar(Object.values(KPI_DEF).some(d => d.classe === 'metrica') && Object.values(KPI_DEF).some(d => d.classe === 'indicador'), 'há métricas e indicadores, não só KPIs');
const series = new Map();
for (const r of KPI_MENSAL) {
  const chave = r.kpi + '|' + r.local + '|' + r.bu;
  checar(KPI_DEF[r.kpi] && (r.local === 'rede' || LOC[r.local]) && (r.bu === 'todas' || BUS.some(b => b.id === r.bu)), chave + ': KPI, local e BU');
  checar(Number.isInteger(r.mes) && r.mes >= 1 && r.mes <= 12 && Number.isFinite(r.valor) && r.peso > 0, chave + ': mês, valor e peso');
  if (!series.has(chave)) series.set(chave, new Set());
  series.get(chave).add(r.mes);
}
checar([...series.values()].every(s => s.size === 12) && KPI_MENSAL.length === series.size * 12, 'toda série tem 12 meses, sem repetição');
checar(Object.keys(KPI_DEF).every(id => KPI_MENSAL.some(r => r.kpi === id)), 'todo KPI do dicionário tem histórico');
for (const nivel of ['mundo', 'brasil', 'ibp']) checar(KPI_MENSAL.some(r => KPI_DEF[r.kpi].nivel === nivel), 'histórico no nível ' + nivel);
const ponderado = (kpi, mes) => { const l = KPI_MENSAL.filter(r => r.kpi === kpi && r.mes === mes); return l.reduce((t, r) => t + r.valor * r.peso, 0) / l.reduce((t, r) => t + r.peso, 0); };
checar(perto(ponderado('otif-cd', 12), 93.5, 0.1), 'OTIF dos CDs por BU em dezembro fecha em 93,5 (veio ' + ponderado('otif-cd', 12).toFixed(2) + ')');
HIST['expedicao.otif'].forEach((v, i) => checar(perto(ponderado('otif-cd', i + 1), v, 0.6), 'OTIF dos CDs acompanha o histórico no mês ' + (i + 1)));
for (const [kpi, ref] of [['wmape', 'demanda.wmape'], ['bias', 'demanda.vies'], ['fva', 'demanda.fva']]) {
  checar(perto(ponderado(kpi, 12), HIST[ref][11], 0.4), kpi + ' por BU em dezembro fecha no total (' + ponderado(kpi, 12).toFixed(2) + ')');
  HIST[ref].forEach((v, i) => checar(perto(ponderado(kpi, i + 1), v, 1), kpi + ' por BU acompanha o histórico no mês ' + (i + 1)));
}
// atraso do mês atual no histórico = atraso das rotas
for (const f of doTipo('fabrica-exterior')) {
  const atrasoRotas = Math.max(...ROTAS.filter(r => r.de === f.id && r.ativa).map(r => r.atraso));
  checar(KPI_MENSAL.some(r => r.kpi === 'atraso-chegada' && r.local === f.id && r.mes === 12 && r.valor === atrasoRotas), f.id + ': atraso de dezembro igual ao da rota');
}

// 8. Cenários de rede
checar(CENARIOS_REDE.map(c => c.id).join() === 'navio,greve,pico,capacidade,consignacao', '5 cenários de rede');
const basico = c => Object.fromEntries(c.params.map(p => [p.id, p.base]));
for (const c of CENARIOS_REDE) {
  bilingue(c.nome, c.id); bilingue(c.pergunta, c.id + '.pergunta'); bilingue(c.nota, c.id + '.nota'); bilingue(c.mitigacao, c.id + '.mitigacao');
  c.params.forEach(p => { bilingue(p.nome, c.id + '.' + p.id); checar(p.tipo === 'opcao' ? p.opcoes.includes(p.base) : p.min <= p.base && p.base <= p.max && p.passo > 0, c.id + '.' + p.id + ': base dentro do controle'); });
  checar(c.params.some(p => p.id === c.principal), c.id + ': parâmetro principal');
  for (const mitigar of [false, true]) {
    const r = simularRede(c.id, { ...basico(c), mitigar });
    checar(perto(r.otif, 93.5, 0.15) && r.custoExtra === 0 && r.receitaRisco === 0, c.id + ': no plano atual, OTIF 93,5 sem custo nem risco (mitigar ' + mitigar + ', veio ' + r.otif + ')');
  }
  const p = c.params.find(x => x.id === c.principal);
  let antes = Infinity;
  for (let v = p.base; v <= p.max; v += p.passo) {
    for (const mitigar of [false, true]) {
      const r = simularRede(c.id, { ...basico(c), [p.id]: v, mitigar });
      checar(Number.isFinite(r.otif) && Number.isFinite(r.cobertura) && r.custoExtra >= 0 && r.receitaRisco >= 0 && STATUS.includes(r.status.otif) && STATUS.includes(r.status.cobertura), c.id + ' ' + v + ': resultado completo');
      checar(Object.entries(r.locais).every(([id, s]) => LOC[id] && STATUS.includes(s)) && Object.entries(r.rotas).every(([id, s]) => ROTA[id] && STATUS.includes(s)), c.id + ' ' + v + ': pinta locais e rotas que existem');
    }
    const sem = simularRede(c.id, { ...basico(c), [p.id]: v, mitigar: false }), com = simularRede(c.id, { ...basico(c), [p.id]: v, mitigar: true });
    checar(sem.otif <= antes + 1e-9, c.id + ': piorar o cenário não melhora o OTIF (' + v + ')');
    checar(com.receitaRisco <= sem.receitaRisco && com.otif >= sem.otif, c.id + ': a ação reduz o risco (' + v + ')');
    antes = sem.otif;
  }
}
const rodar = (id, extra) => simularRede(id, { ...basico(CENARIOS_REDE.find(c => c.id === id)), ...extra });
const navio = rodar('navio', { atraso: 30 }), navioAr = rodar('navio', { atraso: 30, mitigar: true });
checar(navio.receitaRisco > 0 && navio.rotas['r-as-mar'] === 'critico' && navio.locais['fabrica-anapolis'] === 'critico', 'navio 30 dias atrasado para a fábrica por falta de IFA');
checar(navioAr.custoExtra > 0 && navioAr.receitaRisco < navio.receitaRisco, 'frete aéreo custa e salva a venda');
const greve = rodar('greve', { dias: 15 }), desvio = rodar('greve', { dias: 15, mitigar: true });
checar(greve.locais['porto-santos'] === 'critico' && greve.locais['cd-norte'] === 'critico' && greve.rotas['d-santos-manaus'] === 'critico', 'greve em Santos para a cabotagem e o Norte');
checar(desvio.custoExtra > 0 && desvio.locais['porto-itajai'] === 'atencao' && desvio.receitaRisco < greve.receitaRisco, 'desvio por Itajaí custa e reduz o risco');
const picoNe = rodar('pico', { aumento: 60 }), transf = rodar('pico', { aumento: 60, mitigar: true });
checar(picoNe.cobertura < rodar('pico', {}).cobertura && picoNe.receitaRisco > 0 && picoNe.locais['cd-nordeste'] === 'critico', 'pico no Nordeste derruba a cobertura');
checar(transf.locais['cd-nacional'] !== 'ok' && transf.custoExtra > 0, 'transferir do CD nacional custa e deixa o nacional apertado');
const cap = rodar('capacidade', { parada: 2 }), capSab = rodar('capacidade', { parada: 2, mitigar: true });
checar(cap.receitaRisco > 0 && cap.locais['fabrica-anapolis'] === 'critico' && capSab.otif > cap.otif && capSab.custoExtra > 0, 'blister parada 2 dias: falta capacidade e o sábado ajuda');
// o dia parado conta uma vez no mês: 1 dia custa pouco, 3 dias doem mas não derrubam a empresa
checar(rodar('capacidade', { parada: 1 }).otif > 92 && rodar('capacidade', { parada: 3 }).otif > 85, 'blister parado: o dia perdido é contado uma vez só');
checar(rodar('navio', { atraso: 14 }).locais['fabrica-anapolis'] === 'critico', 'sem IFA na fábrica: crítico, não só atenção');
const cons = rodar('consignacao', { urgentes: 4 }), voo = rodar('consignacao', { urgentes: 4, mitigar: true });
checar(cons.receitaRisco > 0 && cons.locais['hosp-recife'] === 'critico', 'pedido urgente de joelho no hospital do Recife: cirurgia em risco');
checar(voo.custoExtra > cons.custoExtra && voo.receitaRisco < cons.receitaRisco, 'voo dedicado custa e salva cirurgias');

// 9. Alertas da rede e rótulos
const ar = alertasRede('pt');
checar(ar.length >= 6 && ar[0].status === 'critico', 'alertas da rede, críticos primeiro');
checar(ar.every(a => (LOC[a.local] || ROTA[a.rota]) && ['atencao', 'critico'].includes(a.status) && a.texto), 'alerta aponta para um local ou rota');
checar(ar.some(a => a.local === 'hosp-recife') && ar.some(a => a.local === 'hosp-manaus') && ar.some(a => a.rota === 'r-eu-mar'), 'alertas da consignação e do navio atrasado');
checar(alertasRede('en').length === ar.length, 'mesmos alertas da rede em inglês');
checar(Object.keys(ROTULOS.pt).sort().join() === Object.keys(ROTULOS.en).sort().join(), 'mesmos rótulos da rede em PT e EN');

// 10. CSVs do Power BI: iguais aos dados e com chaves que se encontram
const csvs = gerarCsvs();
const NOMES = ['locais.csv', 'rotas.csv', 'incoterms.csv', 'documentos.csv', 'rotas_documentos.csv', 'bus.csv', 'skus.csv', 'estoques.csv', 'kpis.csv', 'kpis_mensais.csv', 'cenarios.csv', 'cenarios_impacto.csv', 'ufs.csv', 'demanda_uf_mensal.csv', 'curva_abc.csv', 'canais_itens.csv', 'raci.csv'];
checar(Object.keys(csvs).sort().join() === [...NOMES].sort().join(), 'os CSVs esperados são gerados');
const ler = nome => {
  // o ';' a mais no fim garante que o último campo conte mesmo quando está vazio
  const linhas = csvs[nome].replace(/^﻿/, '').trimEnd().split('\r\n').map(l => [...(l + ';').matchAll(/("(?:[^"]|"")*"|[^;]*);/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"')));
  const [cab, ...resto] = linhas;
  return resto.map(l => Object.fromEntries(cab.map((c, i) => [c, l[i]])));
};
const tab = {};
for (const nome of NOMES) {
  checar(csvs[nome]?.startsWith('﻿'), nome + ': com BOM, para o Excel ler os acentos');
  const arquivo = new URL(nome, PASTA);
  checar(existsSync(arquivo) && readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n') === csvs[nome]?.replace(/\r\n/g, '\n'), nome + ': arquivo gravado está em dia (rode node scripts/gerar_csv_mapa.mjs)');
  tab[nome] = ler(nome);
  checar(tab[nome].length > 0 && tab[nome].every(l => Object.values(l).every(v => v !== undefined)), nome + ': linhas completas');
}
const col = (nome, c) => new Set(tab[nome].map(l => l[c]));
const dentro = (nome, c, alvo, extra = []) => checar([...col(nome, c)].every(v => alvo.has(v) || extra.includes(v)), nome + '.' + c + ': toda chave existe');
dentro('rotas.csv', 'de_id', col('locais.csv', 'local_id')); dentro('rotas.csv', 'para_id', col('locais.csv', 'local_id'));
dentro('skus.csv', 'bu_id', col('bus.csv', 'bu_id'));
dentro('rotas_documentos.csv', 'rota_id', col('rotas.csv', 'rota_id')); dentro('rotas_documentos.csv', 'documento_id', col('documentos.csv', 'documento_id'));
dentro('rotas.csv', 'incoterm', col('incoterms.csv', 'incoterm'), ['']);
dentro('demanda_uf_mensal.csv', 'uf', col('ufs.csv', 'uf')); dentro('demanda_uf_mensal.csv', 'sku_id', col('skus.csv', 'sku_id'));
dentro('curva_abc.csv', 'sku_id', col('skus.csv', 'sku_id')); dentro('canais_itens.csv', 'sku_id', col('skus.csv', 'sku_id')); dentro('ufs.csv', 'cd_id', col('locais.csv', 'local_id'));
checar(tab['demanda_uf_mensal.csv'].length === 27 * SKUS_REDE.length * 12, 'demanda_uf_mensal.csv: 27 estados x itens x 12 meses');
checar(tab['raci.csv'].filter(l => l.papel.includes('A')).length === new Set(tab['raci.csv'].map(l => l.atividade_id)).size, 'raci.csv: um A por atividade');
dentro('estoques.csv', 'local_id', col('locais.csv', 'local_id')); dentro('estoques.csv', 'sku_id', col('skus.csv', 'sku_id'));
dentro('kpis_mensais.csv', 'kpi_id', col('kpis.csv', 'kpi_id')); dentro('kpis_mensais.csv', 'local_id', col('locais.csv', 'local_id'), ['rede']); dentro('kpis_mensais.csv', 'bu_id', col('bus.csv', 'bu_id'), ['todas']);
dentro('cenarios_impacto.csv', 'chave', col('cenarios.csv', 'chave'));
checar(col('cenarios.csv', 'chave').size === tab['cenarios.csv'].length, 'cenarios.csv: chave única');
checar(tab['estoques.csv'].length === ESTOQUES.length + CONSIGNADO.length, 'estoques.csv: CDs e consignação');
checar(tab['locais.csv'].every(l => /^-?\d+(,\d+)?$/.test(l.lat) && /^-?\d+(,\d+)?$/.test(l.lon)), 'locais.csv: coordenadas com vírgula decimal');

// 11. Nenhum travessão longo e nenhuma empresa real
const travessao = /—/;
const REAIS = /\b(Sanofi|Abbott|Hypera|MicroPort|Hering|FUNED|Pfizer|Roche|Novartis|Bayer|Lilly|Novo Nordisk|Johnson|Medtronic|Stryker|Zimmer|EMS|Eurofarma|Cimed|Aché|Raia|Drogasil|Pague Menos|Panvel|Viveo|Profarma|Albert Einstein|Sírio|Merida|Meridional|Sanivex|Ozempic|Mounjaro)\b/;
const varrer = (v, caminho) => {
  if (typeof v === 'string') { checar(!travessao.test(v), 'travessão em ' + caminho); checar(!REAIS.test(v), 'nome real em ' + caminho + ': ' + v.slice(0, 60)); }
  else if (Array.isArray(v)) v.forEach((x, i) => varrer(x, caminho + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => varrer(v[k], caminho + '.' + k));
};
varrer({ EMPRESA, ETAPAS, TOUR, UI, LINHAS, SKUS, DEF_KPI, al, alEn: alertas('en') }, 'dados');
varrer({ BUS, LOCAIS, ROTAS, SKUS_REDE, MATERIAIS, KPI_DEF, CENARIOS_REDE, ROTULOS, ar, arEn: alertasRede('en') }, 'rede');
varrer(csvs, 'csv');

// 12. Mapa da rede em 3 níveis (pcp-rede-mapa.js): os textos dos cartões, os status e as ligações
const chaves = (o, c = '') => (o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).flatMap(k => [c + k, ...chaves(o[k], c + k + '.')]) : []);
checar(JSON.stringify(chaves(RM.UI_REDE.pt).sort()) === JSON.stringify(chaves(RM.UI_REDE.en).sort()), 'UI_REDE: as mesmas chaves em português e em inglês');
const STATUS_MAPA = [...STATUS, 'neutro'];
const BUS_F = ['todas', ...BUS.map(b => b.id)];
for (const l of LOCAIS) {
  checar(RM.NIVEIS_MAPA.includes(RM.nivelDoLocal(l.id)), 'local sem nível: ' + l.id);
  checar(!!RM.TEXTO_LOCAL[l.tipo] && !!RM.TEXTO_LOCAL[l.tipo].pt.oque && !!RM.TEXTO_LOCAL[l.tipo].en.oque && !!RM.TEXTO_LOCAL[l.tipo].pt.sop && !!RM.TEXTO_LOCAL[l.tipo].en.sop, 'cartão do local sem texto nas duas línguas: ' + l.tipo);
  checar(!!RM.SAP_LOCAL[l.tipo] && RM.SAP_LOCAL[l.tipo].erp.length + RM.SAP_LOCAL[l.tipo].ibp.length > 0, 'cartão do local sem SAP: ' + l.tipo);
  for (const bu of BUS_F) checar(STATUS_MAPA.includes(RM.statusDoLocal(l.id, bu, 'status')), 'status inválido: ' + l.id + ' ' + bu);
  for (const lg of ['pt', 'en']) { const r = RM.rotuloDoLocal(l.id, 'todas', 'status', lg); checar(!!r.titulo && typeof r.linha === 'string', 'etiqueta vazia: ' + l.id + ' ' + lg); }
}
for (const r of ROTAS) {
  checar(RM.NIVEIS_MAPA.includes(RM.nivelDaRota(r.id)), 'rota sem nível: ' + r.id);
  const tp = RM.tipoDaRota(r.id);
  checar(!!RM.TEXTO_ROTA[tp] && !!RM.TEXTO_ROTA[tp].pt.oque && !!RM.TEXTO_ROTA[tp].en.oque, 'cartão da rota sem texto: ' + r.id);
  checar(!!RM.SAP_ROTA[tp] && !!RM.LINKS_ROTA[tp], 'cartão da rota sem SAP ou links: ' + r.id);
  checar(r.ativa ? STATUS.includes(RM.statusDaRota(r.id)) : RM.statusDaRota(r.id) === 'neutro', 'status de rota inválido (rota de contingência fica neutra): ' + r.id);
  checar(RM.cargasDaRota(r.id, 'pt').length === RM.cargasDaRota(r.id, 'en').length, 'cargas diferentes nas duas línguas: ' + r.id);
}
for (const n of RM.NIVEIS_MAPA) for (const bu of BUS_F) {
  const ks = RM.kpisDoNivel(n, bu);
  checar(ks.length >= 4, 'poucos KPIs no nível ' + n + ' ' + bu);
  checar(ks.every(k => k.na || Number.isFinite(k.valor)), 'KPI sem número no nível ' + n + ' ' + bu);
  checar(ks.every(k => STATUS_MAPA.includes(k.status)), 'KPI com status inválido no nível ' + n + ' ' + bu);
}
const todosLinks = [...Object.values(RM.LINKS_LOCAL), ...Object.values(RM.LINKS_ROTA)].flat();
checar(todosLinks.every(l => l && l.pt && l.en && existsSync(new URL('../' + l.u.split('#')[0], import.meta.url))), 'todo link dos cartões aponta para uma página que existe');
checar(CENARIOS_REDE.every(c => RM.NIVEIS_MAPA.includes(RM.NIVEL_CENARIO[c.id])), 'todo cenário diz em que nível acontece');
const am = RM.alertasMapa('pt'), amEn = RM.alertasMapa('en');
checar(am.length > 0 && am.length === amEn.length, 'alertas do mapa iguais nas duas línguas');
checar(am.every(a => RM.NIVEIS_MAPA.includes(a.nivel) && STATUS.includes(a.status) && a.texto), 'todo alerta tem nível, status e texto');
checar(am.filter(a => a.tipo === 'local').every(a => RM.LOC[a.id]) && am.filter(a => a.tipo === 'rota').every(a => RM.ROTA[a.id]), 'todo alerta da rede aponta para um local ou uma rota que existe');
varrer({ UI_REDE: RM.UI_REDE, TEXTO_LOCAL: RM.TEXTO_LOCAL, TEXTO_ROTA: RM.TEXTO_ROTA, SAP_LOCAL: RM.SAP_LOCAL, SAP_ROTA: RM.SAP_ROTA, am, amEn }, 'mapa');

// 13. Importação: Incoterm, avião x navio, documentos e o portfólio do site dentro do mapa
const importa = ROTAS.filter(r => RM.LOC[r.de].tipo === 'fabrica-exterior');
for (const r of importa) {
  const i = RM.incotermDaRota(r.id, 'pt'), ie = RM.incotermDaRota(r.id, 'en');
  checar(i && ie && i.resumo && i.sop && ie.resumo && ie.sop && i.local && ie.local, r.id + ': Incoterm com textos em PT e EN');
  checar(!i.soMar || r.modal === 'navio', r.id + ': FOB e CIF só em rota de navio');
  checar(i.risco <= i.custo && i.paradas.length === 6, r.id + ': o risco passa antes ou junto do fim do custo do vendedor');
  checar(i.grupo !== 'C' || i.risco < i.custo, r.id + ': no grupo C o risco passa antes do custo');
  const m = RM.modalDaRota(r.id, 'pt');
  checar(m && m.valorKg > 0 && m.peso > 0 && m.motivo && RM.modalDaRota(r.id, 'en').motivo, r.id + ': valor por kg e motivo do modal');
  const docs = RM.documentosDaRota(r.id, 'pt').map(d => d.id);
  checar(['invoice', 'packing', 'coa', 'lpco', 'duimp'].every(d => docs.includes(d)) && docs.includes(r.modal === 'navio' ? 'bl' : 'awb') && !docs.includes(r.modal === 'navio' ? 'awb' : 'bl'), r.id + ': documentos de importação certos para o modal');
  if (r.ativa) { const x = RM.trocaModal(r.id, 'pt'); checar(x && x.nota && (r.modal === 'aviao' ? x.freteAlt < x.frete && x.transitoAlt > x.transito : x.freteAlt > x.frete && x.transitoAlt < x.transito), r.id + ': trocar o modal troca frete por prazo'); }
}
const kgAr = importa.filter(r => r.ativa && r.modal === 'aviao').map(r => RM.modalDaRota(r.id, 'pt').valorKg), kgMar = importa.filter(r => r.modal === 'navio').map(r => RM.modalDaRota(r.id, 'pt').valorKg);
checar(Math.min(...kgAr) > Math.max(...kgMar), 'o que vem de avião vale mais por kg do que o que vem de navio');
checar(RM.documentosDaRota('r-eu-ar', 'pt').some(d => d.id === 'temperatura'), 'a vacina viaja com o registro de temperatura');
for (const r of ROTAS.filter(r => RM.LOC[r.de].tipo !== 'fabrica-exterior')) checar(RM.documentosDaRota(r.id, 'pt').some(d => d.id === 'cte') && RM.documentosDaRota(r.id, 'en').every(d => d.nome && d.oque && d.quem), r.id + ': transporte no Brasil com CT-e e textos em PT e EN');
checar(RM.documentosConsignacao('pt').length === 3 && RM.documentosConsignacao('en').every(d => d.nome && d.oque), 'documentos da consignação em PT e EN');
// cada publicação e cada projeto do site aparece em algum lugar do mapa
const paginas = ['projetos', 'publicacoes'].flatMap(d => readdirSync(new URL('../' + d + '/', import.meta.url)).filter(f => f.endsWith('.html') && !f.endsWith('-en.html') && f !== 'mapa-pcp.html').map(f => d + '/' + f));
const onde = RM.ondeNoMapa('pt'), ondeEn = RM.ondeNoMapa('en');
for (const pg of paginas) { const e = onde.find(x => x.link.u === pg); checar(e && e.lugares.length > 0, pg + ': aparece no mapa'); }
checar(onde.every(e => e.lugares.every(l => (l.tipo === 'etapa' ? ETAPAS.some(x => x.id === l.id) : l.tipo === 'rota' ? RM.ROTA[l.id] && RM.ROTA[l.id].ativa : RM.LOC[l.id]) && l.nome)), 'o portfólio aponta para lugares que existem e aparecem');
checar(ondeEn.every((e, i) => e.lugares.length === onde[i].lugares.length), 'portfólio igual em PT e EN');
varrer({ inc: importa.map(r => [RM.incotermDaRota(r.id, 'pt'), RM.incotermDaRota(r.id, 'en'), RM.modalDaRota(r.id, 'pt'), RM.modalDaRota(r.id, 'en')]), docs: ROTAS.map(r => [RM.documentosDaRota(r.id, 'pt'), RM.documentosDaRota(r.id, 'en')]), onde, ondeEn }, 'importacao');

// 14. Canais de venda, estratégia de produção e o ciclo do consignado
const CN = await import('../assets/js/pcp-canais.js');
checar(CN.CANAIS_VENDA.length === 7 && new Set(CN.CANAIS_VENDA.map(c => c.id)).size === 7, '7 canais de venda, sem repetir');
for (const c of CN.CANAIS_VENDA) {
  checar(RM.LOC[c.onde] && c.bus.every(b => BUS.some(x => x.id === b)), c.id + ': aponta para um local e BUs que existem');
  checar(['nome', 'dono', 'receita', 'forecast', 'estrategia', 'sap', 'risco', 'kpi'].every(k => c.pt[k] && c.en[k]), c.id + ': textos completos em PT e EN');
}
checar(CN.ESTRATEGIA_SKU.length === SKUS_REDE.length && SKUS_REDE.every(s => CN.ESTRATEGIA_SKU.some(x => x.sku === s.id)), 'todo item tem estratégia de produção');
checar(CN.ESTRATEGIA_SKU.every(x => x.tipos.every(k => CN.ESTRATEGIAS[k]) && x.motivo.pt && x.motivo.en), 'estratégias que existem, com motivo em PT e EN');
checar(SKUS_REDE.filter(s => s.consignado).every(s => CN.ESTRATEGIA_SKU.find(x => x.sku === s.id).tipos.includes('consignacao')), 'item consignado tem a estratégia de consignação');
checar(CN.ESTRATEGIA_SKU.find(x => x.sku === 'FAR-05').tipos.includes('campanha'), 'a vacina é de campanha');
checar(CN.CICLO_CONSIGNADO.length === 8 && CN.CICLO_CONSIGNADO.every(p => p.sap && p.pt.titulo && p.pt.oque && p.pt.erro && p.en.titulo && p.en.oque && p.en.erro), 'ciclo do consignado em 8 passos, PT e EN');
checar(Object.keys(CN.UI_CANAIS.pt).sort().join() === Object.keys(CN.UI_CANAIS.en).sort().join(), 'mesmos textos dos canais em PT e EN');
varrer({ CN: { c: CN.CANAIS_VENDA, e: CN.ESTRATEGIAS, s: CN.ESTRATEGIA_SKU, ciclo: CN.CICLO_CONSIGNADO, j: CN.JOIAS, ui: CN.UI_CANAIS } }, 'canais');

// 15. Estados: demanda por UF, sazonalidade por região, ABC/XYZ, cobertura, validade e alocação na falta
const GR = await import('../assets/js/pcp-regioes.js');
checar(GR.UFS.length === 27 && new Set(GR.UFS.map(u => u.uf)).size === 27, '27 estados, sem repetir');
checar(GR.UFS.every(u => GR.REG.includes(u.regiao) && u.lat < 6 && u.lat > -34 && u.lon < -34 && u.lon > -74 && u.pop > 0), 'cada estado numa região, com centro dentro do Brasil');
for (const [fam, regs] of Object.entries(GR.SAZONAL)) for (const r of GR.REG) {
  const l = regs[r]; checar(l && l.length === 12 && perto(l.reduce((a, b) => a + b, 0) / 12, 1, 0.005), fam + '.' + r + ': 12 meses com média 1');
}
for (const s of SKUS_REDE) {
  checar(GR.familiaDe(s.id) && GR.SAZONAL[GR.familiaDe(s.id)], s.id + ': tem família de sazonalidade');
  checar(perto(GR.UFS.reduce((a, u) => a + GR.parteDaUf(s.id, u.uf), 0), 1, 1e-9), s.id + ': as partes dos estados somam 100%');
  const ano = Array.from({ length: 12 }, (_, i) => GR.demandaBrasil(s.id, i + 1)).reduce((a, b) => a + b, 0);
  checar(perto(ano / 12, s.demandaMes, s.demandaMes * 0.005), s.id + ': a média do ano bate com a demanda do mapa');
  for (const r of GR.REG) { const pp = GR.preparoPico(s.id, r); checar(pp.pico >= 1 && pp.pico <= 12 && pp.comecar >= 1 && pp.comecar <= 12 && pp.lead > 0, s.id + '.' + r + ': pico e preparo válidos'); }
}
const abc = GR.curvaABC();
checar(abc.length === SKUS_REDE.length && perto(abc[abc.length - 1].acumulada, 1, 1e-9), 'curva ABC com todos os itens e acumulada em 100%');
checar(abc.every((l, i) => i === 0 || abc[i - 1].receita >= l.receita), 'curva ABC em ordem de receita');
checar(abc[0].abc === 'A' && abc.some(l => l.abc === 'C') && abc.every(l => ['X', 'Y', 'Z'].includes(l.xyz)), 'tem A, tem C e todo item tem XYZ');
checar(GR.classeDe('FAR-05').xyz === 'Z' && GR.classeDe('FAR-02').xyz === 'X', 'vacina é Z (campanha) e anti-hipertensivo é X (uso contínuo)');
checar(GR.preparoPico('FAR-05', 'SE').pico === 4 && GR.preparoPico('FAR-05', 'N').pico === 10, 'a campanha da vacina tem pico em abril no Sudeste e em outubro no Norte');
checar(GR.validadeNaEntrega('FAR-05', 'AM', 10) < GR.validadeNaEntrega('FAR-05', 'SP', 4), 'a vacina chega ao Norte com menos validade que a São Paulo');
checar(GR.statusValidade('FAR-05', GR.validadeNaEntrega('FAR-05', 'AM', 10)) !== 'ok', 'a validade da vacina no Norte acende o alerta');
checar(GR.validadeNaEntrega('MED-04', 'SP', 1) === null, 'instrumental cirúrgico não vence');
for (const regra of Object.keys(GR.REGRAS)) for (const oferta of [0.5, 0.7, 0.9]) {
  const al = GR.alocar('FAR-05', 4, oferta, regra), dem = al.reduce((a, x) => a + x.demanda, 0), rec = al.reduce((a, x) => a + x.recebe, 0);
  checar(al.length === 5 && perto(rec, dem * oferta, dem * 0.001), regra + ' ' + oferta + ': divide exatamente o que chegou');
  checar(al.every(x => x.recebe >= 0 && x.atende >= 0 && x.atende <= 1 && STATUS.includes(x.status)), regra + ' ' + oferta + ': valores válidos');
}
const cob = GR.alocar('FAR-05', 4, 0.7, 'cobertura'), cobs = cob.filter(x => x.recebe > 0).map(x => x.cobertura);
checar(Math.max(...cobs) - Math.min(...cobs) < 0.5, 'igualar a cobertura deixa as regiões abastecidas com a mesma cobertura');
checar(GR.leituras('FAR-05', 'pt').length >= 3 && GR.leituras('FAR-05', 'en').length === GR.leituras('FAR-05', 'pt').length, 'o mapa explica a vacina em frases, PT e EN');
checar(Object.keys(GR.UI_REGIOES.pt).sort().join() === Object.keys(GR.UI_REGIOES.en).sort().join(), 'mesmos textos dos estados em PT e EN');
varrer({ GR: { r: GR.REGRAS, ui: GR.UI_REGIOES, l: SKUS_REDE.map(s => [GR.leituras(s.id, 'pt'), GR.leituras(s.id, 'en')]) } }, 'regioes');

// 16. Filtro: BU, produto, estratégia e canal; o que não entra sai do mapa
const FL = await import('../assets/js/pcp-filtro.js');
const tudo = FL.mapaDoFiltro();
checar(tudo.itens.length === SKUS_REDE.length && tudo.canais.length === 7, 'sem filtro aparecem todos os itens e canais');
checar(ROTAS.every(r => tudo.rotas.has(r.id)) && LOCAIS.every(l => tudo.locais.has(l.id)), 'sem filtro aparecem todas as rotas e locais');
checar(Object.entries(FL.SKUS_DO_CANAL).every(([c, l]) => { const cn = CN.CANAIS_VENDA.find(x => x.id === c); return cn && l.every(s => cn.bus.includes(SKUS_REDE.find(x => x.id === s).bu)); }), 'cada canal só vende itens das BUs dele');
checar(SKUS_REDE.every(s => Object.values(FL.SKUS_DO_CANAL).some(l => l.includes(s.id))), 'todo item é vendido por algum canal');
const combos = [];
for (const bu of ['todas', ...BUS.map(b => b.id)]) for (const estrategia of ['todas', ...Object.keys(CN.ESTRATEGIAS)]) for (const canal of ['todos', ...CN.CANAIS_VENDA.map(c => c.id)]) combos.push({ ...FL.FILTRO_INICIAL, bu, estrategia, canal });
for (const s of SKUS_REDE) combos.push({ ...FL.FILTRO_INICIAL, sku: s.id });
for (const f of combos) {
  const m = FL.mapaDoFiltro(f), nome = JSON.stringify(f);
  checar(m.itens.every(s => (f.bu === 'todas' || SKUS_REDE.find(x => x.id === s).bu === f.bu) && (f.sku === 'todos' || s === f.sku)), nome + ': só itens da BU e do produto');
  checar([...m.rotas].every(id => m.locais.has(RM.ROTA[id].de) && m.locais.has(RM.ROTA[id].para)), nome + ': nenhuma rota solta, sem as duas pontas');
  checar(m.vazio === (m.itens.length === 0) && (!m.vazio || m.rotas.size === 0), nome + ': filtro vazio não mostra rota');
  checar(m.bu === 'todas' || m.itens.every(s => SKUS_REDE.find(x => x.id === s).bu === m.bu), nome + ': a BU dos KPIs é a dos itens');
}
const consig = FL.mapaDoFiltro({ ...FL.FILTRO_INICIAL, estrategia: 'consignacao' });
checar(consig.itens.join() === 'MED-01,MED-02,MED-03' && consig.bu === 'medtech', 'consignado: as próteses e o stent, da MedTech');
checar([...consig.locais].every(id => !RM.LOC[id] || !['rede', 'distribuidor'].includes(RM.LOC[id].tipo)), 'consignado: farmácia e distribuidor saem do mapa');
checar(!consig.rotas.has('r-as-mar') && consig.rotas.has('r-na-ar'), 'consignado: sai o navio da Ásia, fica o avião dos EUA');
const online = FL.mapaDoFiltro({ ...FL.FILTRO_INICIAL, canal: 'consumidor' });
checar(ROTAS.filter(r => RM.LOC[r.de].tipo === 'fabrica-exterior').every(r => !online.rotas.has(r.id)), 'loja online: nenhuma importação (a Consumo é feita em Anápolis)');
checar(online.locais.has('fabrica-anapolis') && online.locais.has('cd-nacional') && !online.locais.has('cd-norte'), 'loja online: Anápolis e o CD nacional, sem os regionais');
const mto = FL.mapaDoFiltro({ ...FL.FILTRO_INICIAL, estrategia: 'MTO' });
checar(mto.itens.join() === 'FAR-02,FAR-03,MED-04' && mto.canais.includes('governo'), 'MTO: os itens de licitação e o instrumental');
checar(FL.estrategiasNoCanal('FAR-02', 'rede').join() === 'MTS' && FL.estrategiasNoCanal('FAR-02', 'governo').join() === 'MTO', 'o mesmo item é MTS na farmácia e MTO na licitação');
checar(FL.mapaDoFiltro({ ...FL.FILTRO_INICIAL, canal: 'consumidor', estrategia: 'MTO' }).vazio, 'filtro impossível fica vazio');
checar(Object.keys(FL.UI_FILTRO.pt).sort().join() === Object.keys(FL.UI_FILTRO.en).sort().join(), 'mesmos textos do filtro em PT e EN');
varrer({ FL: { pt: { ...FL.UI_FILTRO.pt, resumo: FL.UI_FILTRO.pt.resumo(3, 2, 10) }, en: { ...FL.UI_FILTRO.en, resumo: FL.UI_FILTRO.en.resumo(3, 2, 10) } } }, 'filtro');

// 17. IBP: módulos, dados mestres, algoritmos e RACI
const IB = await import('../assets/js/pcp-ibp.js');
checar(IB.TIMES.length >= 6 && new Set(IB.TIMES.map(x => x.id)).size === IB.TIMES.length, 'times da RACI sem repetir');
for (const l of IB.RACI) {
  const vals = IB.TIMES.map(x => l.papeis[x.id] || '');
  checar(Object.keys(l.papeis).every(k => IB.TIMES.some(x => x.id === k)), l.id + ': só times que existem');
  checar(vals.every(v => ['', 'R', 'A', 'RA', 'C', 'I'].includes(v)), l.id + ': só R, A, R/A, C ou I');
  checar(vals.filter(v => v.includes('A')).length === 1, l.id + ': um único A');
  checar(vals.some(v => v.includes('R')), l.id + ': pelo menos um R');
  checar(IB.MODULOS.some(m => m.id === l.modulo) && l.atividade.pt && l.atividade.en && l.curto.pt && l.curto.en, l.id + ': módulo que existe e textos em PT e EN');
  checar(!l.onde.local || RM.LOC[l.onde.local], l.id + ': aponta para um local que existe');
  checar(!l.onde.sku || SKUS_REDE.some(s => s.id === l.onde.sku), l.id + ': aponta para um item que existe');
}
checar(['portfolio', 'demanda', 'suprimentos', 'reconciliacao', 'executiva'].every(id => IB.RACI_ID[id] && IB.RACI_ID[id].grupo === 'ciclo'), 'as 5 reuniões do ciclo estão na RACI');
checar(IB.RACI.filter(l => l.onde.etapa).every(l => ETAPAS.some(e => e.id === l.onde.etapa)), 'as reuniões apontam para etapas da fábrica que existem');
for (const l of LOCAIS) {
  const x = IB.ibpDoLocal(l.id);
  checar(x && x.dm.length && x.kf.length && x.alg.every(a => IB.ALGORITMOS[a]) && x.raci.every(r => IB.RACI_ID[r]), l.id + ': diz o que é no SAP IBP');
  checar(x.dm.every(d => IB.DADOS_MESTRES.some(m => m.id === d)), l.id + ': dados mestres que existem na lista');
}
for (const r of ROTAS) {
  const x = IB.ibpDaRota(r.id);
  checar(x && x.dm.includes('Location Source') && x.alg.every(a => IB.ALGORITMOS[a]) && x.raci.every(id => IB.RACI_ID[id]), r.id + ': é um Location Source no IBP');
}
checar(IB.DADOS_MESTRES.every(d => !d.exemplo || RM.LOC[d.exemplo] || RM.ROTA[d.exemplo]), 'os exemplos dos dados mestres existem no mapa');
checar(Object.keys(IB.UI_IBP.pt).sort().join() === Object.keys(IB.UI_IBP.en).sort().join(), 'mesmos textos do IBP em PT e EN');
varrer({ IB: { o: IB.O_QUE_E, t: IB.TIMES, p: IB.PAPEIS, m: IB.MODULOS, d: IB.DADOS_MESTRES, a: IB.ALGORITMOS, r: IB.RACI, i: IB.INTEGRACAO, ui: IB.UI_IBP } }, 'ibp');

// 18. Contornos reais (Natural Earth e IBGE) e modelos 3D (Kenney), gerados por scripts/gerar_contornos.mjs e gerar_modelos.mjs
const GEO = await import('../assets/js/pcp-geo.js');
const { MODELOS } = await import('../assets/js/pcp-modelos.js');
const { UFS } = await import('../assets/js/pcp-regioes.js');
checar(Object.keys(GEO.UF_CONTORNO).length === 27 && UFS.every(u => GEO.UF_CONTORNO[u.uf]), 'contorno dos 27 estados');
for (const u of UFS) checar(GEO.ufEm(u.lon, u.lat) === u.uf, u.uf + ': o centro usado na coluna fica dentro do próprio estado');
checar(GEO.BRASIL.length > 300 && GEO.DIVISAS.length > 20 && GEO.FRONTEIRAS.length > 5, 'Brasil, divisas e fronteiras com detalhe');
checar(!GEO.eTerra(51, 42) && !GEO.eTerra(34, 43) && !GEO.eTerra(-30, -20) && !GEO.eTerra(-140, 0), 'Cáspio, mar Negro, Atlântico e Pacífico são mar');
checar(GEO.eTerra(-46.6, -23.5) && GEO.eTerra(10, 50) && GEO.eTerra(100, 40) && GEO.eTerra(-100, 40), 'São Paulo, Europa, Ásia e América do Norte são terra');
for (const l of LOCAIS.filter(l => l.tipo === 'fabrica-exterior')) checar(GEO.eTerra(l.lon, l.lat), l.id + ': a fábrica do grupo fica em terra');
// os locais do Brasil ficam num estado ou a menos de 0,3 grau da costa (o porto e o hospital da orla ganham um píer)
const pertoDoBrasil = (lon, lat) => GEO.noBrasil(lon, lat) || [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dy]) => GEO.noBrasil(lon + dx, lat + dy));
for (const l of LOCAIS.filter(l => l.pais === 'BR')) checar(pertoDoBrasil(l.lon, l.lat), l.id + ': fica no Brasil ou na costa');
for (const [id, ps] of Object.entries(GEO.PASSAGEM)) {
  const rio = new Set(GEO.AMAZONAS.map(p => p.join()));
  checar(ps.slice(1, -1).filter(p => !rio.has(p.join())).every(([lon, lat]) => !GEO.eTerra(lon, lat)), id + ': a rota pelo mar não passa por terra (fora o rio Amazonas)');
}
checar(GEO.FONTES.pt.includes('IBGE') && GEO.FONTES.en.includes('IBGE') && !/—/.test(GEO.FONTES.pt + GEO.FONTES.en), 'fonte dos contornos em PT e EN');
const PALETA = ['branco', 'gelo', 'cinza', 'cinzaMed', 'grafite', 'preto', 'azul', 'azulEsc', 'laranja', 'amarelo', 'vermelho', 'verde', 'madeira', 'kraft', 'teal'];
const b64 = (T, s) => new T(Uint8Array.from(Buffer.from(s, 'base64')).buffer);
for (const nome of ['navio', 'caminhao', 'fabrica']) {
  const M = MODELOS[nome];
  checar(M && M.partes.length > 1 && M.caixa.every(v => v > 0 && v <= 1.0001) && Math.max(M.caixa[0], M.caixa[2]) > 0.999, nome + ': modelo com o maior lado igual a 1');
  for (const pt of M.partes) {
    const P = b64(Int16Array, pt.p), I = b64(Uint16Array, pt.i);
    checar(PALETA.includes(pt.mat), nome + '/' + pt.mat + ': material da paleta do mapa');
    checar(P.length === pt.n * 3 && I.length === pt.t * 3 && I.every(i => i < pt.n), nome + '/' + pt.mat + ': posições e índices coerentes');
    checar(P.every((v, k) => Math.abs(v / M.q) <= 0.51 || k % 3 === 1), nome + '/' + pt.mat + ': dentro da caixa, centrado');
  }
}
checar(readFileSync(new URL('../assets/js/pcp-contornos.js', import.meta.url)).length < 70 * 1024, 'pcp-contornos.js abaixo de 70 KB');
checar(readFileSync(new URL('../assets/js/pcp-modelos.js', import.meta.url)).length < 95 * 1024, 'pcp-modelos.js abaixo de 95 KB');

// red team (15/12/2026): zoom por botão e teclado, coluna de zoom no celular e a pasta do Power BI fora do deploy
{
  const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const js = ler('assets/js/mapa-pcp.js'), css = ler('assets/css/mapa-pcp.css');
  ['mpZoomMais', 'mpZoomMenos', 'mpZoomMaisCel', 'mpZoomMenosCel', 'mpZoomInicio'].forEach(id => checar(js.includes("'" + id + "'"), 'zoom: botão ' + id));
  checar(/ev\.key === '\+'/.test(js) && /ev\.key === '-'/.test(js) && /ev\.key === '0'/.test(js), 'zoom: teclas +, - e 0');
  checar(/\.mp-zoomcel \{ display: flex/.test(css), 'zoom: coluna no celular');
  checar(/Math\.min\(controls\.maxDistance, Math\.max\(controls\.minDistance/.test(js), 'zoom: respeita os limites da câmera');
  checar(existsSync(new URL('../.vercelignore', import.meta.url)) && /^powerbi\/$/m.test(ler('.vercelignore')), '.vercelignore tira a pasta powerbi/ do deploy');
  ['projetos/mapa-pcp.html', 'projetos/mapa-pcp-en.html'].forEach(f => {
    const lead = (ler(f).match(/<p class="lead">([^<]*)<\/p>/) || [, ''])[1];
    checar(lead.split(/\s+/).length <= 55, f + ': abertura curta (até 55 palavras)');
    checar(!lead.includes('\u2014'), f + ': abertura sem travessão');
  });
  const en = ler('projetos/mapa-pcp-en.html');
  checar(en.includes('href="/whatsapp/en"') && !en.includes('href="/whatsapp"'), 'página em inglês: WhatsApp com a mensagem em inglês');
  checar(!/href="\.\.\/(index\.html|assistente\.html|(projetos|publicacoes)\/[a-z0-9-]+(?<!-en)\.html)/.test(en), 'página em inglês: links internos para as versões em inglês');
}

// ------------------------------------------------ fábrica detalhada: matéria-prima, produção e embalagem
{
  const ler = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const areas = new Set(PL.POSTOS.map(p => p.area));
  checar(['mp', 'producao', 'embalagem'].every(a => areas.has(a)), 'fábrica: postos nas 3 áreas');
  const ids = PL.POSTOS.map(p => p.id);
  checar(new Set(ids).size === ids.length, 'fábrica: ids dos postos únicos');
  checar(ids.every(id => !ETAPAS.some(e => e.id === id)), 'fábrica: id de posto não repete id de etapa');
  ['doca', 'ifa', 'excipientes', 'quarentena', 'liberado', 'embPrimaria', 'embSecundaria', 'pesagem', 'granulacao', 'secagem', 'mistura', 'compressao', 'revestimento',
    'blister', 'encartuchamento', 'checkweigher', 'serializacao', 'paletizacao'].forEach(id => checar(id in PL.POSTO, 'fábrica: tem o posto ' + id));
  const sapTodos = new Set(PL.POSTOS.flatMap(p => p.sap.map(x => x.cod)).concat(PL.SAP_LINHA.map(x => x.cod)));
  ['C201', 'CS01', 'COR1', 'COR6N', 'MIGO', 'MB1B', 'QA32', 'QA11'].forEach(c => checar(sapTodos.has(c), 'fábrica: transação ' + c + ' aparece'));
  PL.POSTOS.forEach(p => {
    ['pt', 'en'].forEach(lg => {
      checar(p[lg].nome && p[lg].curto && p[lg].oque, p.id + ': textos ' + lg);
      checar(!/—/.test(p[lg].nome + p[lg].oque), p.id + ': sem travessão (' + lg + ')');
      checar(!/DHL/i.test(p[lg].oque), p.id + ': sem empresa real');
    });
    checar(p.kpis.length >= 2 && p.kpis.every(k => k.pt && k.en && typeof k.valor === 'number'), p.id + ': ao menos 2 KPIs com nome PT e EN');
    checar(p.kpis.every(k => !k.sentido || ['ok', 'atencao', 'critico'].includes(k.status)), p.id + ': status dos KPIs');
    checar(p.sap.length >= 1 && p.sap.every(x => x.cod && x.pt && x.en), p.id + ': transações SAP com texto PT e EN');
    checar(p.links.length >= 1 && p.links.every(l => l && existsSync(new URL('../' + l.u.split('#')[0], import.meta.url))), p.id + ': links do portfólio existem');
    checar(p.pos.length === 3 && p.pos[0] > -14 && p.pos[0] < 14 && p.pos[2] > -19 && p.pos[2] < 11, p.id + ': etiqueta dentro da fábrica');
  });
  checar(PL.POSTOS.some(p => /OEE/.test(p.kpis.map(k => k.pt).join())) && PL.POSTOS.some(p => /liberação/.test(p.kpis.map(k => k.pt).join())) && PL.POSTOS.some(p => /RFT/.test(p.kpis.map(k => k.pt).join())), 'fábrica: OEE, tempo de liberação e RFT aparecem');
  checar(PL.statusPosto(PL.POSTO.blister) === 'critico', 'fábrica: o blister (gargalo) aparece crítico');
  checar(PL.POSTO.blister.kpis.some(k => k.valor === LINHAS[LINHA_GARGALO].ocupacao), 'fábrica: ocupação do blister bate com a linha gargalo');
  ['L1', 'L2', 'L3'].forEach(l => {
    checar(PL.skusDaLinha(l).length >= 1, l + ': tem produtos');
    checar(PL.kpisDaLinha(l).length === 4 && PL.LINHAS_INFO[l].pt && PL.LINHAS_INFO[l].en, l + ': KPIs e texto');
  });
  checar(new Set(['L1', 'L2', 'L3'].flatMap(l => PL.LINHAS_INFO[l].produtos)).size === SKUS.length, 'fábrica: cada SKU da fábrica tem uma linha');
  checar(PL.CAMINHO.length === PL.POSTOS.length, 'fábrica: caminho passa por todos os postos');
  const js = ler('assets/js/mapa-pcp.js'), cena = ler('assets/js/mapa-pcp-cena.js');
  checar(/novoRotulo\('posto'/.test(js) && /function cartaoPosto/.test(js) && /function cartaoLinha/.test(js), 'fábrica: etiquetas e cartões dos postos e das linhas');
  checar(/processo: \['posto'\]/.test(js), 'fábrica: modo Processo mostra os postos');
  ['projetos/mapa-pcp.html', 'projetos/mapa-pcp-en.html'].forEach(f => checar(ler(f).includes('data-modo="processo"'), f + ': botão do modo Processo'));
  ['pesagem e dispensação', 'granulador', 'secador de leito fluidizado', 'misturador de contentor', 'compressora rotativa', 'revestidora', 'blisteradeira', 'encartuchadeira', 'balança de checagem', 'serialização', 'paletização', 'embalagem primária', 'embalagem secundária', 'quarentena', 'liberado pela qualidade']
    .forEach(t => checar(cena.toLowerCase().includes(t), 'maquete: tem ' + t));
}

console.log((falhas ? 'FALHOU' : 'OK') + ': ' + ok + ' verificações, ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
