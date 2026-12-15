// O Brasil por estado: demanda de cada item mês a mês, sazonalidade por região, curva ABC e XYZ,
// cobertura se o estoque não subir antes do pico, validade na entrega e a divisão do produto quando falta.
// Dados fictícios da Meridara, proporcionais à população de cada estado. Sem DOM: roda no navegador e no teste.
import { SKUS_REDE, ESTOQUES, LOCAIS, REGIOES } from './pcp-rede.js';

const t = (pt, en) => ({ pt, en });
const soma = (l, f) => l.reduce((s, x) => s + f(x), 0);
export const MESES_CURTOS = { pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };

// ---------- estados: centro aproximado (para a coluna no mapa) e população em milhões (Censo 2022, arredondada) ----------
const uf = (uf, nome, regiao, lat, lon, pop) => ({ uf, nome, regiao, lat, lon, pop });
export const UFS = [
  uf('AC', 'Acre', 'N', -9.0, -70.5, 0.83), uf('AP', 'Amapá', 'N', 1.4, -51.8, 0.73), uf('AM', 'Amazonas', 'N', -4.2, -64.6, 3.9),
  uf('PA', 'Pará', 'N', -3.8, -52.5, 8.1), uf('RO', 'Rondônia', 'N', -10.9, -62.8, 1.6), uf('RR', 'Roraima', 'N', 2.1, -61.4, 0.64), uf('TO', 'Tocantins', 'N', -10.2, -48.3, 1.5),
  uf('AL', 'Alagoas', 'NE', -9.6, -36.6, 3.1), uf('BA', 'Bahia', 'NE', -12.5, -41.7, 14.1), uf('CE', 'Ceará', 'NE', -5.2, -39.5, 8.8),
  uf('MA', 'Maranhão', 'NE', -5.1, -45.3, 6.8), uf('PB', 'Paraíba', 'NE', -7.2, -36.7, 4.0), uf('PE', 'Pernambuco', 'NE', -8.3, -37.9, 9.1),
  uf('PI', 'Piauí', 'NE', -7.4, -42.7, 3.3), uf('RN', 'Rio Grande do Norte', 'NE', -5.8, -36.6, 3.3), uf('SE', 'Sergipe', 'NE', -10.6, -37.4, 2.2),
  uf('DF', 'Distrito Federal', 'CO', -15.8, -47.9, 2.8), uf('GO', 'Goiás', 'CO', -15.9, -49.6, 7.1), uf('MT', 'Mato Grosso', 'CO', -12.9, -55.9, 3.7), uf('MS', 'Mato Grosso do Sul', 'CO', -20.5, -54.8, 2.8),
  uf('ES', 'Espírito Santo', 'SE', -19.6, -40.7, 3.8), uf('MG', 'Minas Gerais', 'SE', -18.5, -44.6, 20.5), uf('RJ', 'Rio de Janeiro', 'SE', -22.3, -42.6, 16.1), uf('SP', 'São Paulo', 'SE', -22.3, -48.6, 44.4),
  uf('PR', 'Paraná', 'S', -24.6, -51.6, 11.4), uf('RS', 'Rio Grande do Sul', 'S', -29.7, -53.2, 10.9), uf('SC', 'Santa Catarina', 'S', -27.3, -50.4, 7.6)
];
export const UF = Object.fromEntries(UFS.map(u => [u.uf, u]));
const POP = soma(UFS, u => u.pop);
export const CD_DA_REGIAO = { SE: 'cd-nacional', S: 'cd-sul', NE: 'cd-nordeste', CO: 'cd-centrooeste', N: 'cd-norte' };
export const REG = Object.keys(REGIOES);

// ---------- sazonalidade: índice de cada mês (jan a dez) por família de item e por região ----------
// A média de cada linha é 1. Fonte: o padrão de cada estação no Brasil, com números fictícios.
const FAMILIA = { 'FAR-01': 'dengue', 'FAR-02': 'continuo', 'FAR-03': 'continuo', 'FAR-04': 'continuo', 'FAR-05': 'vacina', 'FAR-06': 'respiratorio',
  'MED-01': 'cirurgia', 'MED-02': 'cirurgia', 'MED-03': 'cirurgia', 'MED-04': 'cirurgia', 'MED-05': 'cirurgia',
  'CON-01': 'respiratorio', 'CON-02': 'respiratorio', 'CON-03': 'festas', 'CON-04': 'continuo' };
