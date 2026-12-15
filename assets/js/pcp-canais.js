// Canais de venda, estratégia de produção (MTS, MTO, campanha e consignação) e o ciclo do consignado por dentro.
// Dados fictícios da Meridara. Sem DOM: roda no navegador e no teste.
const t = (pt, en) => ({ pt, en });

// Cada canal: quem fica com o estoque, quando vira receita, o que entra no forecast, a estratégia de produção,
// onde fica no SAP, o risco típico, o KPI que o S&OP olha e o lugar do mapa que mostra o canal.
const canal = (id, onde, bus, pt, en) => ({ id, onde, bus, pt, en });
export const CANAIS_VENDA = [
  canal('rede', 'rede-rio', ['farma', 'consumo'],
    { nome: 'Venda direta para redes de farmácias', dono: 'A rede compra e o estoque passa a ser dela na entrega.', receita: 'Na entrega do pedido.',
      forecast: 'Sell-in, corrigido pelo sell-out e pelo estoque que a rede já tem.', estrategia: 'MTS', sap: 'Pedido normal (VA01, tipo OR), remessa (VL01N) e fatura (VF01).',
      risco: 'Empurrar sell-in no fim do mês enche a rede e derruba o pedido do mês seguinte.', kpi: 'Sell-in ÷ sell-out e cobertura no canal' },
    { nome: 'Direct sales to pharmacy chains', dono: 'The chain buys and the stock becomes its own on delivery.', receita: 'On delivery of the order.',
      forecast: 'Sell-in, adjusted by sell-out and by the stock the chain already holds.', estrategia: 'MTS', sap: 'Standard order (VA01, type OR), delivery (VL01N) and billing (VF01).',
      risco: 'Pushing sell-in at month end fills the chain and sinks next month’s order.', kpi: 'Sell-in ÷ sell-out and channel cover' }),
  canal('distribuidor', 'dist-saopaulo', ['farma', 'medtech', 'consumo'],
    { nome: 'Distribuidor', dono: 'O distribuidor compra para revender a farmácias independentes e hospitais menores.', receita: 'Na entrega ao distribuidor.',
      forecast: 'Sell-in, olhando a cobertura do distribuidor e o que ele vende para frente.', estrategia: 'MTS', sap: 'Pedido normal (OR) com acordo de bonificação por volume no contrato do cliente.',
      risco: 'Estoque alto no distribuidor esconde por meses a queda da venda na ponta.', kpi: 'Cobertura do distribuidor em dias' },
    { nome: 'Wholesaler', dono: 'The wholesaler buys to resell to independent pharmacies and smaller hospitals.', receita: 'On delivery to the wholesaler.',
      forecast: 'Sell-in, watching the wholesaler’s cover and what it sells downstream.', estrategia: 'MTS', sap: 'Standard order (OR) with a volume rebate agreement on the customer contract.',
      risco: 'High stock at the wholesaler hides a drop in end sales for months.', kpi: 'Wholesaler cover in days' }),
  canal('franquia', 'rede-curitiba', ['farma', 'consumo'],
    { nome: 'Rede franqueada', dono: 'A franqueadora define o sortimento e o pedido sugerido de cada loja; o franqueado compra e o estoque é dele.', receita: 'Na entrega a cada franqueado.',
      forecast: 'O consumo de cada loja, somado pela franqueadora. Loja nova entra como lançamento, não como demanda.', estrategia: 'MTS', sap: 'Pedido normal (OR) por loja, com lista de sortimento por cliente.',
      risco: 'Uma loja nova pede o mix inteiro de uma vez: é pico de sell-in, não de consumo, e não pode virar tendência no forecast.', kpi: 'Pedido sugerido aceito e ruptura por loja' },
    { nome: 'Franchise network', dono: 'The franchisor sets the assortment and the suggested order for each store; the franchisee buys and owns the stock.', receita: 'On delivery to each franchisee.',
      forecast: 'Each store’s consumption, added up by the franchisor. A new store is a launch, not demand.', estrategia: 'MTS', sap: 'Standard order (OR) per store, with an assortment list per customer.',
      risco: 'A new store orders the full mix at once: it is a sell-in peak, not consumption, and must not become a trend in the forecast.', kpi: 'Suggested order accepted and stockouts per store' }),
  canal('consignacao', 'hosp-recife', ['medtech'],
    { nome: 'Consignação em hospitais', dono: 'O estoque continua da Meridara dentro do hospital, até o uso.', receita: 'Só quando o kit é usado na cirurgia e o hospital manda o relatório de uso.',
      forecast: 'O consumo real (as cirurgias), não o envio. Enviar mais kits não é vender mais.', estrategia: 'MTS + consignação', sap: 'Remessa em consignação (KB), faturamento do uso (KE), retirada (KA) e devolução (KR); a MB58 mostra o estoque no cliente.',
      risco: 'Kit parado vencendo no hospital e inventário que não bate com o sistema.', kpi: 'Giro, cobertura em dias de uso e parte que vence em 90 dias' },
    { nome: 'Hospital consignment', dono: 'The stock stays Meridara’s inside the hospital until it is used.', receita: 'Only when the kit is used in surgery and the hospital sends the usage report.',
      forecast: 'Real consumption (surgeries), not shipments. Sending more kits is not selling more.', estrategia: 'MTS + consignment', sap: 'Consignment fill-up (KB), usage billing (KE), pickup (KA) and return (KR); MB58 shows the stock at the customer.',
      risco: 'Idle kits expiring at the hospital and a physical count that does not match the system.', kpi: 'Turns, cover in days of use and share expiring in 90 days' }),
  canal('hospital', 'hosp-sp1', ['farma', 'medtech'],
    { nome: 'Venda direta a hospitais e clínicas', dono: 'O hospital compra e o estoque é dele na entrega.', receita: 'Na entrega.',
      forecast: 'Contratos de fornecimento com cronograma: parte da demanda já chega firme.', estrategia: 'MTS', sap: 'Contrato de quantidade (VA41) e pedidos de chamada contra ele.',
      risco: 'Cadeia fria do oncológico e da vacina, e a validade mínima que o hospital aceita na entrega.', kpi: 'OTIF por hospital e validade na entrega' },
    { nome: 'Direct sales to hospitals and clinics', dono: 'The hospital buys and owns the stock on delivery.', receita: 'On delivery.',
      forecast: 'Supply contracts with a schedule: part of the demand is already firm.', estrategia: 'MTS', sap: 'Quantity contract (VA41) and call-off orders against it.',
      risco: 'Cold chain for the oncology drug and the vaccine, and the minimum shelf life the hospital accepts on delivery.', kpi: 'OTIF per hospital and shelf life on delivery' }),
  canal('governo', 'cd-centrooeste', ['farma'],
    { nome: 'Licitação pública', dono: 'O órgão público compra pelo pregão, com preço fechado por 12 meses e cronograma de entregas.', receita: 'Em cada entrega do cronograma.',
      forecast: 'Contrato firme: entra no plano como pedido, não como previsão. O risco está antes, em ganhar ou perder a licitação.', estrategia: 'MTO', sap: 'Contrato de quantidade (VA41) com as entregas programadas; ordem de produção ligada ao pedido.',
      risco: 'Embalagem exclusiva "venda proibida ao comércio" não volta para o varejo, o edital exige validade mínima na entrega e atraso dá multa.', kpi: 'Entregas no prazo do cronograma e multa evitada' },
    { nome: 'Public tender', dono: 'The public body buys through a tender, with a price fixed for 12 months and a delivery schedule.', receita: 'On each scheduled delivery.',
      forecast: 'Firm contract: it enters the plan as an order, not a forecast. The risk comes earlier, in winning or losing the tender.', estrategia: 'MTO', sap: 'Quantity contract (VA41) with scheduled deliveries; production order linked to the sales order.',
      risco: 'The exclusive "not for retail sale" pack cannot go back to retail, the tender requires minimum shelf life on delivery and late deliveries are fined.', kpi: 'Deliveries on schedule and fines avoided' }),
  canal('consumidor', 'cd-nacional', ['consumo'],
    { nome: 'Venda direta ao consumidor (loja online)', dono: 'O estoque é da Meridara até sair do CD nacional para a casa do cliente.', receita: 'No envio do pedido.',
      forecast: 'Demanda diária do site, com promoção e frete grátis mexendo no pico.', estrategia: 'MTS', sap: 'Pedido do site integrado como pedido normal; separação por onda no CD.',
      risco: 'Pedido pequeno, de poucas unidades: a separação fracionada custa mais por caixa e pede outra área no CD.', kpi: 'Pedido perfeito e prazo de entrega' },
    { nome: 'Direct to consumer (online store)', dono: 'The stock is Meridara’s until it leaves the national DC for the customer’s home.', receita: 'When the order ships.',
      forecast: 'Daily site demand, with promotions and free shipping moving the peak.', estrategia: 'MTS', sap: 'Site orders integrated as standard orders; wave picking at the DC.',
      risco: 'Small orders of a few units: piece picking costs more per case and needs another area in the DC.', kpi: 'Perfect order and delivery time' })
];

