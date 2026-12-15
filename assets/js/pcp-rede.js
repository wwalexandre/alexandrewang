// A rede do mapa 3D do S&OP e IBP: a multinacional de saúde inventada vista de fora da fábrica.
// Mundo (3 fábricas do grupo e rotas), Brasil (fábrica, CDs, portos, aeroportos, clientes e consignação),
// as 3 BUs com SKUs e estoques, métricas, indicadores e KPIs com 12 meses e os cenários de rede.
// Tudo fictício. Sem DOM: serve ao site, ao teste e ao gerador dos CSVs do Power BI (scripts/gerar_csv_mapa.mjs).
import { PRECO_CAIXA, SKU_FOCO, BLISTER, statusKpi, HIST, DEF_KPI } from './pcp-dados.js';

const t = (pt, en) => ({ pt, en });
const soma = (lista, f) => lista.reduce((s, x) => s + f(x), 0);
const r1 = v => Math.round(v * 10) / 10;
const r4 = v => Math.round(v * 10000) / 10000;

export const BUS = [
  { id: 'farma', nome: t('Farma', 'Pharma'), cor: '#3E8EF7', resumo: t('Comprimidos feitos no Brasil, mais oncológico, vacina da gripe refrigerada e antibiótico importados.', 'Tablets made in Brazil plus imported oncology, refrigerated flu vaccine and antibiotic.') },
  { id: 'medtech', nome: t('MedTech', 'MedTech'), cor: '#8B5CF6', resumo: t('Implantes e instrumentais importados, com estoque consignado nos hospitais.', 'Imported implants and instruments, with consignment stock at hospitals.') },
  { id: 'consumo', nome: t('Consumo', 'Consumer'), cor: '#22B391', resumo: t('Produtos de farmácia feitos no Brasil, vendidos para redes e distribuidores.', 'Pharmacy products made in Brazil, sold to chains and distributors.') }
];

// Parte da demanda do Brasil em cada região e o CD que atende cada uma (o CD nacional atende o Sudeste).
const REG = ['SE', 'S', 'NE', 'CO', 'N'];
const PARTE = { SE: 0.46, S: 0.17, NE: 0.2, CO: 0.09, N: 0.08 };
const CD_DA = { SE: 'cd-nacional', S: 'cd-sul', NE: 'cd-nordeste', CO: 'cd-centrooeste', N: 'cd-norte' };
const CDS = REG.map(r => CD_DA[r]);
export const REGIOES = { SE: t('Sudeste', 'Southeast'), S: t('Sul', 'South'), NE: t('Nordeste', 'Northeast'), CO: t('Centro-Oeste', 'Center-West'), N: t('Norte', 'North') };

// ---------- locais (latitude e longitude das cidades) ----------
const loc = (id, tipo, pt, en, cidade, pais, lat, lon, extra = {}) => ({ id, tipo, nome: t(pt, en), cidade, pais, lat, lon, ...extra });
const cli = (id, tipo, pt, en, cidade, regiao, lat, lon) => loc(id, tipo, pt + ' · ' + cidade, en + ' · ' + cidade, cidade, 'BR', lat, lon, { regiao, cd: CD_DA[regiao] });
// Nome da cidade na língua da página (só muda onde o nome em inglês é outro, como Antuérpia e Antwerp).
export const cidadeDe = (l, lg) => (lg === 'en' && l.cidadeEn) || l.cidade;
export const LOCAIS = [
  loc('fab-europa', 'fabrica-exterior', 'Fábrica do grupo na Europa', 'Group plant in Europe', 'Antuérpia', 'BE', 51.2194, 4.4025, { continente: 'Europa', cidadeEn: 'Antwerp' }),
  loc('fab-asia', 'fabrica-exterior', 'Fábrica do grupo na Ásia', 'Group plant in Asia', 'Suzhou', 'CN', 31.2989, 120.5853, { continente: 'Ásia' }),
  loc('fab-america', 'fabrica-exterior', 'Fábrica do grupo na América do Norte', 'Group plant in North America', 'Raleigh', 'US', 35.7796, -78.6382, { continente: 'América do Norte' }),

  loc('porto-santos', 'porto', 'Porto de Santos', 'Port of Santos', 'Santos', 'BR', -23.9832, -46.2999, { regiao: 'SE' }),
  loc('porto-itajai', 'porto', 'Porto de Itajaí', 'Port of Itajaí', 'Itajaí', 'BR', -26.9011, -48.6585, { regiao: 'S' }),
  loc('porto-suape', 'porto', 'Porto de Suape', 'Port of Suape', 'Ipojuca', 'BR', -8.3936, -34.9606, { regiao: 'NE' }),
  loc('porto-manaus', 'porto', 'Porto de Manaus', 'Port of Manaus', 'Manaus', 'BR', -3.1418, -60.0271, { regiao: 'N' }),
  loc('aero-guarulhos', 'aeroporto', 'Aeroporto de Guarulhos', 'Guarulhos Airport', 'Guarulhos', 'BR', -23.4356, -46.4731, { regiao: 'SE' }),
  loc('aero-viracopos', 'aeroporto', 'Aeroporto de Viracopos', 'Viracopos Airport', 'Campinas', 'BR', -23.0074, -47.1345, { regiao: 'SE' }),
  loc('aero-manaus', 'aeroporto', 'Aeroporto de Manaus', 'Manaus Airport', 'Manaus', 'BR', -3.0386, -60.0497, { regiao: 'N' }),

  loc('fabrica-anapolis', 'fabrica', 'Fábrica local: compressão, blister e embalagem', 'Local plant: tableting, blistering and packaging', 'Anápolis', 'BR', -16.3281, -48.953, { regiao: 'CO' }),
  loc('cd-nacional', 'cd-nacional', 'CD nacional', 'National DC', 'Cajamar', 'BR', -23.3556, -46.8769, { regiao: 'SE' }),
  loc('cd-sul', 'cd-regional', 'CD Sul', 'South DC', 'Curitiba', 'BR', -25.4284, -49.2733, { regiao: 'S' }),
  loc('cd-nordeste', 'cd-regional', 'CD Nordeste', 'Northeast DC', 'Recife', 'BR', -8.0476, -34.877, { regiao: 'NE' }),
  loc('cd-centrooeste', 'cd-regional', 'CD Centro-Oeste', 'Center-West DC', 'Brasília', 'BR', -15.7939, -47.8828, { regiao: 'CO' }),
  loc('cd-norte', 'cd-regional', 'CD Norte', 'North DC', 'Manaus', 'BR', -3.119, -60.0217, { regiao: 'N' }),

  cli('dist-saopaulo', 'distribuidor', 'Distribuidor D1', 'Distributor D1', 'São Paulo', 'SE', -23.5505, -46.6333),
  cli('dist-portoalegre', 'distribuidor', 'Distribuidor D2', 'Distributor D2', 'Porto Alegre', 'S', -30.0346, -51.2177),
  cli('dist-recife', 'distribuidor', 'Distribuidor D3', 'Distributor D3', 'Recife', 'NE', -8.12, -34.91),
  cli('dist-goiania', 'distribuidor', 'Distribuidor D4', 'Distributor D4', 'Goiânia', 'CO', -16.6869, -49.2648),
  cli('dist-belem', 'distribuidor', 'Distribuidor D5', 'Distributor D5', 'Belém', 'N', -1.4558, -48.4902),

  cli('rede-rio', 'rede', 'Rede de farmácias R1', 'Pharmacy chain R1', 'Rio de Janeiro', 'SE', -22.9068, -43.1729),
  cli('rede-belohorizonte', 'rede', 'Rede de farmácias R2', 'Pharmacy chain R2', 'Belo Horizonte', 'SE', -19.9167, -43.9345),
  cli('rede-curitiba', 'rede', 'Rede de farmácias R3', 'Pharmacy chain R3', 'Curitiba', 'S', -25.46, -49.29),
  cli('rede-salvador', 'rede', 'Rede de farmácias R4', 'Pharmacy chain R4', 'Salvador', 'NE', -12.9714, -38.5014),
  cli('rede-fortaleza', 'rede', 'Rede de farmácias R5', 'Pharmacy chain R5', 'Fortaleza', 'NE', -3.7319, -38.5267),

  cli('hosp-sp1', 'hospital', 'Hospital H01', 'Hospital H01', 'São Paulo', 'SE', -23.5614, -46.6559),
  cli('hosp-sp2', 'hospital', 'Hospital H02', 'Hospital H02', 'São Paulo', 'SE', -23.6, -46.64),
  cli('hosp-campinas', 'hospital', 'Hospital H03', 'Hospital H03', 'Campinas', 'SE', -22.9056, -47.0608),
  cli('hosp-rio', 'hospital', 'Hospital H04', 'Hospital H04', 'Rio de Janeiro', 'SE', -22.9519, -43.2105),
  cli('hosp-bh', 'hospital', 'Hospital H05', 'Hospital H05', 'Belo Horizonte', 'SE', -19.9245, -43.9352),
  cli('hosp-curitiba', 'hospital', 'Hospital H06', 'Hospital H06', 'Curitiba', 'S', -25.4372, -49.27),
  cli('hosp-portoalegre', 'hospital', 'Hospital H07', 'Hospital H07', 'Porto Alegre', 'S', -30.0277, -51.2287),
  cli('hosp-recife', 'hospital', 'Hospital H08', 'Hospital H08', 'Recife', 'NE', -8.06, -34.89),
  cli('hosp-salvador', 'hospital', 'Hospital H09', 'Hospital H09', 'Salvador', 'NE', -12.99, -38.51),
  cli('hosp-fortaleza', 'hospital', 'Hospital H10', 'Hospital H10', 'Fortaleza', 'NE', -3.75, -38.54),
  cli('hosp-brasilia', 'hospital', 'Hospital H11', 'Hospital H11', 'Brasília', 'CO', -15.7801, -47.9292),
  cli('hosp-manaus', 'hospital', 'Hospital H12', 'Hospital H12', 'Manaus', 'N', -3.1, -60.025)
];
const LOC = Object.fromEntries(LOCAIS.map(l => [l.id, l]));
const HOSPITAIS = LOCAIS.filter(l => l.tipo === 'hospital').map(l => l.id);