const norm = l => { const m = soma(l, x => x) / 12; return l.map(x => Math.round(x / m * 1000) / 1000); };
const todas = l => Object.fromEntries(REG.map(r => [r, norm(l)]));
export const SAZONAL = {
  // dengue: chuva e calor; o Norte começa antes e o Nordeste vem depois
  dengue: { SE: norm([1.3, 1.6, 1.8, 1.6, 1.1, 0.8, 0.7, 0.6, 0.6, 0.7, 0.9, 1.15]), CO: norm([1.4, 1.7, 1.8, 1.5, 1.0, 0.7, 0.6, 0.6, 0.6, 0.7, 0.9, 1.2]),
    S: norm([1.1, 1.3, 1.5, 1.4, 1.0, 0.8, 0.8, 0.8, 0.8, 0.8, 0.9, 1.0]), NE: norm([0.8, 0.9, 1.2, 1.5, 1.7, 1.4, 1.0, 0.8, 0.7, 0.7, 0.7, 0.8]),
    N: norm([1.5, 1.6, 1.6, 1.4, 1.1, 0.8, 0.7, 0.6, 0.6, 0.6, 0.7, 1.0]) },
  // gripe e garganta: inverno no Sul e no Sudeste; chuva no Nordeste; inverno amazônico no Norte
  respiratorio: { S: norm([0.6, 0.6, 0.8, 1.1, 1.5, 1.8, 1.8, 1.5, 1.1, 0.8, 0.7, 0.6]), SE: norm([0.7, 0.7, 0.8, 1.0, 1.3, 1.5, 1.5, 1.3, 1.1, 0.9, 0.7, 0.6]),
    CO: norm([0.8, 0.8, 0.9, 1.0, 1.2, 1.3, 1.3, 1.2, 1.0, 0.9, 0.8, 0.8]), NE: norm([0.8, 0.8, 1.0, 1.3, 1.4, 1.3, 1.2, 1.0, 0.9, 0.8, 0.8, 0.8]),
    N: norm([1.3, 1.4, 1.4, 1.3, 1.1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.9, 1.1]) },
  // vacina da gripe: campanha no outono no resto do país; no Norte, a gripe vem em outra época e a campanha também
  vacina: { SE: norm([0.2, 0.6, 2.6, 3.6, 2.4, 0.8, 0.4, 0.3, 0.3, 0.3, 0.3, 0.2]), S: norm([0.2, 0.7, 2.8, 3.6, 2.2, 0.8, 0.4, 0.3, 0.3, 0.3, 0.2, 0.2]),
    CO: norm([0.2, 0.6, 2.6, 3.6, 2.4, 0.8, 0.4, 0.3, 0.3, 0.3, 0.3, 0.2]), NE: norm([0.2, 0.5, 2.4, 3.5, 2.6, 0.9, 0.4, 0.3, 0.3, 0.3, 0.4, 0.2]),
    N: norm([0.3, 0.3, 0.4, 0.5, 0.5, 0.4, 0.6, 1.2, 2.6, 3.2, 1.6, 0.4]) },
  // antiácido: fim de ano, Carnaval e, no Nordeste, São João
  festas: { ...todas([1.3, 1.25, 0.9, 0.9, 0.9, 1.0, 0.9, 0.9, 0.9, 0.9, 1.0, 1.4]), NE: norm([1.3, 1.35, 0.9, 0.9, 0.95, 1.35, 0.9, 0.85, 0.85, 0.85, 0.95, 1.35]) },
  // cirurgia eletiva cai nas férias de janeiro e julho e no fim de dezembro
  cirurgia: todas([0.82, 0.98, 1.06, 1.05, 1.06, 1.04, 0.92, 1.06, 1.05, 1.06, 1.04, 0.86]),
  continuo: todas([0.98, 0.96, 1.02, 1.0, 1.01, 0.99, 1.0, 1.01, 0.99, 1.02, 1.0, 1.02])
};
export const familiaDe = sku => FAMILIA[sku];