// Estratégia de produção de cada item: estoque antes do pedido (MTS), produção para o pedido (MTO),
// campanha (o estoque é montado antes da estação) e consignação (estoque nosso no cliente).
export const ESTRATEGIAS = {
  MTS: t({ nome: 'Make to stock (MTS)', oque: 'Produz pelo forecast e atende o pedido do estoque. O erro do forecast vira estoque de segurança.' },
    { nome: 'Make to stock (MTS)', oque: 'Produces to forecast and fills orders from stock. Forecast error becomes safety stock.' }),
  MTO: t({ nome: 'Make to order (MTO)', oque: 'Só produz ou importa com o pedido firme. O prazo de entrega é o lead time inteiro.' },
    { nome: 'Make to order (MTO)', oque: 'Only produces or imports with a firm order. The delivery time is the whole lead time.' }),
  campanha: t({ nome: 'Campanha', oque: 'O estoque é montado meses antes da estação e precisa acabar nela: o que sobra vence.' },
    { nome: 'Campaign', oque: 'Stock is built months before the season and has to run out within it: what is left expires.' }),
  consignacao: t({ nome: 'Consignação', oque: 'MTS no CD, mas o estoque fica no cliente e só vira venda no uso.' },
    { nome: 'Consignment', oque: 'MTS at the DC, but the stock sits at the customer and only becomes a sale when used.' })
};
const e = (sku, tipos, pt, en) => ({ sku, tipos, motivo: t(pt, en) });
export const ESTRATEGIA_SKU = [
  e('FAR-01', ['MTS'], 'Alto giro e pico na dengue: o estoque tem que estar pronto antes do pico.', 'High turnover and a dengue peak: stock has to be ready before the peak.'),
  e('FAR-02', ['MTS', 'MTO'], 'MTS para o varejo; MTO para a licitação, com embalagem exclusiva feita para o pedido.', 'MTS for retail; MTO for the tender, with an exclusive pack made for the order.'),
  e('FAR-03', ['MTS', 'MTO'], 'Mesmo caso do anti-hipertensivo: varejo pelo forecast, governo pelo contrato.', 'Same as the blood pressure tablet: retail by forecast, government by contract.'),
  e('FAR-04', ['MTS'], 'Paciente de oncologia não pode esperar: estoque de 30 a 75 dias, importado de avião.', 'Cancer patients cannot wait: 30 to 75 days of stock, flown in.'),
  e('FAR-05', ['campanha'], 'A vacina da gripe é comprada para a campanha. Validade curta e cadeia fria: o que sobra no fim da estação é perda.', 'The flu vaccine is bought for the campaign. Short shelf life and cold chain: whatever is left after the season is lost.'),
  e('FAR-06', ['MTS'], 'Antibiótico de hospital, sem pico forte: estoque pelo consumo médio.', 'Hospital antibiotic with no strong peak: stock by average consumption.'),
  e('MED-01', ['consignacao'], 'O kit fica no hospital com todos os tamanhos: só o que é implantado vira venda.', 'The kit sits at the hospital in every size: only what is implanted becomes a sale.'),
  e('MED-02', ['consignacao'], 'Igual ao quadril. O joelho tem mais cirurgias marcadas, então gira mais.', 'Same as the hip. The knee has more scheduled surgeries, so it turns faster.'),
  e('MED-03', ['consignacao'], 'O stent fica na sala de hemodinâmica para emergência: não dá para pedir na hora.', 'The stent sits in the cath lab for emergencies: it cannot be ordered on the spot.'),
  e('MED-04', ['MTO'], 'Instrumental caro e de giro lento: só vem com o pedido do hospital, de navio.', 'Expensive, slow-moving instruments: they only come with a hospital order, by sea.'),
  e('MED-05', ['MTS'], 'Descartável de volume: distribuidor e hospital compram toda semana.', 'Volume disposables: wholesalers and hospitals buy every week.'),
  e('CON-01', ['MTS', 'campanha'], 'Vitamina C vende o ano todo, mas sobe no inverno: o estoque cresce antes do frio.', 'Vitamin C sells all year but rises in winter: stock grows before the cold.'),
  e('CON-02', ['MTS', 'campanha'], 'Pastilha para garganta tem a sazonalidade mais forte da Consumo.', 'Throat lozenges have the strongest seasonality in Consumer.'),
  e('CON-03', ['MTS'], 'Antiácido sobe nas festas de fim de ano e no Carnaval.', 'Antacid rises at the year-end holidays and at Carnival.'),
  e('CON-04', ['MTS'], 'Cálcio com vitamina D é de uso contínuo: demanda estável.', 'Calcium with vitamin D is a daily-use product: stable demand.')
];