// ---------- SKUs e materiais ----------
const sku = (id, bu, pt, en, origem, unidade, custo, preco, demandaMes, min, max, extra = {}) =>
  ({ id, bu, nome: t(pt, en), origem, unidade, custo, preco, demandaMes, min, max, consignado: false, cadeiaFria: false, ...extra });
export const SKUS_REDE = [
  sku('FAR-01', 'farma', 'Analgésico 500 mg', 'Painkiller 500 mg', 'br', 'caixa', 170, PRECO_CAIXA, 7200, 18, 35),
  sku('FAR-02', 'farma', 'Anti-hipertensivo 50 mg', 'Blood pressure tablet 50 mg', 'br', 'caixa', 300, 780, 3600, 15, 30),
  sku('FAR-03', 'farma', 'Antidiabético 850 mg', 'Diabetes tablet 850 mg', 'br', 'caixa', 250, 610, 3000, 15, 30),
  sku('FAR-04', 'farma', 'Oncológico oral', 'Oral oncology drug', 'fab-europa', 'caixa', 1450, 2900, 420, 30, 75),
  sku('FAR-05', 'farma', 'Vacina da gripe (2 a 8 °C)', 'Flu vaccine (2 to 8 °C)', 'fab-europa', 'caixa', 760, 1850, 650, 20, 50, { cadeiaFria: true }),
  sku('FAR-06', 'farma', 'Antibiótico injetável', 'Injectable antibiotic', 'fab-asia', 'caixa', 320, 690, 1400, 25, 70),
  sku('MED-01', 'medtech', 'Kit de prótese de quadril', 'Hip implant kit', 'fab-america', 'kit', 5200, 14500, 210, 30, 90, { consignado: true }),
  sku('MED-02', 'medtech', 'Kit de prótese de joelho', 'Knee implant kit', 'fab-america', 'kit', 4900, 13800, 260, 30, 90, { consignado: true }),
  sku('MED-03', 'medtech', 'Stent coronário', 'Coronary stent', 'fab-europa', 'unidade', 1300, 3900, 900, 20, 60, { consignado: true }),
  sku('MED-04', 'medtech', 'Instrumental cirúrgico (jogo)', 'Surgical instrument set', 'fab-europa', 'jogo', 9800, 22000, 45, 30, 120),
  sku('MED-05', 'medtech', 'Descartáveis cirúrgicos', 'Surgical disposables', 'fab-asia', 'caixa', 110, 230, 3400, 25, 70),
  sku('CON-01', 'consumo', 'Vitamina C efervescente', 'Effervescent vitamin C', 'br', 'caixa', 280, 520, 2100, 15, 30),
  sku('CON-02', 'consumo', 'Pastilha para garganta', 'Throat lozenge', 'br', 'caixa', 200, 360, 900, 12, 28),
  sku('CON-03', 'consumo', 'Antiácido mastigável', 'Chewable antacid', 'br', 'caixa', 185, 340, 1300, 15, 30),
  sku('CON-04', 'consumo', 'Cálcio com vitamina D', 'Calcium with vitamin D', 'br', 'caixa', 300, 560, 1100, 15, 35)
];
const SKU = Object.fromEntries(SKUS_REDE.map(s => [s.id, s]));

export const MATERIAIS = [
  { id: 'IFA', nome: t('IFA (princípio ativo) do analgésico', 'Painkiller API (active ingredient)'), origem: 'fab-asia', destino: 'fabrica-anapolis', valorMes: 1100000 }
];
const IFA_DIAS = 12; // estoque de segurança do IFA na fábrica, em dias

// ---------- rotas ----------
// transito e lead em dias; freteMes em R$; cargas com os SKUs (ou o IFA) que cada rota traz de fora.
const rota = (id, de, para, modal, transito, lead, atraso, freteMes, distKm, ativa = true, cargas = []) =>
  ({ id, de, para, modal, transito, lead, atraso, freteMes, distKm, ativa, cargas });
export const ROTAS = [
  rota('r-eu-ar', 'fab-europa', 'aero-guarulhos', 'aviao', 2, 14, 0, 80000, 9600, true, ['FAR-04', 'FAR-05', 'MED-03']),
  rota('r-eu-mar', 'fab-europa', 'porto-santos', 'navio', 21, 45, 3, 14000, 10400, true, ['MED-04']),
  rota('r-as-mar', 'fab-asia', 'porto-santos', 'navio', 35, 75, 2, 38000, 20500, true, ['IFA', 'FAR-06', 'MED-05']),
  rota('r-as-ar', 'fab-asia', 'aero-guarulhos', 'aviao', 4, 18, 0, 0, 18800, false, ['IFA']),
  rota('r-na-ar', 'fab-america', 'aero-viracopos', 'aviao', 1, 12, 0, 180000, 7300, true, ['MED-01', 'MED-02']),

  rota('d-santos-cajamar', 'porto-santos', 'cd-nacional', 'rodoviario', 1, 1, 0, 95000, 125),
  rota('d-santos-anapolis', 'porto-santos', 'fabrica-anapolis', 'rodoviario', 2, 3, 0, 60000, 1050),
  rota('d-guarulhos-cajamar', 'aero-guarulhos', 'cd-nacional', 'rodoviario', 1, 1, 0, 30000, 45),
  rota('d-viracopos-cajamar', 'aero-viracopos', 'cd-nacional', 'rodoviario', 1, 1, 0, 35000, 85),
  rota('d-anapolis-cajamar', 'fabrica-anapolis', 'cd-nacional', 'rodoviario', 2, 2, 0, 180000, 920),
  rota('d-cajamar-sul', 'cd-nacional', 'cd-sul', 'rodoviario', 1, 1, 0, 90000, 420),
  rota('d-cajamar-nordeste', 'cd-nacional', 'cd-nordeste', 'rodoviario', 5, 6, 0, 260000, 2650),
  rota('d-cajamar-centrooeste', 'cd-nacional', 'cd-centrooeste', 'rodoviario', 2, 2, 0, 80000, 1000),
  rota('d-santos-manaus', 'porto-santos', 'porto-manaus', 'cabotagem', 16, 18, 0, 150000, 6100),
  rota('d-manaus-cd', 'porto-manaus', 'cd-norte', 'rodoviario', 1, 1, 0, 12000, 10),
  // rotas de emergência e de desvio, usadas só nos cenários
  rota('d-cajamar-manaus-ar', 'cd-nacional', 'aero-manaus', 'aviao', 1, 2, 0, 0, 2700, false),
  rota('d-itajai-cajamar', 'porto-itajai', 'cd-nacional', 'rodoviario', 1, 2, 0, 0, 540, false),
  rota('d-santos-suape', 'porto-santos', 'porto-suape', 'cabotagem', 6, 8, 0, 0, 2600, false),
  rota('d-suape-nordeste', 'porto-suape', 'cd-nordeste', 'rodoviario', 1, 1, 0, 0, 45, false)
];

// ---------- avião ou navio: peso, valor e o motivo de cada modal ----------
// Peso por unidade em kg, já com a embalagem de transporte (a caixa refrigerada da vacina pesa mais que o remédio).
export const PESO_UN = { 'FAR-04': 0.3, 'FAR-05': 1.2, 'FAR-06': 0.6, 'MED-01': 9, 'MED-02': 8, 'MED-03': 0.1, 'MED-04': 25, 'MED-05': 2.5 };
MATERIAIS[0].pesoMes = 6500; // kg de IFA por mês
export const pesoCarga = c => (c === 'IFA' ? MATERIAIS[0].pesoMes : Math.round((PESO_UN[c] || 0) * SKUS_REDE.find(x => x.id === c).demandaMes));
const MOTIVO_MODAL = {
  'r-eu-ar': t('Oncológico e stent valem muito por quilo, e a vacina precisa da cadeia fria de 2 a 8 °C: no avião a viagem é de 2 dias e o risco de perder o lote cai.',
    'The oncology drug and the stent are worth a lot per kilo, and the vaccine needs the 2 to 8 °C cold chain: by air the trip takes 2 days and the risk of losing the batch drops.'),
  'r-na-ar': t('Os kits de prótese são caros e ficam consignados nos hospitais: uma cirurgia marcada não espera 30 dias de navio.',
    'The implant kits are expensive and sit on consignment in hospitals: a scheduled surgery does not wait 30 days for a ship.'),
  'r-eu-mar': t('O instrumental cirúrgico é pesado, gira devagar e tem estoque de 30 a 120 dias: o navio sai muito mais barato e o prazo cabe.',
    'Surgical instruments are heavy, turn slowly and carry 30 to 120 days of stock: the ship is much cheaper and the lead time fits.'),
  'r-as-mar': t('IFA, antibiótico e descartáveis vêm em volume e valem pouco por quilo: o frete aéreo comeria a margem.',
    'API, antibiotic and disposables come in volume and are worth little per kilo: air freight would eat the margin.'),
  'r-as-ar': t('Rota de contingência: o IFA só vai de avião quando o navio atrasa demais e a fábrica está perto de parar.',
    'Contingency route: the API only flies when the ship is too late and the plant is close to stopping.')
};