// ---------- quanto de cada item cada região compra ----------
// Base: população. A MedTech pesa mais onde há mais hospital privado de alta complexidade; a Consumo, onde a renda é maior.
const PESO_BU = { farma: { SE: 1, S: 1, NE: 1, CO: 1, N: 1 }, medtech: { SE: 1.3, S: 1.1, NE: 0.7, CO: 0.9, N: 0.5 }, consumo: { SE: 1.15, S: 1.15, NE: 0.8, CO: 1, N: 0.7 } };
const SKU = Object.fromEntries(SKUS_REDE.map(s => [s.id, s]));
export const ITENS = SKUS_REDE.map(s => s.id);
function partes(sku) {
  const pesos = Object.fromEntries(UFS.map(u => [u.uf, u.pop / POP * PESO_BU[SKU[sku].bu][u.regiao]]));
  const tot = soma(Object.values(pesos), x => x);
  return Object.fromEntries(Object.entries(pesos).map(([k, v]) => [k, v / tot]));
}
const PARTE = Object.fromEntries(ITENS.map(s => [s, partes(s)]));
export const parteDaUf = (sku, uf) => PARTE[sku][uf];
// a média do ano de cada item no Brasil é a demanda mensal do resto do mapa (demandaMes); cada mês segue a sazonalidade da região
export function demanda(sku, ufId, mes) { // mes de 1 a 12, em unidades
  return SKU[sku].demandaMes * PARTE[sku][ufId] * SAZONAL[FAMILIA[sku]][UF[ufId].regiao][mes - 1];
}
const mediaRegiao = (sku, reg) => SKU[sku].demandaMes * soma(UFS.filter(u => u.regiao === reg), u => PARTE[sku][u.uf]);
export const demandaReais = (sku, ufId, mes) => demanda(sku, ufId, mes) * SKU[sku].preco;
export const demandaRegiao = (sku, reg, mes) => soma(UFS.filter(u => u.regiao === reg), u => demanda(sku, u.uf, mes));
export const demandaBrasil = (sku, mes) => soma(UFS, u => demanda(sku, u.uf, mes));
export const indiceMes = (sku, reg, mes) => SAZONAL[FAMILIA[sku]][reg][mes - 1];

// ---------- curva ABC (receita do ano) e XYZ (quanto a demanda varia mês a mês) ----------
const cv = l => { const m = soma(l, x => x) / l.length; return Math.sqrt(soma(l, x => (x - m) ** 2) / l.length) / m; };
export function curvaABC(reg = null) {
  const linhas = ITENS.map(s => {
    const mensal = Array.from({ length: 12 }, (_, i) => (reg ? demandaRegiao(s, reg, i + 1) : demandaBrasil(s, i + 1)));
    return { sku: s, bu: SKU[s].bu, receita: soma(mensal, x => x) * SKU[s].preco, cv: cv(mensal) };
  }).sort((a, b) => b.receita - a.receita);
  const total = soma(linhas, l => l.receita);
  let acum = 0;
  return linhas.map(l => {
    const antes = acum; acum += l.receita;
    return { ...l, parte: l.receita / total, acumulada: acum / total, abc: antes / total < 0.8 ? 'A' : antes / total < 0.95 ? 'B' : 'C', xyz: l.cv < 0.1 ? 'X' : l.cv < 0.35 ? 'Y' : 'Z' };
  });
}
export const classeDe = (sku, reg = null) => curvaABC(reg).find(l => l.sku === sku);

// ---------- cobertura: o estoque de hoje de cada CD dura quantos dias no mês escolhido ----------
// Mostra onde o pico quebra a cobertura se o estoque não subir antes. O CD de cada região atende os estados dela.
// O estoque de hoje é a cobertura do CD (em dias de um mês médio) vezes a demanda média da região.
const est = (cd, sku) => ESTOQUES.find(x => x.local === cd && x.sku === sku);
export function coberturaUf(sku, ufId, mes) {
  const cd = CD_DA_REGIAO[UF[ufId].regiao], x = est(cd, sku);
  if (!x) return null;
  const unidades = x.cobertura * mediaRegiao(sku, UF[ufId].regiao) / 30;
  const usoDia = demandaRegiao(sku, UF[ufId].regiao, mes) / 30;
  return usoDia > 0 ? unidades / usoDia : null;
}
export function statusCobertura(sku, dias) {
  if (dias == null) return 'neutro';
  const s = SKU[sku];
  return dias < s.min * 0.6 ? 'critico' : dias < s.min ? 'atencao' : dias > s.max * 1.6 ? 'atencao' : 'ok';
}
// quantos dias antes do pico o estoque precisa começar a subir: o lead time do item até o CD da região
const LEAD_REGIAO = { SE: 0, S: 2, NE: 6, CO: 2, N: 18 };
export function preparoPico(sku, reg) {
  const idx = SAZONAL[FAMILIA[sku]][reg], pico = idx.indexOf(Math.max(...idx));
  const lead = (SKU[sku].origem === 'br' ? 20 : SKU[sku].origem === 'fab-asia' ? 75 : SKU[sku].origem === 'fab-europa' ? 30 : 15) + LEAD_REGIAO[reg];
  const meses = Math.ceil(lead / 30);
  return { pico: pico + 1, indice: idx[pico], lead, comecar: ((pico - meses + 12) % 12) + 1 };
}

