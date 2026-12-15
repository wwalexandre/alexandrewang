// Gera os CSVs do Power BI em dados/mapa-sop/ a partir dos mesmos dados do site.
// Rodar com: node scripts/gerar_csv_mapa.mjs
// Formato brasileiro: separador ; , vírgula decimal, UTF-8 com BOM e CRLF (abre certo no Excel e no Power BI em pt-BR).
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { BUS, LOCAIS, ROTAS, SKUS_REDE, ESTOQUES, CONSIGNADO, KPI_DEF, KPI_MENSAL, CENARIOS_REDE, simularRede, financeiro, INCOTERMS, DOCUMENTOS, documentosDaRota } from '../assets/js/pcp-rede.js';

import * as GR from '../assets/js/pcp-regioes.js';
import * as FL from '../assets/js/pcp-filtro.js';
import * as IB from '../assets/js/pcp-ibp.js';
import { CANAIS_VENDA } from '../assets/js/pcp-canais.js';
export const PASTA = new URL('../dados/mapa-sop/', import.meta.url);

const campo = v => {
  const s = v === undefined || v === null ? '' : typeof v === 'boolean' ? (v ? '1' : '0') : typeof v === 'number' ? String(v).replace('.', ',') : String(v);
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const csv = (cabecalho, linhas) => '﻿' + [cabecalho, ...linhas].map(l => l.map(campo).join(';')).join('\r\n') + '\r\n';
const r3 = v => Math.round(v * 1000) / 1000;

// valores de cada controle que viram linhas em cenarios.csv (o Power BI filtra por eles)
const GRADE = {
  navio: [{ param: 'atraso', valores: [2, 7, 14, 21, 30] }],
  greve: [{ param: 'dias', valores: [0, 5, 10, 15, 20] }],
  pico: ['SE', 'S', 'NE', 'CO', 'N'].map(regiao => ({ param: 'aumento', valores: [0, 20, 40, 60, 80], fixo: { regiao }, onde: regiao })),
  capacidade: [{ param: 'parada', valores: [0, 1, 2, 3] }, { param: 'demanda', valores: [10, 20] }],
  consignacao: ['hosp-recife', 'hosp-sp1', 'hosp-manaus'].map(hospital => ({ param: 'urgentes', valores: [0, 2, 4, 6], fixo: { hospital }, onde: hospital }))
};

export function gerarCsvs() {
  const fin = Object.fromEntries(financeiro().map(f => [f.bu, f]));
  const cenarios = [], impacto = [];
  for (const c of CENARIOS_REDE) {
    for (const g of GRADE[c.id]) {
      for (const valor of g.valores) {
        for (const mitigar of [false, true]) {
          const r = simularRede(c.id, { ...g.fixo, [g.param]: valor, mitigar });
          const chave = [c.id, g.onde || '', g.param, valor, mitigar ? 1 : 0].join('|');
          cenarios.push([chave, c.id, c.nome.pt, c.nome.en, g.param, valor, g.onde || '', mitigar, c.mitigacao.pt, c.mitigacao.en, r.otif, r.cobertura, r.custoExtra, r.receitaRisco, r.status.otif, r.status.cobertura]);
          for (const [id, status] of Object.entries(r.locais)) impacto.push([chave, 'local', id, status]);
          for (const [id, status] of Object.entries(r.rotas)) impacto.push([chave, 'rota', id, status]);
        }
      }
    }
  }
  return {
    'locais.csv': csv(['local_id', 'tipo', 'nome_pt', 'nome_en', 'cidade', 'pais', 'regiao', 'lat', 'lon', 'cd_id'],
      LOCAIS.map(l => [l.id, l.tipo, l.nome.pt, l.nome.en, l.cidade, l.pais, l.regiao, l.lat, l.lon, l.cd])),
    'rotas.csv': csv(['rota_id', 'de_id', 'para_id', 'modal', 'transito_dias', 'lead_time_dias', 'atraso_dias', 'frete_mes_reais', 'distancia_km', 'ativa', 'cargas', 'peso_mes_kg', 'incoterm', 'local_incoterm'],
      ROTAS.map(r => [r.id, r.de, r.para, r.modal, r.transito, r.lead, r.atraso, r.freteMes, r.distKm, r.ativa, r.cargas.join(', '), r.pesoMes || '', r.incoterm || '', r.localIncoterm ? r.localIncoterm.pt : ''])),
    'incoterms.csv': csv(['incoterm', 'grupo', 'nome', 'vendedor_paga_ate_parada', 'risco_passa_na_parada', 'seguro_obrigatorio', 'so_navio'],
      Object.entries(INCOTERMS).map(([k, i]) => [k, i.grupo, i.nome, i.custo, i.risco, i.seguro || '', i.soMar])),
    'documentos.csv': csv(['documento_id', 'nome_pt', 'nome_en', 'quem_emite', 'o_que_e_pt', 'o_que_e_en'],
      Object.entries(DOCUMENTOS).map(([k, d]) => [k, d.nome.pt, d.nome.en, d.emite, d.oque.pt, d.oque.en])),
    'rotas_documentos.csv': csv(['rota_id', 'ordem', 'documento_id'],
      ROTAS.flatMap(r => documentosDaRota(r.id).map((d, i) => [r.id, i + 1, d]))),
    'bus.csv': csv(['bu_id', 'nome_pt', 'nome_en', 'cor', 'receita_mes_reais', 'custo_mes_reais', 'orcamento_mes_reais'],
      BUS.map(b => [b.id, b.nome.pt, b.nome.en, b.cor, fin[b.id].receita, fin[b.id].custo, fin[b.id].orcamento])),
    'skus.csv': csv(['sku_id', 'bu_id', 'nome_pt', 'nome_en', 'origem_id', 'unidade', 'custo_reais', 'preco_reais', 'demanda_mes', 'cobertura_min_dias', 'cobertura_max_dias', 'consignado', 'cadeia_fria'],
      SKUS_REDE.map(s => [s.id, s.bu, s.nome.pt, s.nome.en, s.origem === 'br' ? 'fabrica-anapolis' : s.origem, s.unidade, s.custo, s.preco, s.demandaMes, s.min, s.max, s.consignado, s.cadeiaFria])),
    'estoques.csv': csv(['local_id', 'sku_id', 'tipo_estoque', 'quantidade', 'demanda_dia', 'cobertura_dias', 'valor_custo_reais', 'vence_90_dias'],
      [...ESTOQUES.map(e => [e.local, e.sku, 'cd', e.quantidade, r3(e.demandaDia), e.cobertura, e.valor, e.vence90d]),
        ...CONSIGNADO.map(e => [e.local, e.sku, 'consignado', e.quantidade, r3(e.consumoMes / 30), e.cobertura, e.valor, e.vence90d])]),
    'kpis.csv': csv(['kpi_id', 'nivel', 'classe', 'unidade', 'sentido', 'meta', 'minimo', 'maximo', 'tolerancia', 'faixa_por_bu', 'nome_pt', 'nome_en', 'o_que_pt', 'o_que_en', 'formula_pt', 'formula_en', 'dono_pt', 'dono_en', 'decisao_pt', 'decisao_en', 'sap'],
      Object.values(KPI_DEF).map(k => [k.id, k.nivel, k.classe, k.un, k.sentido, k.meta, k.min, k.max, k.tol,
        k.porBu ? Object.entries(k.porBu).map(([bu, [a, b]]) => bu + ' ' + a + ' a ' + b).join(', ') : '',
        k.pt.nome, k.en.nome, k.pt.oque, k.en.oque, k.pt.formula, k.en.formula, k.pt.dono, k.en.dono, k.pt.decisao, k.en.decisao, k.sap])),
    'kpis_mensais.csv': csv(['data', 'mes', 'nivel', 'local_id', 'bu_id', 'kpi_id', 'valor', 'peso'],
      KPI_MENSAL.map(r => [r.data, r.mes, KPI_DEF[r.kpi].nivel, r.local, r.bu, r.kpi, r.valor, r.peso])),
    'cenarios.csv': csv(['chave', 'cenario_id', 'nome_pt', 'nome_en', 'parametro', 'valor', 'regiao_ou_local', 'com_acao', 'acao_pt', 'acao_en', 'otif', 'cobertura_dias', 'custo_extra_reais', 'receita_risco_reais', 'status_otif', 'status_cobertura'], cenarios),
    'cenarios_impacto.csv': csv(['chave', 'tipo', 'id', 'status'], impacto),
    // estados: dimensão e fato mensal (demanda, índice do mês, cobertura e validade na entrega)
    'ufs.csv': csv(['uf', 'nome', 'regiao', 'cd_id', 'lat', 'lon', 'populacao_mi'], GR.UFS.map(u => [u.uf, u.nome, u.regiao, GR.CD_DA_REGIAO[u.regiao], u.lat, u.lon, u.pop])),
    'demanda_uf_mensal.csv': csv(['uf', 'sku_id', 'mes', 'demanda_un', 'demanda_reais', 'indice_mes', 'cobertura_dias', 'validade_na_entrega'],
      GR.UFS.flatMap(u => SKUS_REDE.flatMap(sk => Array.from({ length: 12 }, (_, i) => {
        const m = i + 1, c = GR.coberturaUf(sk.id, u.uf, m), v = GR.validadeNaEntrega(sk.id, u.uf, m);
        return [u.uf, sk.id, m, r3(GR.demanda(sk.id, u.uf, m)), Math.round(GR.demandaReais(sk.id, u.uf, m)), GR.indiceMes(sk.id, u.regiao, m), c == null ? '' : r3(c), v == null ? '' : r3(v)];
      })))),
    // curva ABC/XYZ do Brasil e de cada região
    'curva_abc.csv': csv(['escopo', 'sku_id', 'receita_ano_reais', 'parte', 'acumulada', 'abc', 'xyz', 'coef_variacao'],
      ['BR', ...GR.REG].flatMap(e => GR.curvaABC(e === 'BR' ? null : e).map(l => [e, l.sku, Math.round(l.receita), r3(l.parte), r3(l.acumulada), l.abc, l.xyz, r3(l.cv)]))),
    // canal x item x estratégia: a mesma tabela que o filtro do mapa usa
    'canais_itens.csv': csv(['canal_id', 'canal_pt', 'canal_en', 'sku_id', 'estrategia'],
      CANAIS_VENDA.flatMap(c => FL.SKUS_DO_CANAL[c.id].flatMap(sk => FL.estrategiasNoCanal(sk, c.id).map(e => [c.id, FL.UI_FILTRO.pt.canais[c.id], FL.UI_FILTRO.en.canais[c.id], sk, e])))),
    // RACI do ciclo de IBP e das decisões do mapa (uma linha por atividade e time)
    'raci.csv': csv(['atividade_id', 'grupo', 'atividade_pt', 'atividade_en', 'modulo_ibp', 'time_id', 'time_pt', 'time_en', 'papel'],
      IB.RACI.flatMap(l => IB.TIMES.filter(x => l.papeis[x.id]).map(x => [l.id, l.grupo, l.atividade.pt, l.atividade.en, IB.MODULOS.find(m => m.id === l.modulo).nome, x.id, x.nome.pt, x.nome.en, l.papeis[x.id]])))
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(PASTA, { recursive: true });
  for (const [nome, texto] of Object.entries(gerarCsvs())) {
    writeFileSync(new URL(nome, PASTA), texto);
    console.log(nome + ': ' + (texto.trimEnd().split('\r\n').length - 1) + ' linhas');
  }
}
