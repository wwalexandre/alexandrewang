// Confere os dados do mapa 3D do PCP (assets/js/pcp-dados.js) antes de publicar.
// Rodar com: node scripts/testar_mapa_pcp.mjs
import { ETAPAS, LINHAS, SKUS, TOUR, KPIS_TOPO, UI, statusKpi, statusEtapa, acharKpi } from '../assets/js/pcp-dados.js';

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
const NIVEIS = ['estrategico', 'tatico', 'operacional', 'execucao', 'indicadores'];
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
for (const id of ['demanda', 'sop', 'mps', 'mrp', 'capacidade', 'programacao', 'producao', 'estoque', 'expedicao', 'indicadores']) checar(ids.has(id), 'etapa pedida existe: ' + id);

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
varrer({ ETAPAS, TOUR, UI, LINHAS, SKUS }, 'dados');

console.log((falhas ? 'FALHOU' : 'OK') + ': ' + ok + ' verificações, ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