// ---------- validade: quanto da vida útil sobra quando o produto chega ao cliente ----------
// meses de validade de cada item; o instrumental cirúrgico não vence
export const VALIDADE_MESES = { 'FAR-01': 36, 'FAR-02': 36, 'FAR-03': 24, 'FAR-04': 24, 'FAR-05': 12, 'FAR-06': 24, 'MED-01': 60, 'MED-02': 60, 'MED-03': 36, 'MED-04': null, 'MED-05': 36,
  'CON-01': 24, 'CON-02': 24, 'CON-03': 24, 'CON-04': 24 };
// o mínimo de vida útil que cada cliente aceita na entrega (o que muitos chamam de shelf life remanescente)
export const VIDA_MINIMA = { hospital: 0.75, governo: 0.75, rede: 0.66, distribuidor: 0.66, consumidor: 0.5 };
const DIAS_ATE_CD = { br: 20, 'fab-asia': 75, 'fab-europa': 16, 'fab-america': 13 }; // da produção até o CD nacional, em dias
const DIAS_CD_REGIAO = { SE: 2, S: 3, NE: 8, CO: 3, N: 22 };
export function validadeNaEntrega(sku, ufId, mes = 12) {
  const v = VALIDADE_MESES[sku];
  if (!v) return null;
  const reg = UF[ufId].regiao, x = est(CD_DA_REGIAO[reg], sku);
  const noCd = x ? coberturaUf(sku, ufId, mes) / 2 : 30;
  // a vacina é comprada para a campanha: o lote do Norte, que só sai no segundo semestre, chega mais velho se vier na mesma compra
  const espera = FAMILIA[sku] === 'vacina' ? Math.max(0, (preparoPico(sku, reg).pico - 4) * 30) : 0;
  const idade = DIAS_ATE_CD[SKU[sku].origem] + DIAS_CD_REGIAO[reg] + Math.min(noCd, 120) + espera;
  return Math.max(0, 1 - idade / (v * 30.4));
}
export function statusValidade(sku, sobra) {
  if (sobra == null) return 'neutro';
  const min = SKU[sku].bu === 'medtech' || FAMILIA[sku] === 'vacina' ? VIDA_MINIMA.hospital : VIDA_MINIMA.rede;
  return sobra < min - 0.1 ? 'critico' : sobra < min ? 'atencao' : 'ok';
}