// O ciclo do consignado, passo a passo: o que acontece, o documento, onde fica no SAP e o que costuma dar errado.
// sap: a transação ou o registro do passo; quando é texto, vem nas duas línguas ([pt, en]).
const passo = (doc, sap, pt, en) => ({ doc, sap: Array.isArray(sap) ? { pt: sap[0], en: sap[1] } : { pt: sap, en: sap }, pt, en });
export const CICLO_CONSIGNADO = [
  passo(null, ['Cadastro do cliente e acordo do estoque-alvo', 'Customer master and target stock agreement'],
    { titulo: 'Contrato e estoque-alvo', oque: 'Hospital e Meridara combinam quantos kits ficam lá, por item e por tamanho, a partir das cirurgias por semana.', erro: 'Usar o mesmo estoque-alvo para o hospital que opera 3 vezes por semana e para o que opera uma vez por mês.' },
    { titulo: 'Contract and target stock', oque: 'Hospital and Meridara agree how many kits stay there, per item and size, based on surgeries per week.', erro: 'Using the same target stock for a hospital that operates 3 times a week and one that operates once a month.' }),
  passo('nfeConsig', ['VA01 tipo KB', 'VA01 type KB'],
    { titulo: 'Remessa', oque: 'O kit sai do CD com a NF-e de remessa em consignação. No SAP ele vira estoque especial do cliente: saiu do CD, mas continua da Meridara.', erro: 'Kit incompleto: falta um tamanho e o cirurgião usa o de outro fornecedor.' },
    { titulo: 'Fill-up', oque: 'The kit leaves the DC with the consignment shipment e-invoice. In SAP it becomes special customer stock: it left the DC but is still Meridara’s.', erro: 'Incomplete kit: one size is missing and the surgeon uses another supplier’s.' }),
  passo(null, 'MB58',
    { titulo: 'No hospital', oque: 'O hospital guarda, mas o estoque é nosso. A validade corre e quem paga o vencimento é a Meridara.', erro: 'Lote perto do vencimento esquecido no fundo do armário.' },
    { titulo: 'At the hospital', oque: 'The hospital stores it, but the stock is ours. The shelf life runs and Meridara pays for anything that expires.', erro: 'A batch close to expiry forgotten at the back of the cabinet.' }),
  passo(null, ['Rastreabilidade do lote', 'Batch traceability'],
    { titulo: 'Cirurgia', oque: 'O kit é aberto e a etiqueta de cada implante usado vai para o prontuário do paciente, com o lote.', erro: 'Etiqueta não colada: o uso não aparece e o kit some do controle.' },
    { titulo: 'Surgery', oque: 'The kit is opened and the label of each implant used goes into the patient’s record, with the batch.', erro: 'Label not attached: the usage does not show up and the kit disappears from control.' }),
  passo('usoHospital', ['Relatório de uso do hospital', 'Hospital usage report'],
    { titulo: 'Relatório de uso', oque: 'O hospital informa o que usou. É o gatilho da venda e da reposição.', erro: 'Relatório atrasado: a venda cai no mês errado e o forecast lê uma queda que não existiu.' },
    { titulo: 'Usage report', oque: 'The hospital reports what it used. It triggers the sale and the refill.', erro: 'Late report: the sale lands in the wrong month and the forecast reads a drop that never happened.' }),
  passo('nfeVenda', ['VA01 tipo KE', 'VA01 type KE'],
    { titulo: 'Faturamento do uso', oque: 'A NF-e de venda cobra só as peças usadas. O resto do kit continua consignado.', erro: 'Faturar o kit inteiro em vez das peças usadas e ter que cancelar a nota depois.' },
    { titulo: 'Usage billing', oque: 'The sales e-invoice charges only the parts used. The rest of the kit stays on consignment.', erro: 'Billing the whole kit instead of the parts used and having to cancel the invoice later.' }),
  passo('nfeConsig', ['VA01 tipo KB', 'VA01 type KB'],
    { titulo: 'Reposição', oque: 'Volta para o hospital o que foi usado, até o estoque-alvo. É aqui que o planejamento entra: a reposição segue o uso, não o envio.', erro: 'Repor pelo que foi enviado e não pelo que foi usado: a consignação incha e o giro cai.' },
    { titulo: 'Refill', oque: 'What was used goes back to the hospital, up to the target stock. This is where planning comes in: refills follow usage, not shipments.', erro: 'Refilling by what was shipped rather than what was used: consignment swells and turns drop.' }),
  passo(null, ['VA01 tipos KA e KR', 'VA01 types KA and KR'],
    { titulo: 'Inventário e devolução', oque: 'Contagem periódica no hospital, ajuste do que não bate e retirada do que está parado ou perto de vencer, para usar em outro hospital.', erro: 'Inventário que não bate vira perda ou venda sem nota.' },
    { titulo: 'Count and return', oque: 'Periodic count at the hospital, adjustment of mismatches and pickup of idle or near-expiry stock, to use at another hospital.', erro: 'A count that does not match becomes a loss or a sale without an invoice.' })
];