// Frete de referência por kg, para comparar os modais: navio de contêiner cheio (Ásia) ou fracionado (Europa e EUA),
// avião normal e avião com contêiner ativo de 2 a 8 °C. Viagem de cada fábrica por modal, em dias.
export const FRETE_KG = { navio: { 'fab-asia': 2.4, 'fab-europa': 12, 'fab-america': 10 }, aviao: 45, aviaoFrio: 90 };
export const VIAGEM = { 'fab-europa': { navio: 21, aviao: 2 }, 'fab-asia': { navio: 35, aviao: 4 }, 'fab-america': { navio: 18, aviao: 1 } };

// ---------- Incoterms 2020 das rotas de importação ----------
// As paradas da viagem seguem o simulador de Incoterms do site: 0 fábrica, 1 transportador, 2 cais de origem, 3 a bordo, 4 destino, 5 descarregado.
// custo: até qual parada o vendedor paga o transporte | risco: em qual parada o risco passa para o comprador
export const INCOTERMS = {
  FCA: { grupo: 'F', nome: 'Free Carrier', custo: 1, risco: 1, seguro: null, soMar: false },
  FOB: { grupo: 'F', nome: 'Free On Board', custo: 3, risco: 3, seguro: null, soMar: true },
  CPT: { grupo: 'C', nome: 'Carriage Paid To', custo: 4, risco: 1, seguro: null, soMar: false },
  CIF: { grupo: 'C', nome: 'Cost, Insurance and Freight', custo: 4, risco: 3, seguro: 'C', soMar: true },
  DAP: { grupo: 'D', nome: 'Delivered at Place', custo: 4, risco: 4, seguro: null, soMar: false }
};
const INCOTERM_ROTA = {
  'r-eu-ar': ['DAP', t('Aeroporto de Guarulhos', 'Guarulhos Airport')],
  'r-eu-mar': ['FOB', t('Porto de Antuérpia', 'Port of Antwerp')],
  'r-as-mar': ['CIF', t('Porto de Santos', 'Port of Santos')],
  'r-as-ar': ['CPT', t('Aeroporto de Guarulhos', 'Guarulhos Airport')],
  'r-na-ar': ['FCA', t('Fábrica de Raleigh', 'Raleigh plant')]
};
ROTAS.forEach(r => {
  r.pesoMes = r.cargas.reduce((a, c) => a + pesoCarga(c), 0);
  if (MOTIVO_MODAL[r.id]) r.motivoModal = MOTIVO_MODAL[r.id];
  if (INCOTERM_ROTA[r.id]) { r.incoterm = INCOTERM_ROTA[r.id][0]; r.localIncoterm = INCOTERM_ROTA[r.id][1]; }
});

// ---------- documentos que viajam em cada trecho ----------
// emite: vendedor (fábrica do grupo), comprador (a filial brasileira), transportador, anvisa, cliente (o hospital)
const doc = (emite, pt, en, oquePt, oqueEn) => ({ emite, nome: t(pt, en), oque: t(oquePt, oqueEn) });
export const DOCUMENTOS = {
  invoice: doc('vendedor', 'Invoice comercial', 'Commercial invoice', 'Preço, quantidade, Incoterm e prazo de pagamento de cada item. É a base do valor aduaneiro.', 'Price, quantity, Incoterm and payment terms of each item. It is the basis of the customs value.'),
  packing: doc('vendedor', 'Packing list', 'Packing list', 'Volumes, pesos, lotes e validade de cada caixa. Tem que bater com a invoice.', 'Packages, weights, batches and expiry of each box. It has to match the invoice.'),
  coa: doc('vendedor', 'Certificado de análise (CoA)', 'Certificate of analysis (CoA)', 'O resultado do controle de qualidade de cada lote. Sem ele, o lote não é liberado aqui.', 'The quality control result of each batch. Without it, the batch is not released here.'),
  bl: doc('transportador', 'Conhecimento marítimo (B/L)', 'Bill of lading (B/L)', 'Recibo da carga a bordo e contrato do frete do navio. Quem tem o original retira a carga.', 'Receipt of the cargo on board and the sea freight contract. Whoever holds the original collects the cargo.'),
  awb: doc('transportador', 'Conhecimento aéreo (AWB)', 'Air waybill (AWB)', 'Contrato do frete aéreo. Não é título da carga, por isso a retirada é mais rápida que no navio.', 'The air freight contract. It is not a title to the goods, so pickup is faster than by sea.'),
  mercante: doc('transportador', 'CE Mercante', 'CE Mercante (sea cargo record)', 'Registro do conhecimento marítimo no sistema Mercante, usado para controlar a carga e o adicional de frete (AFRMM).', 'Record of the bill of lading in the Mercante system, used to track the cargo and the freight surcharge (AFRMM).'),
  temperatura: doc('transportador', 'Registro de temperatura', 'Temperature log', 'O relatório do data logger que viaja com a carga de 2 a 8 °C. Desvio fora da faixa bloqueia o lote.', 'The data logger report that travels with the 2 to 8 °C cargo. Any excursion blocks the batch.'),
  lpco: doc('anvisa', 'Anuência da Anvisa (LPCO)', 'Anvisa approval (LPCO)', 'A licença de importação de medicamento e produto para saúde no Portal Único. Sem ela a carga não sai do porto ou do aeroporto.', 'The import licence for medicines and medical devices in the Single Window. Without it the cargo does not leave the port or airport.'),
  duimp: doc('comprador', 'Declaração de importação (DUIMP)', 'Import declaration (DUIMP)', 'Registra a importação na Receita, calcula os impostos e libera a carga.', 'Registers the import with customs, calculates the duties and releases the cargo.'),
  nfeEntrada: doc('comprador', 'NF-e de entrada da importação', 'Import entry e-invoice (NF-e)', 'A nota que a filial brasileira emite para a mercadoria importada entrar no estoque. Ela acompanha a carga até o CD ou a fábrica.', 'The e-invoice the Brazilian subsidiary issues to bring the imported goods into stock. It travels with the cargo to the DC or plant.'),
  nfeTransf: doc('comprador', 'NF-e de transferência', 'Transfer e-invoice (NF-e)', 'A nota que acompanha a mercadoria entre a fábrica, os portos e os CDs da própria empresa.', 'The e-invoice that goes with the goods between the company’s own plant, ports and DCs.'),
  cte: doc('transportador', 'CT-e', 'CT-e (e-waybill)', 'O conhecimento de transporte eletrônico: o documento fiscal do frete, emitido pela transportadora.', 'The electronic waybill: the tax document of the freight, issued by the carrier.'),
  mdfe: doc('transportador', 'MDF-e', 'MDF-e (e-manifest)', 'O manifesto eletrônico que junta as notas e os CT-e da mesma viagem.', 'The electronic manifest that groups the e-invoices and waybills of one trip.'),
  nfeConsig: doc('comprador', 'NF-e de remessa em consignação', 'Consignment shipment e-invoice (NF-e)', 'Leva os kits para o hospital sem vender: o estoque continua da empresa até a cirurgia.', 'Takes the kits to the hospital without selling them: the stock stays with the company until surgery.'),
  usoHospital: doc('cliente', 'Relatório de uso do hospital', 'Hospital usage report', 'Diz quais kits foram usados em cada cirurgia. É o gatilho da venda e da reposição.', 'States which kits were used in each surgery. It triggers the sale and the refill.'),
  nfeVenda: doc('comprador', 'NF-e de venda do que foi usado', 'Sales e-invoice for what was used', 'Fatura só o que saiu do estoque consignado. O resto continua no hospital.', 'Bills only what left the consignment stock. The rest stays at the hospital.')
};
export const DOCS_CONSIGNACAO = ['nfeConsig', 'usoHospital', 'nfeVenda'];
export function documentosDaRota(id) {
  const r = ROTAS.find(x => x.id === id), de = LOCAIS.find(l => l.id === r.de);
  if (de.tipo === 'fabrica-exterior') {
    const frio = r.cargas.some(c => c !== 'IFA' && SKUS_REDE.find(x => x.id === c).cadeiaFria);
    return ['invoice', 'packing', 'coa', ...(r.modal === 'navio' ? ['bl', 'mercante'] : ['awb']), ...(frio ? ['temperatura'] : []), 'lpco', 'duimp', 'nfeEntrada'];
  }
  const nota = de.tipo === 'porto' || de.tipo === 'aeroporto' ? (r.modal === 'cabotagem' ? 'nfeTransf' : 'nfeEntrada') : 'nfeTransf';
  if (r.modal === 'cabotagem') return [nota, 'cte', 'mercante'];
  if (r.modal === 'aviao') return [nota, 'cte'];
  return [nota, 'cte', 'mdfe'];
}
const ROTA_CD = { S: 'd-cajamar-sul', NE: 'd-cajamar-nordeste', CO: 'd-cajamar-centrooeste', N: 'd-santos-manaus' };