// ---------- quando falta produto: como dividir o que chegou entre as regiões ----------
// proporcional: cada região recebe a mesma fração da demanda (fair share)
// cobertura: o produto vai primeiro para quem tem menos dias de estoque, até igualar
// prioridade: hospital e governo primeiro (vacina e MedTech), depois o varejo, pela curva ABC da região
export const REGRAS = {
  proporcional: t({ nome: 'Proporcional à demanda', oque: 'Cada região recebe a mesma fração do que pediu. É simples e parece justo, mas quem já estava com pouco estoque continua pior.' },
    { nome: 'Proportional to demand', oque: 'Each region gets the same share of what it asked for. Simple and looks fair, but whoever was already low on stock stays worse off.' }),
  cobertura: t({ nome: 'Igualar a cobertura', oque: 'O produto vai primeiro para quem tem menos dias de estoque, até todas as regiões ficarem com a mesma cobertura. É o que o IBP faz no deployment.' },
    { nome: 'Equalize cover', oque: 'Product goes first to whoever has the fewest days of stock, until every region has the same cover. This is what IBP does in deployment.' }),
  prioridade: t({ nome: 'Prioridade por canal', oque: 'Hospital e campanha pública primeiro, varejo depois. Protege o paciente, mas a rede de farmácias da região fica sem.' },
    { nome: 'Priority by channel', oque: 'Hospitals and public campaigns first, retail after. It protects patients, but the region’s pharmacy chains go without.' })
};
const PESO_INST = { SE: 0.42, S: 0.34, NE: 0.5, CO: 0.4, N: 0.62 }; // parte da demanda que é de hospital e governo em cada região
export function alocar(sku, mes, oferta, regra) { // oferta: fração da demanda do Brasil que chegou (0 a 1)
  const dem = Object.fromEntries(REG.map(r => [r, demandaRegiao(sku, r, mes)]));
  const estq = Object.fromEntries(REG.map(r => { const x = est(CD_DA_REGIAO[r], sku); return [r, x ? x.cobertura * mediaRegiao(sku, r) / 30 : 0]; }));
  const total = soma(REG, r => dem[r]), disp = total * oferta;
  const rec = Object.fromEntries(REG.map(r => [r, 0]));
  if (regra === 'proporcional') REG.forEach(r => { rec[r] = dem[r] * oferta; });
  else if (regra === 'cobertura') {
    // enche por níveis de cobertura (dias): procura o nível em que o que chegou acaba
    const dias = n => soma(REG, r => Math.max(0, n * dem[r] / 30 - estq[r]));
    let lo = 0, hi = 365;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (dias(m) > disp) hi = m; else lo = m; }
    REG.forEach(r => { rec[r] = Math.max(0, lo * dem[r] / 30 - estq[r]); });
  } else {
    const inst = Object.fromEntries(REG.map(r => [r, dem[r] * PESO_INST[r]]));
    const totInst = soma(REG, r => inst[r]);
    const k1 = Math.min(1, disp / totInst);
    REG.forEach(r => { rec[r] = inst[r] * k1; });
    const sobra = disp - soma(REG, r => rec[r]);
    if (sobra > 0) { const resto = soma(REG, r => dem[r] - inst[r]); REG.forEach(r => { rec[r] += (dem[r] - inst[r]) / resto * sobra; }); }
  }
  return REG.map(r => {
    const atende = dem[r] > 0 ? Math.min(1, rec[r] / dem[r]) : 1;
    const cob = dem[r] > 0 ? (estq[r] + rec[r]) / (dem[r] / 30) : 0;
    return { regiao: r, demanda: dem[r], recebe: rec[r], atende, cobertura: cob, status: atende >= 0.95 ? 'ok' : atende >= 0.8 ? 'atencao' : 'critico' };
  });
}

// ---------- o que o mapa diz, em frases ----------
export function leituras(sku, lg) {
  const s = SKU[sku], nome = s.nome[lg], M = MESES_CURTOS[lg];
  const picos = REG.map(r => ({ r, ...preparoPico(sku, r) }));
  const out = [];
  const meses = [...new Set(picos.map(p => p.pico))];
  if (meses.length > 1) {
    const cedo = picos.reduce((a, b) => (a.pico <= b.pico ? a : b)), tarde = picos.reduce((a, b) => (a.pico >= b.pico ? a : b));
    out.push(lg === 'en' ? `${nome} peaks in ${M[cedo.pico - 1]} in the ${REGIOES[cedo.r].en} and only in ${M[tarde.pico - 1]} in the ${REGIOES[tarde.r].en}: one national plan does not fit both.`
      : `${nome} tem pico em ${M[cedo.pico - 1]} no ${REGIOES[cedo.r].pt} e só em ${M[tarde.pico - 1]} no ${REGIOES[tarde.r].pt}: um plano único para o Brasil não serve aos dois.`);
  }
  const forte = picos.reduce((a, b) => (a.indice >= b.indice ? a : b));
  if (forte.indice > 1.2) out.push(lg === 'en' ? `In the ${REGIOES[forte.r].en}, ${M[forte.pico - 1]} sells ${Math.round(forte.indice * 100)}% of an average month. With a ${forte.lead}-day lead time to the regional DC, stock has to start rising in ${M[forte.comecar - 1]}.`
    : `No ${REGIOES[forte.r].pt}, ${M[forte.pico - 1]} vende ${Math.round(forte.indice * 100)}% de um mês médio. Com ${forte.lead} dias de lead time até o CD da região, o estoque tem que começar a subir em ${M[forte.comecar - 1]}.`);
  const val = REG.map(r => ({ r, v: validadeNaEntrega(sku, UFS.find(u => u.regiao === r).uf, preparoPico(sku, r).pico) })).filter(x => x.v != null);
  if (val.length) {
    const pior = val.reduce((a, b) => (a.v <= b.v ? a : b));
    const st = statusValidade(sku, pior.v);
    if (st !== 'ok') out.push(lg === 'en' ? `In the ${REGIOES[pior.r].en}, only ${Math.round(pior.v * 100)}% of the shelf life is left on delivery: below what the customer accepts. That region needs its own batch, closer to the season.`
      : `No ${REGIOES[pior.r].pt}, sobra só ${Math.round(pior.v * 100)}% da validade na entrega: abaixo do que o cliente aceita. Essa região precisa de um lote próprio, mais perto da estação.`);
  }
  const c = classeDe(sku);
  out.push(lg === 'en' ? `National ABC class ${c.abc}${c.xyz}: ${Math.round(c.parte * 100)}% of the year’s revenue, with ${c.xyz === 'X' ? 'stable' : c.xyz === 'Y' ? 'seasonal' : 'very irregular'} demand.`
    : `Classe ${c.abc}${c.xyz} na curva do Brasil: ${Math.round(c.parte * 100)}% da receita do ano, com demanda ${c.xyz === 'X' ? 'estável' : c.xyz === 'Y' ? 'sazonal' : 'muito irregular'}.`);
  return out;
}

