// Confere os dados do mapa 3D do PCP (assets/js/pcp-dados.js) antes de publicar.
// Rodar com: node scripts/testar_mapa_pcp.mjs
import { ETAPAS, LINHAS, SKUS, TOUR, KPIS_TOPO, UI, statusKpi, statusEtapa, acharKpi, HIST, DEF_KPI, simular, CENARIO_BASE, alertas, IBP } from '../assets/js/pcp-dados.js';

let falhas = 0, ok = 0;
const checar = (cond, msg) => { if (cond) ok++; else { falhas++; console.error('FALHOU: ' + msg); } };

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
    checar(['ok', 'atencao', 'critico'].includes(statusKpi(k)), e.id + '.' + k.id + ': status calculável');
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
  checar(['ok', 'atencao', 'critico'].includes(statusEtapa(e)), e.id + ': status da etapa');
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
  }
}

// 2d. Histórico e definição dos KPIs do topo
for (const ref of KPIS_TOPO) {
  const h = HIST[ref], a = acharKpi(ref);
  checar(Array.isArray(h) && h.length === 12 && h.every(v => typeof v === 'number'), ref + ': 12 meses de histórico');
  checar(a && h && h[11] === a.kpi.valor, ref + ': dezembro do histórico igual ao valor atual');
  const d = DEF_KPI[ref];
  checar(d && d.pt && d.en && d.pt.formula && d.en.formula && d.pt.oque && d.en.oque && d.chave && IBP.includes(d.reuniao), ref + ': definição, fórmula, key figure e reunião do IBP');
}

// 2e. Cenários "E se?"
const base = simular(CENARIO_BASE);
checar(Math.round(base.ocupacaoL3) === 96, 'cenário base: L3 a 96% (veio ' + base.ocupacaoL3 + ')');
checar(Math.round(base.coberturaCho) === 19, 'cenário base: chocolate ao leite com 19 dias depois do plano');
checar(Math.abs(base.otif - 93.5) < 0.15, 'cenário base: OTIF 93,5 (veio ' + base.otif + ')');
checar(base.atendimento === 1 && base.custoExtra === 0 && base.receitaRisco === 0, 'cenário base: atende tudo, sem custo extra');
const sab = simular({ ...CENARIO_BASE, sabadoL3: true });
checar(sab.ocupacaoL3 < 85 && sab.otif >= 95 && sab.custoExtra > 0, 'sábado na L3: ocupação abaixo do teto, OTIF na meta e custo extra');
const pico = simular({ ...CENARIO_BASE, demanda: 20 });
checar(pico.ocupacaoL3 > 100 && pico.atendimento < 1 && pico.receitaRisco > 0 && pico.otif < base.otif, 'demanda +20%: não cabe, receita em risco e OTIF pior');
const atraso = simular({ ...CENARIO_BASE, atrasoCacau: 5 });
checar(atraso.ocupacaoL3 > base.ocupacaoL3 && atraso.otif < base.otif, 'cacau 5 dias atrasado: ocupação sobe e OTIF cai');
checar(['ok', 'atencao', 'critico'].includes(base.status.ocupacaoL3) && ['ok', 'atencao', 'critico'].includes(sab.status.otif), 'cenário devolve status de cada resultado');

// 2f. Alertas no estilo Control Tower
const al = alertas('pt');
checar(al.length >= 5, 'pelo menos 5 alertas com os dados atuais');
checar(al.every(a => ETAPAS.some(e => e.id === a.etapa) && ['atencao', 'critico'].includes(a.status) && a.texto), 'alerta aponta para etapa, tem status e texto');
checar(al[0].status === 'critico', 'alertas críticos vêm primeiro');
checar(al.some(a => /L3/.test(a.texto)) && al.some(a => /Goma ácida/.test(a.texto)), 'alerta da L3 e da goma ácida abaixo da faixa');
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
checar(SKUS.length >= 6 && SKUS.every(s => s.cobertura > 0 && s.min < s.max), 'SKUs com cobertura e faixa');
checar(Object.keys(UI.pt).sort().join() === Object.keys(UI.en).sort().join(), 'mesmas chaves de interface em PT e EN');

// 4. Nenhum travessão longo em nenhum texto
const travessao = /—/;
const varrer = (v, caminho) => {
  if (typeof v === 'string') checar(!travessao.test(v), 'travessão em ' + caminho);
  else if (Array.isArray(v)) v.forEach((x, i) => varrer(x, caminho + '[' + i + ']'));
  else if (v && typeof v === 'object') Object.keys(v).forEach(k => varrer(v[k], caminho + '.' + k));
};
varrer({ ETAPAS, TOUR, UI, LINHAS, SKUS, DEF_KPI, al, alEn: alertas('en') }, 'dados');

console.log((falhas ? 'FALHOU' : 'OK') + ': ' + ok + ' verificações, ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