export const JOIAS = t(
  'Joias funcionam parecido: a peça cara fica na vitrine da loja ou com a revendedora e só vira venda quando sai. O acerto é por período: no fim do ciclo, a revendedora paga o que vendeu e devolve o resto. Na saúde, o gatilho da venda é a cirurgia e o relatório de uso, e o que mais pesa é a validade e a rastreabilidade do lote, não o roubo ou a moda.',
  'Jewelry works in a similar way: the expensive piece sits in the store window or with the reseller and only becomes a sale when it leaves. Settlement is by period: at the end of the cycle the reseller pays for what was sold and returns the rest. In healthcare, the sale is triggered by the surgery and the usage report, and what weighs most is shelf life and batch traceability, not theft or fashion.');

export const UI_CANAIS = {
  pt: { botao: 'Canais', titulo: 'Canais de venda, MTS x MTO e o consignado por dentro', intro: 'Cada canal muda quem fica com o estoque, quando a venda acontece e o que entra no forecast. É por isso que o S&OP olha o canal antes de olhar o número.',
    canais: 'Canais de venda', dono: 'Estoque', receita: 'Vira receita', forecast: 'No forecast', estrategia: 'Produção', sap: 'No SAP', risco: 'Risco', kpi: 'KPI', verNoMapa: 'Ver no mapa',
    estrategias: 'MTS, MTO, campanha e consignação', ciclo: 'O consignado por dentro, em 8 passos', erro: 'O que costuma dar errado', doc: 'Documento', joias: 'E as joias?', abrirCiclo: 'Ver o ciclo do consignado' },
  en: { botao: 'Channels', titulo: 'Sales channels, MTS x MTO and consignment inside out', intro: 'Each channel changes who holds the stock, when the sale happens and what goes into the forecast. That is why S&OP looks at the channel before the number.',
    canais: 'Sales channels', dono: 'Stock', receita: 'Revenue when', forecast: 'In the forecast', estrategia: 'Production', sap: 'In SAP', risco: 'Risk', kpi: 'KPI', verNoMapa: 'See on the map',
    estrategias: 'MTS, MTO, campaign and consignment', ciclo: 'Consignment inside out, in 8 steps', erro: 'What usually goes wrong', doc: 'Document', joias: 'What about jewelry?', abrirCiclo: 'See the consignment cycle' }
};