export const UI_REGIOES = {
  pt: { modo: 'Estados', titulo: 'O Brasil por estado: demanda, sazonalidade, ABC e validade', intro: 'Cada estado é pintado pela leitura escolhida e a coluna no meio dele é a demanda do mês. Clique em qualquer ponto de um estado para abrir o cartão dele e passe pelos meses para ver a estação andar pelo país.',
    item: 'Item', todos: 'Todos os itens (em R$)', todosFiltro: 'Itens do filtro (em R$)', leitura: 'Leitura', mes: 'Mês', tocar: 'Passar o ano', parar: 'Parar',
    leituras: { demanda: 'Pico x média do ano', cobertura: 'Cobertura se o estoque não subir', validade: 'Validade na entrega' },
    legenda: { demanda: ['Mês normal', 'Acima da média', 'Pico'], cobertura: ['Na faixa', 'Fora da faixa', 'Abaixo de 60% do mínimo'], validade: ['Aceita pelo cliente', 'No limite', 'Recusada'] },
    regioes: 'Regiões', abc: 'Curva ABC e XYZ', abcRegiao: 'na região', brasil: 'Brasil', receitaAno: 'receita do ano', oQueDiz: 'O que o mapa diz', alocacao: 'Falta de produto: como dividir',
    alocIntro: 'Chegou menos do que o Brasil pediu. Escolha quanto chegou e a regra: o mapa mostra quanto cada região recebe e quanto atende.', oferta: 'Chegou', daDemanda: 'da demanda', regra: 'Regra',
    recebe: 'recebe', atende: 'atende', cobertura: 'cobertura', dias: 'dias', un: 'un.', semValidade: 'Este item não vence.', ufTitulo: 'Estado', demandaMes: 'Demanda no mês', parteBrasil: 'Parte do Brasil', indice: 'Mês x média', cd: 'Atendido pelo', coberturaMes: 'Cobertura no mês', validadeEntrega: 'Validade na entrega', minimo: 'mínimo aceito', pico: 'Pico', comecar: 'Começar a subir o estoque em' },
  en: { modo: 'States', titulo: 'Brazil by state: demand, seasonality, ABC and shelf life', intro: 'Each state is painted by the chosen reading and the column in its middle is the month’s demand. Click anywhere in a state to open its card, and step through the months to watch the season move across the country.',
    item: 'Item', todos: 'All items (in R$)', todosFiltro: 'Filtered items (in R$)', leitura: 'Reading', mes: 'Month', tocar: 'Play the year', parar: 'Stop',
    leituras: { demanda: 'Peak x yearly average', cobertura: 'Cover if stock does not rise', validade: 'Shelf life on delivery' },
    legenda: { demanda: ['Normal month', 'Above average', 'Peak'], cobertura: ['In range', 'Out of range', 'Below 60% of minimum'], validade: ['Accepted by the customer', 'At the limit', 'Rejected'] },
    regioes: 'Regions', abc: 'ABC and XYZ curve', abcRegiao: 'in the region', brasil: 'Brazil', receitaAno: 'revenue in the year', oQueDiz: 'What the map says', alocacao: 'Short supply: how to split it',
    alocIntro: 'Less arrived than Brazil asked for. Choose how much arrived and the rule: the map shows how much each region gets and how much it fills.', oferta: 'Arrived', daDemanda: 'of demand', regra: 'Rule',
    recebe: 'gets', atende: 'fills', cobertura: 'cover', dias: 'days', un: 'units', semValidade: 'This item does not expire.', ufTitulo: 'State', demandaMes: 'Demand this month', parteBrasil: 'Share of Brazil', indice: 'Month x average', cd: 'Served by', coberturaMes: 'Cover this month', validadeEntrega: 'Shelf life on delivery', minimo: 'minimum accepted', pico: 'Peak', comecar: 'Start raising stock in' }
};