// ---------- estoques ----------
// Dias de cobertura de cada SKU em [CD nacional, Sul, Nordeste, Centro-Oeste, Norte] em dezembro.
const COB = {
  'FAR-01': [15, 19, 7, 14, 6], 'FAR-02': [24, 22, 21, 19, 17], 'FAR-03': [26, 24, 22, 25, 12],
  'FAR-04': [48, 40, 35, 44, 30], 'FAR-05': [31, 24, 19, 27, 14], 'FAR-06': [28, 30, 22, 33, 17],
  'MED-01': [62, 55, 48, 58, 35], 'MED-02': [58, 52, 44, 50, 31], 'MED-03': [34, 30, 26, 38, 21],
  'MED-04': [88, 80, 75, 92, 60], 'MED-05': [40, 33, 24, 36, 18],
  'CON-01': [25, 27, 22, 24, 18], 'CON-02': [40, 46, 37, 44, 39], 'CON-03': [10, 11, 8, 9, 6], 'CON-04': [30, 31, 28, 33, 26]
};
// Fração do estoque que vence em até 90 dias (o resto fica em 1%).
const VENCE = { 'CON-02': [0.08, 0.1, 0.12, 0.09, 0.14], 'FAR-05': [0.03, 0.03, 0.05, 0.03, 0.08], 'FAR-06': [0.02, 0.02, 0.03, 0.02, 0.05] };
export const ESTOQUES = SKUS_REDE.flatMap(s => CDS.map((local, i) => {
  const demandaDia = s.demandaMes * PARTE[REG[i]] / 30;
  const quantidade = Math.round(COB[s.id][i] * demandaDia);
  return { local, sku: s.id, demandaDia: r4(demandaDia), quantidade, cobertura: r1(quantidade / demandaDia), valor: quantidade * s.custo, vence90d: Math.round(quantidade * (VENCE[s.id]?.[i] ?? 0.01)) };
}));
const estoque = (local, id) => ESTOQUES.find(x => x.local === local && x.sku === id);

// Cobertura em dias, pesada pelo custo: estoque em reais ÷ consumo de um dia em reais.
export function cobertura({ sku: id, local, bu } = {}) {
  const l = ESTOQUES.filter(x => (!id || x.sku === id) && (!local || x.local === local) && (!bu || SKU[x.sku].bu === bu));
  const dem = soma(l, x => x.demandaDia * SKU[x.sku].custo);
  return dem ? soma(l, x => x.quantidade * SKU[x.sku].custo) / dem : 0;
}

// Consignação: consumo por mês, meses de estoque e fração perto do vencimento de [quadril, joelho, stent].
const CONS = {
  'hosp-sp1': [[20, 26, 90], [3, 2.8, 2.6], [0.03, 0.01, 0.03]], 'hosp-sp2': [[14, 18, 70], [3.2, 3, 2.8], [0, 0.02, 0.04]],
  'hosp-campinas': [[8, 10, 40], [3, 3.1, 2.7], [0, 0, 0.03]], 'hosp-rio': [[14, 17, 70], [3.8, 3.6, 3.1], [0.06, 0.03, 0.07]],
  'hosp-bh': [[10, 14, 50], [3.1, 2.6, 2.9], [0, 0, 0.03]], 'hosp-curitiba': [[8, 10, 40], [3.4, 3.2, 3], [0, 0, 0.02]],
  'hosp-portoalegre': [[9, 11, 45], [3.2, 2.9, 2.8], [0.03, 0, 0.04]], 'hosp-recife': [[9, 6, 35], [1.4, 0.2, 1.8], [0, 0, 0.02]],
  'hosp-salvador': [[8, 9, 35], [2.6, 2.7, 2.4], [0, 0, 0.04]], 'hosp-fortaleza': [[6, 7, 30], [2.9, 2.8, 2.3], [0, 0.02, 0.02]],
  'hosp-brasilia': [[8, 9, 40], [3, 3, 2.7], [0, 0, 0.02]], 'hosp-manaus': [[4, 5, 20], [3.5, 3.2, 4.5], [0, 0, 0.22]]
};
const CONSIGNADOS = SKUS_REDE.filter(s => s.consignado).map(s => s.id);
export const CONSIGNADO = HOSPITAIS.flatMap(local => CONSIGNADOS.map((id, i) => {
  const [consumo, meses, vence] = CONS[local];
  const quantidade = Math.round(consumo[i] * meses[i]);
  return { local, sku: id, quantidade, consumoMes: consumo[i], cobertura: r1(quantidade / consumo[i] * 30), vence90d: Math.round(quantidade * vence[i]), valor: quantidade * SKU[id].custo };
}));
const consignado = (local, id) => CONSIGNADO.find(x => x.local === local && x.sku === id);

// Sell-in (o que a empresa vendeu ao cliente) e sell-out (o que o cliente vendeu), em R$ em dezembro.
export const CANAL = [
  ['dist-saopaulo', 4100000, 4000000], ['dist-portoalegre', 1300000, 1340000], ['dist-recife', 1650000, 1410000],
  ['dist-goiania', 700000, 690000], ['dist-belem', 550000, 500000], ['rede-rio', 1500000, 1620000],
  ['rede-belohorizonte', 1000000, 990000], ['rede-curitiba', 650000, 660000], ['rede-salvador', 800000, 740000], ['rede-fortaleza', 680000, 610000]
].map(([local, sellIn, sellOut]) => ({ local, sellIn, sellOut }));

// ---------- fechamento em valor ----------
export const ORCAMENTO = { farma: 11343000, medtech: 12490000, consumo: 2452000 }; // orçamento de dezembro, em R$
export function financeiro() {
  return BUS.map(b => {
    const l = SKUS_REDE.filter(s => s.bu === b.id);
    const receita = soma(l, s => s.demandaMes * s.preco), custo = soma(l, s => s.demandaMes * s.custo), orcamento = ORCAMENTO[b.id];
    return { bu: b.id, receita, custo, orcamento, gap: r1((receita / orcamento - 1) * 100), margem: r1((1 - custo / receita) * 100) };
  });
}
const FIN = Object.fromEntries(financeiro().map(f => [f.bu, f]));
const RECEITA_MES = soma(financeiro(), f => f.receita);

// ---------- dicionário de métricas, indicadores e KPIs ----------
// métrica mede, indicador mostra, KPI decide: só é KPI quem tem meta, dono e decisão.
const d = (nome, oque, formula, dono, decisao) => ({ nome, oque, formula, ...(dono ? { dono, decisao } : {}) });
const def = (id, nivel, classe, un, alvo, sap, pt, en) => ({ id, nivel, classe, un, ...alvo, sap, pt, en });
const doTopo = (nome, ref, lg) => ({ nome, ...DEF_KPI[ref][lg] });
const CONSIG_SAP = 'Consignação no SAP: reposição (KB), consumo (KE), retirada (KA), devolução (KR) e MB58 para o estoque no cliente';

export const KPI_DEF = Object.fromEntries([
  def('aderencia-grupo', 'mundo', 'kpi', '%', { sentido: 'maior', meta: 95, tol: 5 }, 'SAP IBP: plano de suprimentos contra as entradas (MIGO) dos pedidos entre empresas do grupo',
    d('Aderência das fábricas do grupo', 'Quanto do que foi pedido a cada fábrica do grupo chegou no prazo e completo.', 'Aderência = itens recebidos no prazo e completos ÷ itens pedidos', 'Planejamento de suprimentos', 'Cobrar a fábrica do grupo, remarcar o embarque ou passar para avião.'),
    d('Group plant adherence', 'How much of what was ordered from each group plant arrived on time and in full.', 'Adherence = items received on time and in full ÷ items ordered', 'Supply planning', 'Escalate with the group plant, reschedule the shipment or switch to air.')),
  def('atraso-chegada', 'mundo', 'kpi', 'dias', { sentido: 'menor', meta: 1, tol: 3 }, 'Data prometida do pedido entre empresas contra a previsão de chegada',
    d('Atraso da chegada', 'Dias entre a data prometida e a chegada ao porto ou aeroporto, na carga atual.', 'Atraso = data prevista de chegada - data prometida', 'Importação', 'Antecipar o próximo pedido, pedir frete aéreo ou mudar de porto.'),
    d('Arrival delay', 'Days between the promised date and arrival at the port or airport, for the current load.', 'Delay = expected arrival date - promised date', 'Import team', 'Bring the next order forward, ask for air freight or change ports.')),
  def('lead-time', 'mundo', 'indicador', 'dias', {}, 'Lead time do registro de informações de compra e do mestre de materiais',
    d('Lead time de importação', 'Do pedido ao estoque liberado no Brasil, somando produção, viagem, alfândega e qualidade.', 'Lead time = data de liberação - data do pedido'),
    d('Import lead time', 'From order to released stock in Brazil, adding production, transit, customs and quality.', 'Lead time = release date - order date')),
  def('custo-landed', 'mundo', 'indicador', '%', {}, 'Custo de aquisição com condições de frete, seguro e impostos no pedido de compra',
    d('Custo landed sobre a mercadoria', 'Quanto o item fica mais caro posto no Brasil, com frete, seguro, impostos de importação e despesas de porto.', '(frete + seguro + impostos + despesas) ÷ valor da mercadoria'),
    d('Landed cost over goods value', 'How much more the item costs once in Brazil, with freight, insurance, import taxes and port fees.', '(freight + insurance + taxes + fees) ÷ goods value')),
  def('estoque-transito', 'mundo', 'metrica', 'R$', {}, 'Estoque em trânsito entre empresas',
    d('Estoque em trânsito', 'Valor, a custo, do que já saiu da fábrica do grupo e ainda não chegou.', 'Soma do custo das cargas em viagem'),
    d('Stock in transit', 'Cost value of what has left the group plant and has not arrived yet.', 'Sum of the cost of the loads on the way')),
  def('frete-internacional', 'mundo', 'metrica', 'R$', {}, 'Custo de frete por remessa',
    d('Frete internacional no mês', 'Quanto se pagou de frete de fora para o Brasil no mês.', 'Soma do frete das rotas internacionais'),
    d('International freight in the month', 'Freight paid from abroad into Brazil in the month.', 'Sum of freight on international routes')),

  def('otif-cd', 'brasil', 'kpi', '%', { sentido: 'maior', meta: 95, tol: 5 }, 'Entregas do S/4HANA por centro, levadas ao SAP Analytics Cloud',
    d('OTIF por CD', 'Pedidos de clientes entregues no dia combinado e completos, por CD e BU.', 'OTIF = pedidos no prazo e completos ÷ pedidos entregues', 'Gerente do CD', 'Priorizar a reposição e ajustar o transporte da região.'),
    d('OTIF by DC', 'Customer orders delivered on the agreed day and in full, by DC and BU.', 'OTIF = on-time, in-full orders ÷ orders delivered', 'DC manager', 'Prioritise replenishment and adjust transport in the region.')),
  def('cobertura-cd', 'brasil', 'kpi', 'dias', { sentido: 'faixa', porBu: { farma: [20, 45], medtech: [30, 90], consumo: [15, 35] }, tol: 5 }, 'SAP IBP for Supply e MMBE: estoque e cobertura por centro',
    d('Cobertura por CD', 'Por quantos dias de venda o estoque do CD dura, em cada BU.', 'Cobertura = estoque a custo ÷ demanda diária a custo', 'Planejamento de distribuição', 'Transferir entre CDs, antecipar a reposição ou segurar a próxima remessa.'),
    d('Cover by DC', 'How many days of sales the DC stock lasts, in each BU.', 'Cover = stock at cost ÷ daily demand at cost', 'Distribution planning', 'Transfer between DCs, bring replenishment forward or hold the next shipment.')),
  def('risco-ruptura', 'brasil', 'indicador', 'itens', {}, 'Alertas de cobertura no SAP IBP',
    d('Itens abaixo da cobertura mínima', 'Quantos itens do CD estão abaixo do mínimo de cobertura.', 'Contagem dos itens com cobertura menor que o mínimo'),
    d('Items below minimum cover', 'How many items in the DC are below minimum cover.', 'Count of items with cover under the minimum')),
  def('ocupacao-cd', 'brasil', 'kpi', '%', { sentido: 'menor', meta: 85, tol: 5 }, 'Ocupação de posições no EWM ou WM',
    d('Ocupação do CD', 'Quanto das posições de porta-paletes está ocupado.', 'Ocupação = posições usadas ÷ posições disponíveis', 'Gerente do CD', 'Abrir armazém de apoio, antecipar a expedição ou segurar a entrada.'),
    d('DC space usage', 'How much of the pallet positions are in use.', 'Usage = positions used ÷ positions available', 'DC manager', 'Open overflow storage, ship earlier or hold inbound.')),
  def('frete-caixa', 'brasil', 'indicador', 'R$', {}, 'Custo de transporte por remessa',
    d('Frete de distribuição por caixa', 'Frete pago para levar cada caixa até a região.', 'Frete por caixa = frete do mês ÷ caixas expedidas'),
    d('Distribution freight per case', 'Freight paid to move each case to the region.', 'Freight per case = monthly freight ÷ cases shipped')),
  def('consignado-valor', 'brasil', 'metrica', 'R$', {}, CONSIG_SAP,
    d('Estoque consignado nos hospitais', 'Valor, a custo, dos kits que já estão no hospital e ainda são da empresa.', 'Soma da quantidade consignada × custo'),
    d('Consignment stock at hospitals', 'Cost value of the kits already at the hospital and still owned by the company.', 'Sum of consigned quantity × cost')),
  def('consignado-giro', 'brasil', 'kpi', 'x', { sentido: 'maior', meta: 4, tol: 1 }, CONSIG_SAP,
    d('Giro da consignação', 'Quantas vezes por ano o estoque no hospital é usado e reposto.', 'Giro = consumo de 12 meses a custo ÷ estoque consignado a custo', 'Supply chain de MedTech', 'Recolher kits parados e levar para quem consome mais.'),
    d('Consignment turns', 'How many times a year the hospital stock is used and replaced.', 'Turns = 12-month consumption at cost ÷ consigned stock at cost', 'MedTech supply chain', 'Pull idle kits back and move them to who uses more.')),
  def('consignado-vencimento', 'brasil', 'kpi', '%', { sentido: 'menor', meta: 5, tol: 3 }, 'Lote e validade: MSC3N e MB5M',
    d('Consignado perto do vencimento', 'Parte do estoque no hospital que vence em até 90 dias.', 'Valor que vence em 90 dias ÷ valor consignado', 'Supply chain de MedTech', 'Transferir o lote para o hospital de maior consumo antes de vencer.'),
    d('Consignment close to expiry', 'Share of hospital stock expiring within 90 days.', 'Value expiring within 90 days ÷ consigned value', 'MedTech supply chain', 'Move the lot to the highest-use hospital before it expires.')),
  def('sell-in', 'brasil', 'metrica', 'R$', {}, 'Faturamento ao cliente (VF05)',
    d('Sell-in', 'O que a empresa vendeu ao distribuidor ou à rede.', 'Soma do faturamento no mês'),
    d('Sell-in', 'What the company sold to the distributor or chain.', 'Sum of invoicing in the month')),
  def('sell-out', 'brasil', 'metrica', 'R$', {}, 'Dados de venda enviados pelo cliente',
    d('Sell-out', 'O que o distribuidor ou a rede vendeu adiante.', 'Soma da venda informada pelo cliente'),
    d('Sell-out', 'What the distributor or chain sold on.', 'Sum of sales reported by the customer')),
  def('sellin-sellout', 'brasil', 'indicador', 'x', {}, 'Comparação no SAP IBP ou no SAP Analytics Cloud',
    d('Sell-in sobre sell-out', 'Acima de 1, o cliente está acumulando estoque; abaixo de 1, está consumindo o que tinha.', 'Sell-in ÷ sell-out'),
    d('Sell-in over sell-out', 'Above 1, the customer is building stock; below 1, it is using what it had.', 'Sell-in ÷ sell-out')),

  def('wmape', 'ibp', 'kpi', '%', { sentido: 'menor', meta: 20, tol: 5 }, DEF_KPI['demanda.wmape'].chave,
    doTopo('WMAPE da previsão', 'demanda.wmape', 'pt'), doTopo('Forecast WMAPE', 'demanda.wmape', 'en')),
  def('bias', 'ibp', 'kpi', '%', { sentido: 'faixa', min: -5, max: 5, tol: 3 }, DEF_KPI['demanda.vies'].chave,
    doTopo('Bias da previsão', 'demanda.vies', 'pt'), doTopo('Forecast bias', 'demanda.vies', 'en')),
  def('fva', 'ibp', 'kpi', 'pp', { sentido: 'maior', meta: 0, tol: 3 }, DEF_KPI['demanda.fva'].chave,
    doTopo('FVA do ajuste', 'demanda.fva', 'pt'), doTopo('Adjustment FVA', 'demanda.fva', 'en')),
  def('gap-orcamento', 'ibp', 'kpi', '%', { sentido: 'faixa', min: -2, max: 2, tol: 3 }, 'SAP IBP: versão em valor contra o orçamento',
    d('Receita contra o orçamento', 'Quanto a receita do plano está acima ou abaixo do orçamento.', 'Gap = receita do plano ÷ orçamento - 1', 'Diretoria da BU com a controladoria', 'Rever preço, mix ou volume, ou assumir o gap no plano aprovado.'),
    d('Revenue against budget', 'How far the plan revenue is above or below budget.', 'Gap = plan revenue ÷ budget - 1', 'BU leadership with controlling', 'Review price, mix or volume, or accept the gap in the approved plan.')),
  def('margem', 'ibp', 'indicador', '%', {}, 'Relatório de resultado (KE30)',
    d('Margem bruta do plano', 'Quanto sobra da receita depois do custo do produto.', 'Margem = (receita - custo) ÷ receita'),
    d('Plan gross margin', 'What is left of revenue after product cost.', 'Margin = (revenue - cost) ÷ revenue')),
  def('receita', 'ibp', 'metrica', 'R$', {}, 'Versão em valor do SAP IBP',
    d('Receita do plano', 'Volume do plano vezes o preço.', 'Soma de volume × preço'),
    d('Plan revenue', 'Plan volume times price.', 'Sum of volume × price')),
  def('orcamento', 'ibp', 'metrica', 'R$', {}, 'Orçamento carregado no SAP IBP',
    d('Orçamento', 'Receita aprovada no orçamento do ano.', 'Valor do orçamento no mês'),
    d('Budget', 'Revenue approved in the annual budget.', 'Budget value in the month'))
].map(x => [x.id, x]));

// ---------- histórico de 12 meses (dezembro é o valor atual) ----------
// Variação pequena e sempre igual (sem sorteio), que some em dezembro.
const ruido = (semente, mes) => { const x = Math.sin(semente * 12.9898 + mes * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const semente = chave => [...chave].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 100003, 7);
const casas = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
export const KPI_MENSAL = [];
// desvios: quanto cada mês de janeiro a novembro ficava acima de dezembro
function serie(kpi, local, bu, dez, { desvios, fator, amp = 0, peso = 1, dec = 1, min = -Infinity } = {}) {
  const s = semente(kpi + local + bu);
  for (let m = 1; m <= 12; m++) {
    let v = dez;
    if (m < 12) v = (fator ? dez * fator[m - 1] : dez + (desvios ? desvios[m - 1] : 0)) + ruido(s, m) * amp;
    KPI_MENSAL.push({ mes: m, data: '2026-' + String(m).padStart(2, '0') + '-01', local, bu, kpi, valor: Math.max(min, casas(v, dec)), peso: Math.round(peso) || 1 });
  }
}
const doHist = ref => HIST[ref].map(v => v - HIST[ref][11]);
const CRESCE = [0.87, 0.85, 0.9, 0.91, 0.92, 0.9, 0.93, 0.95, 0.96, 0.97, 0.98, 1];

// mundo, por fábrica do grupo
const ADER = { 'fab-europa': 96.5, 'fab-asia': 86, 'fab-america': 97.2 };
const ADER_D = { 'fab-europa': [-1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1], 'fab-asia': [8, 7, 8, 6, 6, 5, 5, 4, 3, 2, 1], 'fab-america': [-1, -1, 0, -1, 0, 0, 1, 0, 0, 0, 0] };
const ATRASO_D = { 'fab-europa': [0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 2], 'fab-asia': [1, 0, 2, 1, 3, 2, 1, 2, 4, 3, 2], 'fab-america': [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0] };
const LANDED = { 'fab-europa': 21, 'fab-asia': 20, 'fab-america': 24 };
const valorMes = c => (c === 'IFA' ? MATERIAIS[0].valorMes : SKU[c].demandaMes * SKU[c].custo);
for (const f of LOCAIS.filter(l => l.tipo === 'fabrica-exterior')) {
  const rotas = ROTAS.filter(r => r.de === f.id && r.ativa);
  const importado = soma(rotas, r => soma(r.cargas, valorMes));
  const atraso = Math.max(...rotas.map(r => r.atraso));
  serie('aderencia-grupo', f.id, 'todas', ADER[f.id], { desvios: ADER_D[f.id], amp: 0.4, peso: importado });
  ATRASO_D[f.id].forEach((v, i) => KPI_MENSAL.push({ mes: i + 1, data: '2026-' + String(i + 1).padStart(2, '0') + '-01', local: f.id, bu: 'todas', kpi: 'atraso-chegada', valor: v, peso: Math.round(importado) }));
  KPI_MENSAL.push({ mes: 12, data: '2026-12-01', local: f.id, bu: 'todas', kpi: 'atraso-chegada', valor: atraso, peso: Math.round(importado) });
  serie('lead-time', f.id, 'todas', casas(soma(rotas, r => r.lead * soma(r.cargas, valorMes)) / importado, 0), { amp: 2, peso: importado, dec: 0 });
  serie('custo-landed', f.id, 'todas', LANDED[f.id], { amp: 1.2, peso: importado });
  serie('estoque-transito', f.id, 'todas', casas(soma(rotas, r => soma(r.cargas, valorMes) * r.transito / 30), 0), { fator: CRESCE, amp: 20000, dec: 0 });
  serie('frete-internacional', f.id, 'todas', soma(rotas, r => r.freteMes), { fator: CRESCE, amp: 8000, dec: 0 });
}

// Brasil, por CD e BU
const OTIF = { farma: [94.9, 95.5, 88.6, 94.6, 85.5], medtech: [95.4, 94.2, 92.6, 94.2, 90.2], consumo: [94.8, 95.1, 90.8, 93.2, 88.4] };
const COB_D = { farma: [6, 5, 4, 4, 3, 3, 2, 3, 2, 2, 1], medtech: [-2, -3, -1, 0, 1, 2, 2, 1, 0, 1, 1], consumo: [4, 3, 3, 2, 2, 1, 2, 1, 1, 0, 1] };
const RUPT_D = [-1, -1, -2, -1, -2, -2, -1, -2, -1, -1, 0];
const OCUP = [88, 74, 83, 69, 91], FRETE = [4.1, 6.8, 11.2, 7.4, 16.5];
CDS.forEach((cd, i) => {
  const reg = REG[i];
  for (const b of BUS) {
    const itens = ESTOQUES.filter(x => x.local === cd && SKU[x.sku].bu === b.id);
    serie('otif-cd', cd, b.id, OTIF[b.id][i], { desvios: doHist('expedicao.otif'), amp: 0.6, peso: PARTE[reg] * FIN[b.id].receita });
    serie('cobertura-cd', cd, b.id, r1(cobertura({ local: cd, bu: b.id })), { desvios: COB_D[b.id], amp: 1.5, peso: soma(itens, x => x.demandaDia * SKU[x.sku].custo), min: 1 });
    serie('risco-ruptura', cd, b.id, itens.filter(x => x.cobertura < SKU[x.sku].min).length, { desvios: RUPT_D, dec: 0, min: 0 });
  }
  serie('ocupacao-cd', cd, 'todas', OCUP[i], { desvios: [-10, -9, -8, -9, -7, -6, -6, -5, -4, -3, -1], amp: 1.5, peso: PARTE[reg] * 1000 });
  serie('frete-caixa', cd, 'todas', FRETE[i], { fator: [0.93, 0.93, 0.94, 0.94, 0.95, 0.96, 0.97, 0.97, 0.98, 0.99, 0.99, 1], amp: 0.2, peso: PARTE[reg] * 1000 });
});

// consignação, por hospital
for (const h of HOSPITAIS) {
  const itens = CONSIGNADO.filter(x => x.local === h), valor = soma(itens, x => x.valor);
  serie('consignado-valor', h, 'medtech', valor, { fator: CRESCE, amp: valor * 0.02, dec: 0 });
  serie('consignado-giro', h, 'medtech', r1(soma(itens, x => x.consumoMes * SKU[x.sku].custo) * 12 / valor), { desvios: [0.6, 0.6, 0.5, 0.5, 0.4, 0.4, 0.3, 0.3, 0.2, 0.1, 0.1], amp: 0.15, peso: valor });
  serie('consignado-vencimento', h, 'medtech', r1(soma(itens, x => x.vence90d * SKU[x.sku].custo) / valor * 100), { amp: 0.8, peso: valor, min: 0 });
}

// sell-in e sell-out, por distribuidor e rede
for (const c of CANAL) {
  serie('sell-in', c.local, 'todas', c.sellIn, { fator: CRESCE, amp: c.sellIn * 0.03, dec: 0 });
  serie('sell-out', c.local, 'todas', c.sellOut, { fator: CRESCE, amp: c.sellOut * 0.02, dec: 0 });
  serie('sellin-sellout', c.local, 'todas', casas(c.sellIn / c.sellOut, 2), { amp: 0.04, peso: c.sellOut, dec: 2 });
}

// IBP, por BU na rede toda
const PREV = { wmape: { farma: 19, medtech: 26, consumo: 18 }, bias: { farma: 3, medtech: 6, consumo: 1 }, fva: { farma: -1, medtech: -3.5, consumo: 0.5 } };
const GAP_D = [1.2, 1.5, 1, 0.8, 1.1, 0.9, 0.7, 0.5, 0.6, 0.3, 0.2];
for (const b of BUS) {
  const f = FIN[b.id], peso = f.receita;
  serie('wmape', 'rede', b.id, PREV.wmape[b.id], { desvios: doHist('demanda.wmape'), amp: 0.4, peso });
  serie('bias', 'rede', b.id, PREV.bias[b.id], { desvios: doHist('demanda.vies'), amp: 0.3, peso });
  serie('fva', 'rede', b.id, PREV.fva[b.id], { desvios: doHist('demanda.fva'), amp: 0.3, peso });
  serie('gap-orcamento', 'rede', b.id, f.gap, { desvios: GAP_D, amp: 0.3, peso: f.orcamento });
  serie('margem', 'rede', b.id, f.margem, { amp: 0.6, peso });
  serie('receita', 'rede', b.id, f.receita, { fator: CRESCE, amp: f.receita * 0.01, dec: 0 });
  const receitas = KPI_MENSAL.filter(r => r.kpi === 'receita' && r.bu === b.id), gaps = KPI_MENSAL.filter(r => r.kpi === 'gap-orcamento' && r.bu === b.id);
  receitas.forEach((r, i) => KPI_MENSAL.push({ ...r, kpi: 'orcamento', valor: r.mes === 12 ? f.orcamento : Math.round(r.valor / (1 + gaps[i].valor / 100)), peso: 1 }));
}

// ---------- cenários de rede ----------
const OTIF_BASE = HIST['expedicao.otif'][11];
const otifDe = receitaRisco => r1(Math.max(0, OTIF_BASE - 100 * receitaRisco / RECEITA_MES));
const porFaixa = (valor, min, max, tol = 5) => statusKpi({ valor, min, max, sentido: 'faixa', tol });
const porAtraso = dias => (dias <= 0 ? 'ok' : dias <= 3 ? 'atencao' : 'critico');
const porDia = id => SKU[id].demandaMes / 30;
// venda perdida dos itens importados quando a carga atrasa mais do que o estoque da rede aguenta
const perdaImportados = (ids, dias) => soma(ids, id => Math.max(0, dias - cobertura({ sku: id })) * porDia(id) * SKU[id].preco);

function resultado({ otif, cobertura: cob, item, faixa, custo = 0, receita = 0, locais = {}, rotas = {} }) {
  return {
    otif, cobertura: r1(cob), coberturaItem: item, custoExtra: Math.round(custo), receitaRisco: Math.round(receita),
    status: { otif: statusKpi({ valor: otif, meta: 95, sentido: 'maior', tol: 5 }), cobertura: porFaixa(cob, ...faixa) },
    locais, rotas
  };
}

const num = (id, pt, en, min, max, passo, base) => ({ id, tipo: 'faixa', nome: t(pt, en), min, max, passo, base });
const escolha = (id, pt, en, opcoes, base) => ({ id, tipo: 'opcao', nome: t(pt, en), opcoes, base });

export const CENARIOS_REDE = [
  {
    id: 'navio', principal: 'atraso',
    nome: t('Navio atrasado', 'Late vessel'),
    pergunta: t('E se o navio da Ásia, com o IFA do analgésico, atrasar mais?', 'What if the vessel from Asia carrying the painkiller API is even later?'),
    mitigacao: t('Trazer o IFA de avião', 'Bring the API by air'),
    nota: t('A fábrica tem 12 dias de IFA de segurança. Cada dia além disso para o blister. Cada 1% da receita do mês sem atender tira 1 ponto do OTIF.', 'The plant holds 12 days of safety API. Each day beyond that stops blistering. Each 1% of monthly revenue not served takes 1 point off OTIF.'),
    params: [num('atraso', 'Atraso do navio (dias)', 'Vessel delay (days)', 0, 30, 1, 2)],
    simular({ atraso, mitigar }) {
      const extra = Math.max(0, atraso - 2), extraIfa = mitigar ? Math.min(extra, 2) : extra;
      const faltaIfa = Math.max(0, extraIfa - IFA_DIAS), cobIfa = Math.max(0, IFA_DIAS - extraIfa);
      const perdaImp = perdaImportados(['FAR-06', 'MED-05'], extra);
      const receita = faltaIfa * porDia(SKU_FOCO) * SKU[SKU_FOCO].preco + perdaImp;
      const aereo = mitigar && extra > 0;
      return resultado({
        otif: otifDe(receita), cobertura: cobIfa, item: 'IFA', faixa: [7, 30, 3], custo: aereo ? 180000 : 0, receita,
        locais: { 'porto-santos': porAtraso(atraso), 'fabrica-anapolis': cobIfa < 3 ? 'critico' : cobIfa < 7 ? 'atencao' : 'ok', 'cd-nacional': perdaImp > 0 ? 'critico' : extra > 14 ? 'atencao' : 'ok' },
        rotas: { 'r-as-mar': porAtraso(atraso), ...(aereo ? { 'r-as-ar': 'atencao' } : {}) }
      });
    }
  },
  {
    id: 'greve', principal: 'dias',
    nome: t('Greve no porto', 'Port strike'),
    pergunta: t('E se o porto de Santos parar?', 'What if the port of Santos stops?'),
    mitigacao: t('Desviar as cargas por Itajaí', 'Divert the loads through Itajaí'),
    nota: t('Os navios de fora e a cabotagem para o Norte saem de Santos. O desvio por Itajaí limita o atraso a 4 dias e tem custo de transbordo e estrada.', 'Ocean imports and coastal shipping to the North go through Santos. Diverting via Itajaí caps the delay at 4 days, with transshipment and road costs.'),
    params: [num('dias', 'Dias de greve', 'Strike days', 0, 20, 1, 0)],
    simular({ dias, mitigar }) {
      const e = mitigar ? Math.min(dias, 4) : dias, desvio = mitigar && dias > 0;
      const faltaIfa = Math.max(0, e - IFA_DIAS);
      const perdaImp = perdaImportados(['FAR-06', 'MED-04', 'MED-05'], e) * (1 - PARTE.N);
      const perdaN = soma(ESTOQUES.filter(x => x.local === 'cd-norte'), x => Math.max(0, e - x.cobertura) * x.demandaDia * SKU[x.sku].preco);
      const receita = faltaIfa * porDia(SKU_FOCO) * SKU[SKU_FOCO].preco + perdaImp + perdaN;
      const rota = dias <= 0 ? 'ok' : desvio ? 'atencao' : 'critico';
      return resultado({
        otif: otifDe(receita), cobertura: Math.max(0, cobertura({ local: 'cd-norte' }) - e), item: 'cd-norte', faixa: [20, 60, 5], custo: desvio ? 320000 : 0, receita,
        locais: { 'porto-santos': dias > 0 ? 'critico' : 'ok', 'cd-norte': perdaN > 0 ? 'critico' : e > 0 ? 'atencao' : 'ok', 'fabrica-anapolis': faltaIfa > 0 ? 'critico' : e > 5 ? 'atencao' : 'ok', ...(desvio ? { 'porto-itajai': 'atencao' } : {}) },
        rotas: { 'r-eu-mar': rota, 'r-as-mar': rota, 'd-santos-manaus': rota, ...(desvio ? { 'd-itajai-cajamar': 'atencao' } : {}) }
      });
    }
  },
  {
    id: 'pico', principal: 'aumento',
    nome: t('Pico de demanda', 'Demand peak'),
    pergunta: t('E se a dengue puxar o analgésico numa região?', 'What if dengue pushes painkiller demand in one region?'),
    mitigacao: t('Transferir do CD nacional', 'Transfer from the national DC'),
    nota: t('Sem ação, a reposição demora o lead time da rota mais 14 dias de replanejamento. A transferência chega em 3 dias, mas tira estoque do CD nacional. No Sudeste a ação não muda nada: é o próprio CD nacional que atende.', 'With no action, replenishment takes the route lead time plus 14 days of replanning. A transfer arrives in 3 days, but takes stock from the national DC. In the Southeast the action changes nothing: the national DC itself serves it.'),
    params: [escolha('regiao', 'Região', 'Region', REG, 'NE'), num('aumento', 'Aumento da demanda (%)', 'Demand increase (%)', 0, 80, 10, 0)],
    simular({ regiao, aumento, mitigar }) {
      const cd = CD_DA[regiao], x = estoque(cd, SKU_FOCO), d0 = x.demandaDia, dn = d0 * (1 + aumento / 100);
      const lead = { SE: 7, S: 1, NE: 6, CO: 2, N: 18 }[regiao];
      const transfere = mitigar && regiao !== 'SE' && aumento > 0;
      const folga = Math.max(0, x.quantidade - d0 * lead);
      const receita = Math.max(0, (dn - d0) * (transfere ? 3 : lead + 14) - folga) * SKU[SKU_FOCO].preco;
      const caixas = transfere ? Math.round((dn - d0) * 30) : 0;
      const nac = estoque('cd-nacional', SKU_FOCO), cobNac = Math.max(0, nac.quantidade - caixas) / nac.demandaDia;
      const cob = x.quantidade / dn;
      return resultado({
        otif: otifDe(receita), cobertura: cob, item: SKU_FOCO, faixa: [18, 35], custo: caixas * (regiao === 'N' ? 60 : 22), receita,
        locais: { [cd]: porFaixa(cob, 18, 35), ...(transfere ? { 'cd-nacional': porFaixa(cobNac, 18, 35) } : {}) },
        rotas: ROTA_CD[regiao] && aumento > 0 ? { [transfere && regiao === 'N' ? 'd-cajamar-manaus-ar' : ROTA_CD[regiao]]: 'atencao' } : {}
      });
    }
  },
  {
    id: 'capacidade', principal: 'parada',
    nome: t('Falta de capacidade local', 'Local capacity shortage'),
    pergunta: t('E se o blister parar uns dias na fábrica local?', 'What if blistering stops for some days in the local plant?'),
    mitigacao: t('Sábados extras no blister', 'Extra Saturdays on blistering'),
    nota: t('Conta o mês: 4 semanas de 108 h contra 103,7 h de carga por semana. Cada dia parado tira 24 h uma vez só e cada sábado extra devolve 24 h (até 4). A cobertura é a do analgésico no fim do mês.', 'Counts the month: 4 weeks of 108 h against a 103.7 h weekly load. Each stopped day removes 24 h once and each extra Saturday gives 24 h back (up to 4). Cover is the painkiller cover at month end.'),
    params: [num('parada', 'Dias de blister parado', 'Blistering downtime (days)', 0, 3, 1, 0), num('demanda', 'Variação da demanda (%)', 'Demand change (%)', -10, 30, 5, 0)],
    simular({ parada, demanda, mitigar }) {
      const d = demanda / 100, carga = 4 * BLISTER.cargaSemana * (1 + d), horas = 4 * BLISTER.horasSemana - 24 * parada;
      const sabados = mitigar ? Math.min(4, Math.ceil(Math.max(0, carga - horas) / 24)) : 0;
      const disp = horas + 24 * sabados, atendimento = Math.min(1, disp / carga);
      const receita = (1 - atendimento) * 4 * BLISTER.caixasSemana * (1 + d) * SKU[SKU_FOCO].preco;
      const ocupacaoGargalo = r1(carga / disp * 100);
      return {
        ...resultado({
          otif: otifDe(receita), cobertura: 13 + 6 * atendimento - 13 * d, item: SKU_FOCO, faixa: [18, 35], custo: sabados * 24 * BLISTER.custoHora, receita,
          locais: { 'fabrica-anapolis': statusKpi({ valor: ocupacaoGargalo, meta: 85, sentido: 'menor', tol: 5 }) },
          rotas: { 'd-anapolis-cajamar': receita > 0 ? 'atencao' : 'ok' }
        }),
        ocupacaoGargalo, sabados // a planta mostra a ocupação do blister e os sábados usados
      };
    }
  },
  {
    id: 'consignacao', principal: 'urgentes',
    nome: t('Reposição urgente da consignação', 'Urgent consignment replenishment'),
    pergunta: t('E se um hospital pedir kits de joelho para os próximos 2 dias?', 'What if a hospital asks for knee kits for the next 2 days?'),
    mitigacao: t('Voo dedicado do CD nacional', 'Dedicated flight from the national DC'),
    nota: t('O hospital usa primeiro o que tem. O CD da região só consegue 3% do estoque no tamanho certo; o voo busca mais 5% no CD nacional. O que faltar vira cirurgia adiada.', 'The hospital uses its own kits first. The regional DC can only supply 3% of stock in the right size; the flight gets another 5% from the national DC. What is missing becomes a postponed surgery.'),
    params: [escolha('hospital', 'Hospital', 'Hospital', HOSPITAIS, 'hosp-recife'), num('urgentes', 'Cirurgias de joelho em 48 h', 'Knee surgeries in 48 h', 0, 6, 1, 0)],
    simular({ hospital, urgentes, mitigar }) {
      const h = consignado(hospital, 'MED-02'), cd = LOC[hospital].cd;
      const falta = Math.max(0, urgentes - h.quantidade);
      const doCd = Math.min(falta, Math.floor(estoque(cd, 'MED-02').quantidade * 0.03));
      const resto = falta - doCd, voa = mitigar && resto > 0;
      const doNac = voa ? Math.min(resto, Math.floor(estoque('cd-nacional', 'MED-02').quantidade * 0.05)) : 0;
      const receita = (resto - doNac) * SKU['MED-02'].preco;
      const sobra = Math.max(0, h.quantidade + doCd + doNac - urgentes);
      const cob = sobra / h.consumoMes * 30;
      return resultado({
        otif: otifDe(receita), cobertura: cob, item: 'MED-02', faixa: [30, 150, 10], custo: (doCd + doNac) * 450 + (voa ? 9800 : 0), receita,
        locais: { [hospital]: porFaixa(cob, 30, 150, 10), [cd]: doCd > 0 ? 'atencao' : 'ok', ...(doNac > 0 && cd !== 'cd-nacional' ? { 'cd-nacional': 'atencao' } : {}) },
        rotas: {}
      });
    }
  }
];

export function simularRede(id, p = {}) {
  const c = CENARIOS_REDE.find(x => x.id === id);
  if (!c) throw new Error('cenário desconhecido: ' + id);
  return c.simular({ ...Object.fromEntries(c.params.map(x => [x.id, x.base])), mitigar: false, ...p });
}

// ---------- alertas da rede (torre de controle), críticos primeiro ----------
export function alertasRede(lg) {
  const en = lg === 'en';
  const n = v => (en ? String(v) : String(v).replace('.', ','));
  const lista = [];
  for (const r of ROTAS) {
    if (!r.ativa || !r.atraso) continue;
    lista.push({ rota: r.id, local: r.para, status: porAtraso(r.atraso), texto: (en ? 'Load from ' : 'Carga da ') + (en ? LOC[r.de].nome.en : LOC[r.de].nome.pt.replace('Fábrica', 'fábrica')) + ': ' + r.atraso + (en ? ' days late' : ' dias de atraso') });
  }
  for (const x of KPI_MENSAL.filter(k => k.mes === 12 && (k.kpi === 'otif-cd' || k.kpi === 'ocupacao-cd'))) {
    const def = KPI_DEF[x.kpi], status = statusKpi({ valor: x.valor, ...def });
    if (status === 'ok') continue;
    const bu = x.bu === 'todas' ? '' : ' ' + BUS.find(b => b.id === x.bu).nome[lg];
    lista.push({ local: x.local, status, texto: LOC[x.local].nome[lg] + bu + ': ' + (x.kpi === 'otif-cd' ? 'OTIF ' : en ? 'space usage ' : 'ocupação ') + n(x.valor) + '% (' + (x.kpi === 'otif-cd' ? (en ? 'target ' : 'meta ') : (en ? 'ceiling ' : 'teto ')) + def.meta + '%)' });
  }
  for (const x of ESTOQUES) {
    const s = SKU[x.sku];
    if (x.cobertura >= s.min || porFaixa(x.cobertura, s.min, s.max) !== 'critico') continue;
    lista.push({ local: x.local, status: 'critico', texto: LOC[x.local].nome[lg] + ', ' + s.nome[lg] + ': ' + n(x.cobertura) + (en ? ' days of cover (minimum ' : ' dias de cobertura (mínimo ') + s.min + ')' });
  }
  for (const h of HOSPITAIS) {
    const itens = CONSIGNADO.filter(x => x.local === h);
    for (const x of itens.filter(i => i.cobertura < 30)) lista.push({ local: h, status: 'critico', texto: LOC[h].nome[lg] + ', ' + SKU[x.sku].nome[lg] + ': ' + x.quantidade + (en ? ' consigned, ' : ' consignado, ') + n(x.cobertura) + (en ? ' days of use' : ' dias de uso') });
    const venc = KPI_MENSAL.find(k => k.kpi === 'consignado-vencimento' && k.local === h && k.mes === 12).valor;
    const status = statusKpi({ valor: venc, ...KPI_DEF['consignado-vencimento'] });
    if (status !== 'ok') lista.push({ local: h, status, texto: LOC[h].nome[lg] + ': ' + n(venc) + (en ? '% of consigned value expires within 90 days' : '% do valor consignado vence em até 90 dias') });
  }
  return lista.sort((a, b) => (a.status === b.status ? 0 : a.status === 'critico' ? -1 : 1));
}

// ---------- rótulos ----------
export const ROTULOS = {
  pt: { mundo: 'Mundo', brasil: 'Brasil', planta: 'Planta e CD', bu: 'BU', todas: 'Todas as BUs', navio: 'Navio', aviao: 'Avião', rodoviario: 'Caminhão', cabotagem: 'Cabotagem', 'fabrica-exterior': 'Fábrica do grupo', porto: 'Porto', aeroporto: 'Aeroporto', fabrica: 'Fábrica local', 'cd-nacional': 'CD nacional', 'cd-regional': 'CD regional', distribuidor: 'Distribuidor', rede: 'Rede de farmácias', hospital: 'Hospital', consignado: 'Estoque consignado', emergencia: 'Rota de emergência', kpi: 'KPI', indicador: 'Indicador', metrica: 'Métrica', atraso: 'Atraso', leadTime: 'Lead time', frete: 'Frete no mês' },
  en: { mundo: 'World', brasil: 'Brazil', planta: 'Plant and DC', bu: 'BU', todas: 'All BUs', navio: 'Vessel', aviao: 'Air', rodoviario: 'Truck', cabotagem: 'Coastal shipping', 'fabrica-exterior': 'Group plant', porto: 'Port', aeroporto: 'Airport', fabrica: 'Local plant', 'cd-nacional': 'National DC', 'cd-regional': 'Regional DC', distribuidor: 'Distributor', rede: 'Pharmacy chain', hospital: 'Hospital', consignado: 'Consignment stock', emergencia: 'Emergency route', kpi: 'KPI', indicador: 'Indicator', metrica: 'Metric', atraso: 'Delay', leadTime: 'Lead time', frete: 'Freight in the month' }
};
