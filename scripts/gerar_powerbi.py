# Gera o projeto do Power BI (formato .pbip, em texto) do mapa de S&OP e IBP.
#
#   python scripts/gerar_powerbi.py
#
# Lê os CSVs de dados/mapa-sop (os mesmos números do site) só para saber as colunas e os tipos.
# O relatório busca os dados no próprio site (parâmetro BaseDados), então abre em qualquer PC.
# Saída: powerbi/Meridara IBP.pbip, com o modelo (model.bim) e as páginas (report.json).
# Não edite os arquivos gerados à mão: mude este script e rode de novo.
import csv, json, os, re, uuid, hashlib

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DADOS = os.path.join(RAIZ, 'dados', 'mapa-sop')
SAIDA = os.path.join(RAIZ, 'powerbi')
NOME = 'Meridara IBP'
BASE_URL = 'https://alexandrewang.vercel.app/dados/mapa-sop/'

# Tabela do modelo -> arquivo CSV
TABELAS = [
    ('Bus', 'bus.csv'), ('Locais', 'locais.csv'), ('Rotas', 'rotas.csv'), ('Incoterms', 'incoterms.csv'),
    ('Documentos', 'documentos.csv'), ('RotasDocumentos', 'rotas_documentos.csv'), ('Skus', 'skus.csv'),
    ('Estoques', 'estoques.csv'), ('Kpis', 'kpis.csv'), ('KpisMensais', 'kpis_mensais.csv'),
    ('Cenarios', 'cenarios.csv'), ('CenariosImpacto', 'cenarios_impacto.csv'), ('Ufs', 'ufs.csv'),
    ('DemandaUf', 'demanda_uf_mensal.csv'), ('CurvaAbc', 'curva_abc.csv'), ('CanaisItens', 'canais_itens.csv'),
    ('Raci', 'raci.csv'),
]
# Colunas que parecem número mas são texto (códigos)
TEXTO_SEMPRE = {'sap', 'faixa_por_bu'}

NUM = re.compile(r'^-?\d+(,\d+)?$')
INT = re.compile(r'^-?\d+$')
DATA = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def ler(arq):
    with open(os.path.join(DADOS, arq), encoding='utf-8-sig', newline='') as f:
        r = list(csv.reader(f, delimiter=';'))
    return r[0], r[1:]


def tipo_coluna(nome, valores):
    v = [x for x in valores if x != '']
    if nome in TEXTO_SEMPRE or not v:
        return 'string'
    if all(DATA.match(x) for x in v):
        return 'dateTime'
    if all(INT.match(x) for x in v) and not nome.endswith('_id') and nome not in ('uf', 'chave'):
        return 'int64'
    if all(NUM.match(x) for x in v) and not nome.endswith('_id'):
        return 'double'
    return 'string'


M_TIPO = {'int64': 'Int64.Type', 'double': 'type number', 'dateTime': 'type date', 'string': 'type text'}


def tabela_csv(nome, arq):
    cab, linhas = ler(arq)
    cols, tipos = [], []
    for i, c in enumerate(cab):
        t = tipo_coluna(c, [l[i] for l in linhas if i < len(l)])
        tipos.append((c, t))
        col = {'name': c, 'dataType': t, 'sourceColumn': c, 'summarizeBy': 'none'}
        if t == 'dateTime':
            col['formatString'] = 'dd/mm/yyyy'
        cols.append(col)
    lista = ', '.join('{"%s", %s}' % (c, M_TIPO[t]) for c, t in tipos)
    m = [
        'let',
        '    Fonte = Csv.Document(Web.Contents(BaseDados, [RelativePath = "%s"]), [Delimiter = ";", Encoding = 65001, QuoteStyle = QuoteStyle.Csv]),' % arq,
        '    Cabecalho = Table.PromoteHeaders(Fonte, [PromoteAllScalars = true]),',
        '    Tipos = Table.TransformColumnTypes(Cabecalho, {%s}, "pt-BR")' % lista,
        'in',
        '    Tipos',
    ]
    return {'name': nome, 'columns': cols,
            'partitions': [{'name': nome, 'mode': 'import', 'source': {'type': 'm', 'expression': m}}]}, linhas, cab


# ---------- medidas ----------
def pond(kpi, sem_bu=False):
    extra = ', REMOVEFILTERS(Bus)' if sem_bu else ''
    return ('CALCULATE(DIVIDE(SUMX(KpisMensais, KpisMensais[valor] * KpisMensais[peso]), SUM(KpisMensais[peso])), '
            'KpisMensais[kpi_id] = "%s"%s)' % (kpi, extra))


def fluxo(kpi, sem_bu=False):
    extra = ', REMOVEFILTERS(Bus)' if sem_bu else ''
    return 'CALCULATE(SUM(KpisMensais[valor]), KpisMensais[kpi_id] = "%s"%s)' % (kpi, extra)


def saldo(kpi, sem_bu=False):
    # Valor de estoque: média dos meses escolhidos, não a soma
    extra = ', REMOVEFILTERS(Bus)' if sem_bu else ''
    return ('AVERAGEX(VALUES(Meses[mes]), CALCULATE(SUM(KpisMensais[valor]), KpisMensais[kpi_id] = "%s"%s))' % (kpi, extra))


R = '"R$" #,0'
# Sem escala no formato: o Power BI põe "Mi" sozinho nos cartões e nos eixos
RMI = '"R$" #,0'
P1 = '0.0'
D1 = '0.0'
MEDIDAS = [
    # pasta, nome, expressão, formato, descrição
    ('1 Ciclo de IBP', 'Receita', fluxo('receita'), RMI, 'Receita do mês (soma dos meses escolhidos), por BU.'),
    ('1 Ciclo de IBP', 'Orçamento', fluxo('orcamento'), RMI, 'Orçamento de receita do mesmo período.'),
    ('1 Ciclo de IBP', 'Gap contra o orçamento %', 'DIVIDE([Receita] - [Orçamento], [Orçamento]) * 100', '+0.0;-0.0;0.0', 'KPI da reconciliação: faixa de -2% a 2%.'),
    ('1 Ciclo de IBP', 'Margem %', pond('margem'), P1, 'Margem ponderada pela receita.'),
    ('1 Ciclo de IBP', 'WMAPE %', pond('wmape'), P1, 'Erro da previsão ponderado pela receita (lag 1). Teto de 20%.'),
    ('1 Ciclo de IBP', 'Bias %', pond('bias'), '+0.0;-0.0;0.0', 'Viés da previsão: positivo é previsão acima do realizado. Faixa de -5% a 5%.'),
    ('1 Ciclo de IBP', 'FVA pp', pond('fva'), '+0.0;-0.0;0.0', 'Quanto o consenso melhorou a previsão estatística, em pontos percentuais.'),
    ('2 Importação', 'Aderência das fábricas do grupo %', pond('aderencia-grupo', True), P1, 'Pedido às fábricas do grupo que chegou no prazo e completo. Meta 95%.'),
    ('2 Importação', 'Atraso da chegada (dias)', pond('atraso-chegada', True), D1, 'Dias entre a data prometida e a chegada. Meta: até 1 dia.'),
    ('2 Importação', 'Lead time da importação (dias)', pond('lead-time', True), D1, 'Do pedido à entrada no estoque.'),
    ('2 Importação', 'Custo landed %', pond('custo-landed', True), P1, 'Frete, seguro, impostos e despesas sobre o valor da mercadoria.'),
    ('2 Importação', 'Estoque em trânsito', saldo('estoque-transito', True), RMI, 'Valor em viagem, média dos meses escolhidos.'),
    ('2 Importação', 'Frete internacional', fluxo('frete-internacional', True), R, 'Frete pago no período.'),
    ('2 Importação', 'Frete do mês nas rotas', 'CALCULATE(SUM(Rotas[frete_mes_reais]), Rotas[ativa] = 1)', R, 'Frete de um mês nas rotas ativas.'),
    ('2 Importação', 'Peso no mês (kg)', 'CALCULATE(SUM(Rotas[peso_mes_kg]), Rotas[ativa] = 1)', '#,0', 'Peso que viaja num mês nas rotas ativas.'),
    ('2 Importação', 'Frete por kg', 'DIVIDE([Frete do mês nas rotas], [Peso no mês (kg)])', '"R$" #,0.00', 'Avião custa muito mais por kg: só compensa para o que vale muito por kg ou precisa de frio.'),
    ('2 Importação', 'Atraso ponderado pelo peso (dias)', 'CALCULATE(DIVIDE(SUMX(Rotas, Rotas[atraso_dias] * Rotas[peso_mes_kg]), SUM(Rotas[peso_mes_kg])), Rotas[ativa] = 1)', D1, 'Atraso médio das rotas, pesando mais as que levam mais carga.'),
    ('3 Rede no Brasil', 'OTIF dos CDs %', pond('otif-cd'), P1, 'Pedidos entregues no prazo e completos. Meta 95%.'),
    ('3 Rede no Brasil', 'Cobertura dos CDs (dias)', pond('cobertura-cd'), D1, 'Dias de venda que o estoque do CD cobre. Faixa por BU.'),
    ('3 Rede no Brasil', 'Itens em risco de ruptura', saldo('risco-ruptura'), '0', 'Itens abaixo da cobertura mínima, média dos meses escolhidos.'),
    ('3 Rede no Brasil', 'Ocupação dos CDs %', pond('ocupacao-cd', True), P1, 'Posições de armazenagem ocupadas. Teto de 85%.'),
    ('3 Rede no Brasil', 'Frete por caixa', pond('frete-caixa', True), '"R$" #,0.00', 'Frete do CD ao cliente dividido pelas caixas entregues.'),
    ('3 Rede no Brasil', 'Sell-in', fluxo('sell-in', True), RMI, 'O que a Meridara vendeu aos distribuidores e redes.'),
    ('3 Rede no Brasil', 'Sell-out', fluxo('sell-out', True), RMI, 'O que os distribuidores e redes venderam na ponta.'),
    ('3 Rede no Brasil', 'Sell-in ÷ sell-out', 'DIVIDE([Sell-in], [Sell-out])', '0.00', 'Acima de 1, o canal está enchendo de estoque.'),
    ('4 Estoque e consignado', 'Estoque a custo', 'SUM(Estoques[valor_custo_reais])', RMI, 'Foto do estoque, a custo.'),
    ('4 Estoque e consignado', 'Estoque nos CDs a custo', 'CALCULATE([Estoque a custo], Estoques[tipo_estoque] = "cd")', RMI, 'Só o estoque dos CDs.'),
    ('4 Estoque e consignado', 'Consignado nos hospitais a custo', 'CALCULATE([Estoque a custo], Estoques[tipo_estoque] = "consignado")', RMI, 'Estoque que está no hospital mas ainda é da Meridara.'),
    ('4 Estoque e consignado', 'Cobertura do estoque (dias)', 'DIVIDE([Estoque a custo], SUMX(Estoques, Estoques[demanda_dia] * RELATED(Skus[custo_reais])))', D1, 'Estoque a custo dividido pela demanda diária a custo. Não é a média das coberturas.'),
    ('4 Estoque e consignado', 'Unidades que vencem em 90 dias', 'SUM(Estoques[vence_90_dias])', '#,0', 'Unidades com validade nos próximos 90 dias.'),
    ('4 Estoque e consignado', 'Valor consignado', saldo('consignado-valor'), RMI, 'Valor do consignado nos hospitais, média dos meses escolhidos.'),
    ('4 Estoque e consignado', 'Giro do consignado', pond('consignado-giro'), '0.0"x"', 'Quantas vezes o estoque do hospital gira no ano. Meta: 4 vezes.'),
    ('4 Estoque e consignado', 'Consignado perto do vencimento %', pond('consignado-vencimento'), P1, 'Parte do consignado que vence em até 90 dias. Teto de 5%.'),
    ('5 Brasil por estado', 'Demanda (un)', 'SUM(DemandaUf[demanda_un])', '#,0', 'Demanda em unidades.'),
    ('5 Brasil por estado', 'Demanda (R$)', 'SUM(DemandaUf[demanda_reais])', RMI, 'Demanda em reais, a preço de venda.'),
    ('5 Brasil por estado', 'Índice do mês', 'DIVIDE(SUMX(DemandaUf, DemandaUf[indice_mes] * DemandaUf[demanda_un]), [Demanda (un)])', '0.00', 'Demanda do mês contra a média do ano: 1,5 é 50% acima.'),
    ('5 Brasil por estado', 'Cobertura sem reforço (dias)', 'DIVIDE(SUMX(DemandaUf, DemandaUf[cobertura_dias] * DemandaUf[demanda_un]), [Demanda (un)])', D1, 'Cobertura se o estoque não subir antes do pico.'),
    ('5 Brasil por estado', 'Validade na entrega', 'DIVIDE(SUMX(DemandaUf, DemandaUf[validade_na_entrega] * DemandaUf[demanda_un]), [Demanda (un)])', '0%', 'Parte da validade que sobra quando o lote chega ao estado.'),
    ('5 Brasil por estado', 'Receita no ano (curva ABC)', 'SUM(CurvaAbc[receita_ano_reais])', RMI, 'Receita do ano usada na curva ABC.'),
    ('6 RACI', 'Papel', 'CONCATENATEX(VALUES(Raci[papel]), Raci[papel], " ")', None, 'R faz, A aprova, C é consultado, I é informado. Cada atividade tem um único A.'),
]

RELACOES = [
    ('Skus', 'bu_id', 'Bus', 'bu_id'), ('Estoques', 'sku_id', 'Skus', 'sku_id'), ('Estoques', 'local_id', 'Locais', 'local_id'),
    ('KpisMensais', 'kpi_id', 'Kpis', 'kpi_id'), ('KpisMensais', 'mes', 'Meses', 'mes'), ('KpisMensais', 'bu_id', 'Bus', 'bu_id'),
    ('KpisMensais', 'local_id', 'Locais', 'local_id'), ('Rotas', 'de_id', 'Locais', 'local_id'), ('Rotas', 'incoterm', 'Incoterms', 'incoterm'),
    ('RotasDocumentos', 'rota_id', 'Rotas', 'rota_id'), ('RotasDocumentos', 'documento_id', 'Documentos', 'documento_id'),
    ('DemandaUf', 'uf', 'Ufs', 'uf'), ('DemandaUf', 'sku_id', 'Skus', 'sku_id'), ('DemandaUf', 'mes', 'Meses', 'mes'),
    ('CurvaAbc', 'sku_id', 'Skus', 'sku_id'), ('CanaisItens', 'sku_id', 'Skus', 'sku_id', 'bothDirections'),
    ('CenariosImpacto', 'chave', 'Cenarios', 'chave'), ('Ufs', 'cd_id', 'Locais', 'local_id'),
]
# Rótulos amigáveis para as colunas que aparecem nos visuais
ROTULOS = {
    ('Bus', 'nome_pt'): 'BU', ('Meses', 'Mês'): 'Mês', ('Locais', 'nome_pt'): 'Local', ('Locais', 'cidade'): 'Origem',
    ('Skus', 'nome_pt'): 'Produto', ('Ufs', 'nome'): 'Estado', ('Ufs', 'uf'): 'UF', ('Ufs', 'regiao'): 'Região',
    ('Kpis', 'nome_pt'): 'Número', ('Kpis', 'classe'): 'Classe', ('Kpis', 'nivel'): 'Nível', ('Kpis', 'unidade'): 'Unidade',
    ('Kpis', 'meta'): 'Meta', ('Kpis', 'dono_pt'): 'Dono', ('Kpis', 'decisao_pt'): 'Decisão que ele orienta',
    ('Rotas', 'rota_id'): 'Rota', ('Rotas', 'modal'): 'Modal', ('Rotas', 'incoterm'): 'Incoterm', ('Rotas', 'local_incoterm'): 'Onde o risco passa',
    ('Rotas', 'lead_time_dias'): 'Lead time (dias)', ('Rotas', 'atraso_dias'): 'Atraso (dias)', ('Rotas', 'cargas'): 'Cargas',
    ('Incoterms', 'incoterm'): 'Incoterm', ('Incoterms', 'grupo'): 'Grupo', ('Incoterms', 'vendedor_paga_ate_parada'): 'Vendedor paga até a parada',
    ('Incoterms', 'risco_passa_na_parada'): 'Risco passa na parada', ('CurvaAbc', 'escopo'): 'Escopo', ('CurvaAbc', 'abc'): 'ABC',
    ('CurvaAbc', 'xyz'): 'XYZ', ('CanaisItens', 'estrategia'): 'Estratégia', ('Raci', 'atividade_pt'): 'Atividade', ('Raci', 'time_pt'): 'Time',
}


def id_estavel(*partes):
    return hashlib.md5('|'.join(partes).encode()).hexdigest()[:20]


def modelo():
    tabelas, dados = [], {}
    for nome, arq in TABELAS:
        t, linhas, cab = tabela_csv(nome, arq)
        dados[nome] = (cab, linhas)
        tabelas.append(t)
    # chaves do lado "um" precisam ser únicas
    for rel in RELACOES:
        _, _, para, col = rel[:4]
        if para in dados:
            cab, linhas = dados[para]
            i = cab.index(col)
            vals = [l[i] for l in linhas]
            assert len(vals) == len(set(vals)), 'chave repetida em %s[%s]' % (para, col)
    tabelas.append({
        'name': 'Meses',
        'columns': [
            {'type': 'calculatedTableColumn', 'name': 'mes', 'dataType': 'int64', 'isNameInferred': True, 'sourceColumn': '[mes]', 'summarizeBy': 'none'},
            {'type': 'calculatedTableColumn', 'name': 'Mês', 'dataType': 'string', 'isNameInferred': True, 'sourceColumn': '[Mês]', 'sortByColumn': 'mes'},
        ],
        'partitions': [{'name': 'Meses', 'mode': 'import', 'source': {'type': 'calculated', 'expression':
            'SELECTCOLUMNS(GENERATESERIES(1, 12, 1), "mes", [Value], "Mês", FORMAT(DATE(2026, [Value], 1), "mmm", "pt-BR"))'}}],
    })
    medidas = []
    for pasta, nome, expr, fmt, desc in MEDIDAS:
        m = {'name': nome, 'expression': expr, 'displayFolder': pasta, 'description': desc}
        if fmt:
            m['formatString'] = fmt
        medidas.append(m)
    tabelas.append({
        'name': 'Medidas',
        'columns': [{'type': 'calculatedTableColumn', 'name': '_', 'dataType': 'string', 'isNameInferred': True, 'sourceColumn': '[_]', 'isHidden': True}],
        'partitions': [{'name': 'Medidas', 'mode': 'import', 'source': {'type': 'calculated', 'expression': 'ROW("_", "")'}}],
        'measures': medidas,
    })
    rels = []
    for r in RELACOES:
        d = {'name': id_estavel(*r[:4]), 'fromTable': r[0], 'fromColumn': r[1], 'toTable': r[2], 'toColumn': r[3]}
        if len(r) > 4:
            d['crossFilteringBehavior'] = r[4]
        rels.append(d)
    ordem = [n for n, _ in TABELAS] + ['Meses', 'Medidas']
    return {
        'compatibilityLevel': 1567,
        'model': {
            'culture': 'pt-BR',
            'dataAccessOptions': {'legacyRedirects': True, 'returnErrorValuesAsNull': True},
            'defaultPowerBIDataSourceVersion': 'powerBI_V3',
            'sourceQueryCulture': 'pt-BR',
            'tables': tabelas,
            'relationships': rels,
            'expressions': [{'name': 'BaseDados', 'kind': 'm', 'expression': [
                '"%s" meta [IsParameterQuery = true, Type = "Text", IsParameterQueryRequired = true]' % BASE_URL]}],
            'annotations': [
                {'name': 'PBI_QueryOrder', 'value': json.dumps(['BaseDados'] + [n for n, _ in TABELAS])},
                {'name': '__PBI_TimeIntelligenceEnabled', 'value': '0'},
                {'name': 'PBIDesktopVersion', 'value': '2.137.0'},
            ],
        },
    }


# ---------- relatório ----------
def lit(v):
    if isinstance(v, bool):
        return {'expr': {'Literal': {'Value': 'true' if v else 'false'}}}
    if isinstance(v, (int, float)):
        return {'expr': {'Literal': {'Value': '%sD' % v}}}
    return {'expr': {'Literal': {'Value': "'%s'" % v.replace("'", "''")}}}


def cor(hexa):
    return {'solid': {'color': lit(hexa)}}


class Pagina:
    def __init__(self, nome, titulo):
        self.nome, self.titulo, self.visuais, self.z = nome, titulo, [], 0

    def _add(self, x, y, w, h, single):
        self.z += 1
        nome = id_estavel(self.nome, str(self.z))
        cfg = {'name': nome, 'layouts': [{'id': 0, 'position': {'x': x, 'y': y, 'z': self.z * 1000, 'width': w, 'height': h}}],
               'singleVisual': single}
        self.visuais.append({'x': x, 'y': y, 'z': self.z * 1000, 'width': w, 'height': h, 'config': json.dumps(cfg, ensure_ascii=False), 'filters': '[]'})

    def texto(self, x, y, w, h, linhas):
        pars = []
        for t, tam, negrito, corh in linhas:
            est = {'fontSize': '%dpt' % tam, 'color': corh}
            if negrito:
                est['fontWeight'] = 'bold'
            pars.append({'textRuns': [{'value': t, 'textStyle': est}]})
        self._add(x, y, w, h, {'visualType': 'textbox', 'drillFilterOtherVisuals': True,
                                'objects': {'general': [{'properties': {'paragraphs': pars}}]},
                                'vcObjects': {'background': [{'properties': {'show': lit(False)}}]}})

    def visual(self, x, y, w, h, tipo, papeis, titulo=None, objetos=None, ordem=None):
        # papeis: {'Category': [('Bus','nome_pt')], 'Y': [('Medidas','Receita')]} ; medida se a tabela é Medidas
        fontes, select, proj = {}, [], {}
        for papel, campos in papeis.items():
            proj[papel] = []
            for tab, campo in campos:
                if tab not in fontes:
                    fontes[tab] = 't%d' % len(fontes)
                ref = '%s.%s' % (tab, campo)
                expr = {'Expression': {'SourceRef': {'Source': fontes[tab]}}, 'Property': campo}
                item = {'Measure': expr} if tab == 'Medidas' else {'Column': expr}
                item['Name'] = ref
                rot = ROTULOS.get((tab, campo))
                if rot:
                    item['NativeReferenceName'] = rot
                if not any(s['Name'] == ref for s in select):
                    select.append(item)
                proj[papel].append({'queryRef': ref})
        q = {'Version': 2, 'From': [{'Name': s, 'Entity': t, 'Type': 0} for t, s in fontes.items()], 'Select': select}
        if ordem:
            tab, campo, desc = ordem
            q['OrderBy'] = [{'Direction': 2 if desc else 1, 'Expression': {'Measure' if tab == 'Medidas' else 'Column': {
                'Expression': {'SourceRef': {'Source': fontes[tab]}}, 'Property': campo}}}]
        single = {'visualType': tipo, 'projections': proj, 'prototypeQuery': q, 'drillFilterOtherVisuals': True}
        nomes = {s['Name']: {'displayName': ROTULOS[tuple(s['Name'].split('.', 1))]} for s in select if tuple(s['Name'].split('.', 1)) in ROTULOS}
        if nomes:
            single['columnProperties'] = nomes
        objetos = dict(objetos or {})
        if tipo in ('lineChart', 'clusteredColumnChart', 'clusteredBarChart'):
            objetos.setdefault('legend', [{'properties': {'showTitle': lit(False)}}])
        if tipo == 'tableEx':
            objetos.setdefault('total', [{'properties': {'totals': lit(False)}}])
        if tipo == 'pivotTable':
            objetos.setdefault('subTotals', [{'properties': {'rowSubtotals': lit(False), 'columnSubtotals': lit(False)}}])
        if objetos:
            single['objects'] = objetos
        vc = {'background': [{'properties': {'show': lit(True), 'color': cor('#FFFFFF'), 'transparency': lit(0)}}],
              'border': [{'properties': {'show': lit(True), 'color': cor('#DCE3EA'), 'radius': lit(8)}}],
              'dropShadow': [{'properties': {'show': lit(False)}}]}
        if titulo:
            vc['title'] = [{'properties': {'show': lit(True), 'text': lit(titulo), 'fontColor': cor('#0F1C2C'), 'fontSize': lit(11), 'bold': lit(True)}}]
        else:
            vc['title'] = [{'properties': {'show': lit(False)}}]
        single['vcObjects'] = vc
        self._add(x, y, w, h, single)

    def cartao(self, x, y, w, h, medida, titulo):
        self.visual(x, y, w, h, 'card', {'Values': [('Medidas', medida)]}, titulo,
                    {'labels': [{'properties': {'fontSize': lit(22), 'color': cor('#0F1C2C')}}],
                     'categoryLabels': [{'properties': {'show': lit(False)}}]})

    def segmentador(self, x, y, w, h, tab, campo, titulo):
        self.visual(x, y, w, h, 'slicer', {'Values': [(tab, campo)]}, titulo,
                    {'data': [{'properties': {'mode': lit('Dropdown')}}], 'header': [{'properties': {'show': lit(False)}}]})

    def json(self, i):
        return {'name': id_estavel('secao', self.nome), 'displayName': self.titulo, 'displayOption': 1,
                'width': 1280, 'height': 720, 'config': json.dumps({'objects': {'background': [{'properties': {
                    'color': cor('#F4F6F9'), 'transparency': lit(0)}}]}}), 'filters': '[]', 'ordinal': i,
                'visualContainers': self.visuais}


AZUL, LARANJA, CINZA = '#0F1C2C', '#E8590C', '#5B6B7C'


def cabecalho(p, titulo, linha):
    p.texto(24, 12, 770, 70, [(titulo, 20, True, AZUL), (linha, 11, False, CINZA)])


def paginas():
    ps = []
    # 1. Ciclo de IBP
    p = Pagina('ibp', '1. Ciclo de IBP')
    cabecalho(p, 'Ciclo de IBP: a previsão, a receita e o orçamento', 'Demanda, reconciliação e reunião executiva. Filtre a BU e os meses; os números são da Meridara, uma empresa inventada.')
    p.segmentador(960, 16, 140, 60, 'Bus', 'nome_pt', 'BU')
    p.segmentador(1112, 16, 144, 60, 'Meses', 'Mês', 'Mês')
    for i, (m, t) in enumerate([('Receita', 'Receita'), ('Gap contra o orçamento %', 'Gap vs orçamento (%)'), ('WMAPE %', 'WMAPE (%) · teto 20'),
                                ('Bias %', 'Bias (%) · faixa ±5'), ('FVA pp', 'FVA (pp)'), ('Margem %', 'Margem (%)')]):
        p.cartao(24 + i * 207, 96, 195, 96, m, t)
    p.visual(24, 208, 610, 240, 'lineChart', {'Category': [('Meses', 'Mês')], 'Y': [('Medidas', 'WMAPE %')], 'Series': [('Bus', 'nome_pt')]},
             'WMAPE por mês e BU: o erro sobe junto com a sazonalidade')
    p.visual(646, 208, 610, 240, 'clusteredColumnChart', {'Category': [('Meses', 'Mês')], 'Y': [('Medidas', 'Receita'), ('Medidas', 'Orçamento')]},
             'Receita contra orçamento, mês a mês')
    p.visual(24, 464, 1232, 236, 'tableEx', {'Values': [('Kpis', 'nome_pt'), ('Kpis', 'classe'), ('Kpis', 'nivel'), ('Kpis', 'unidade'), ('Kpis', 'meta'),
                                                        ('Kpis', 'dono_pt'), ('Kpis', 'decisao_pt')]},
             'Métrica, indicador ou KPI: só é KPI o que tem meta, dono e decisão')
    ps.append(p)

    # 2. Importação
    p = Pagina('importacao', '2. Importação')
    cabecalho(p, 'Importação: avião ou navio, e quem corre o risco', 'As 3 fábricas do grupo e as rotas até o Brasil, com modal, Incoterm, lead time, atraso e frete por kg.')
    p.segmentador(1112, 16, 144, 60, 'Meses', 'Mês', 'Mês')
    for i, (m, t) in enumerate([('Aderência das fábricas do grupo %', 'Aderência do grupo (%)'), ('Atraso da chegada (dias)', 'Atraso (dias)'),
                                ('Lead time da importação (dias)', 'Lead time (dias)'), ('Custo landed %', 'Custo landed (%)'),
                                ('Estoque em trânsito', 'Em trânsito'), ('Frete internacional', 'Frete internacional')]):
        p.cartao(24 + i * 207, 96, 195, 96, m, t)
    p.visual(24, 208, 400, 240, 'clusteredBarChart', {'Category': [('Rotas', 'modal')], 'Y': [('Medidas', 'Frete por kg')]},
             'Frete por kg: o avião custa muito mais')
    p.visual(436, 208, 400, 240, 'clusteredBarChart', {'Category': [('Locais', 'cidade')], 'Y': [('Medidas', 'Aderência das fábricas do grupo %')]},
             'Aderência por fábrica do grupo')
    p.visual(848, 208, 408, 240, 'tableEx', {'Values': [('Incoterms', 'incoterm'), ('Incoterms', 'grupo'), ('Incoterms', 'vendedor_paga_ate_parada'),
                                                       ('Incoterms', 'risco_passa_na_parada')]},
             'Incoterm: até onde o vendedor paga e onde o risco passa')
    p.visual(24, 464, 1232, 236, 'tableEx', {'Values': [('Rotas', 'rota_id'), ('Locais', 'cidade'), ('Rotas', 'modal'), ('Rotas', 'incoterm'),
                                                       ('Rotas', 'local_incoterm'), ('Rotas', 'lead_time_dias'), ('Rotas', 'atraso_dias'),
                                                       ('Rotas', 'cargas'), ('Medidas', 'Frete por kg')]},
             'As rotas: a cidade é a origem; o Incoterm diz onde o risco passa para a filial')
    ps.append(p)

    # 3. Rede no Brasil
    p = Pagina('rede', '3. Rede no Brasil')
    cabecalho(p, 'Rede no Brasil: CDs, OTIF e o canal', 'Os 5 CDs regionais e os distribuidores e redes. Filtre a BU e os meses.')
    p.segmentador(960, 16, 140, 60, 'Bus', 'nome_pt', 'BU')
    p.segmentador(1112, 16, 144, 60, 'Meses', 'Mês', 'Mês')
    for i, (m, t) in enumerate([('OTIF dos CDs %', 'OTIF (%) · meta 95'), ('Cobertura dos CDs (dias)', 'Cobertura (dias)'),
                                ('Itens em risco de ruptura', 'Itens em risco'), ('Ocupação dos CDs %', 'Ocupação (%) · teto 85'),
                                ('Frete por caixa', 'Frete por caixa'), ('Sell-in ÷ sell-out', 'Sell-in ÷ sell-out')]):
        p.cartao(24 + i * 207, 96, 195, 96, m, t)
    p.visual(24, 208, 610, 240, 'clusteredBarChart', {'Category': [('Locais', 'nome_pt')], 'Y': [('Medidas', 'OTIF dos CDs %')]},
             'OTIF por CD: o Norte, no fim da cabotagem, fica para trás', ordem=('Medidas', 'OTIF dos CDs %', False))
    p.visual(646, 208, 610, 240, 'lineChart', {'Category': [('Meses', 'Mês')], 'Y': [('Medidas', 'Cobertura dos CDs (dias)')], 'Series': [('Bus', 'nome_pt')]},
             'Cobertura dos CDs por mês e BU')
    p.visual(24, 464, 1232, 236, 'clusteredColumnChart', {'Category': [('Locais', 'nome_pt')], 'Y': [('Medidas', 'Sell-in'), ('Medidas', 'Sell-out')]},
             'Sell-in contra sell-out por distribuidor e rede: acima de 1, o canal está enchendo')
    ps.append(p)

    # 4. Estoque e consignado
    p = Pagina('estoque', '4. Estoque e consignado')
    cabecalho(p, 'Estoque e consignado: o que está no hospital ainda é da Meridara', 'Foto do estoque nos CDs e nos hospitais, a custo. O consignado é da MedTech: próteses e stent.')
    p.segmentador(1112, 16, 144, 60, 'Bus', 'nome_pt', 'BU')
    for i, (m, t) in enumerate([('Estoque nos CDs a custo', 'Estoque nos CDs'), ('Consignado nos hospitais a custo', 'Consignado nos hospitais'),
                                ('Cobertura do estoque (dias)', 'Cobertura (dias)'), ('Unidades que vencem em 90 dias', 'Vencem em 90 dias (un)'),
                                ('Giro do consignado', 'Giro · meta 4x'), ('Consignado perto do vencimento %', 'Vence em 90 d (%) · teto 5')]):
        p.cartao(24 + i * 207, 96, 195, 96, m, t)
    p.visual(24, 208, 610, 492, 'clusteredBarChart', {'Category': [('Locais', 'nome_pt')], 'Y': [('Medidas', 'Consignado nos hospitais a custo')]},
             'Consignado por hospital', ordem=('Medidas', 'Consignado nos hospitais a custo', True))
    p.visual(646, 208, 610, 492, 'pivotTable', {'Rows': [('Locais', 'nome_pt')], 'Columns': [('Bus', 'nome_pt')], 'Values': [('Medidas', 'Cobertura do estoque (dias)')]},
             'Cobertura em dias por local e BU (estoque a custo ÷ demanda diária a custo)')
    ps.append(p)

    # 5. Brasil por estado
    p = Pagina('estados', '5. Brasil por estado')
    cabecalho(p, 'Brasil por estado: a estação anda pelo país', 'A vacina sobe em abril no Sul e no Sudeste e só em outubro no Norte.')
    p.segmentador(808, 16, 140, 60, 'CanaisItens', 'estrategia', 'Estratégia')
    p.segmentador(960, 16, 140, 60, 'Skus', 'nome_pt', 'Produto')
    p.segmentador(1112, 16, 144, 60, 'Meses', 'Mês', 'Mês')
    p.visual(24, 96, 610, 300, 'lineChart', {'Category': [('Meses', 'Mês')], 'Y': [('Medidas', 'Índice do mês')], 'Series': [('Ufs', 'regiao')]},
             'Índice do mês por região: 1,5 é 50% acima da média do ano')
    p.visual(646, 96, 610, 300, 'clusteredColumnChart', {'Category': [('Ufs', 'uf')], 'Y': [('Medidas', 'Demanda (R$)')]},
             'Demanda por estado', ordem=('Medidas', 'Demanda (R$)', True))
    p.visual(24, 412, 610, 288, 'pivotTable', {'Rows': [('Ufs', 'regiao'), ('Ufs', 'uf')], 'Values': [('Medidas', 'Demanda (un)'), ('Medidas', 'Cobertura sem reforço (dias)'), ('Medidas', 'Validade na entrega')]},
             'Cobertura se o estoque não subir e validade que sobra na entrega')
    p.visual(646, 412, 610, 288, 'tableEx', {'Values': [('CurvaAbc', 'escopo'), ('Skus', 'nome_pt'), ('CurvaAbc', 'abc'), ('CurvaAbc', 'xyz'), ('Medidas', 'Receita no ano (curva ABC)')]},
             'Curva ABC (receita) e XYZ (variação) no Brasil e por região')
    ps.append(p)

    # 6. RACI
    p = Pagina('raci', '6. RACI do IBP')
    cabecalho(p, 'Quem faz o quê no ciclo de IBP', 'R faz, A aprova, C é consultado, I é informado. Cada atividade tem um único A. 12 atividades, 8 times.')
    p.visual(24, 96, 1232, 604, 'pivotTable', {'Rows': [('Raci', 'atividade_pt')], 'Columns': [('Raci', 'time_pt')], 'Values': [('Medidas', 'Papel')]},
             'Matriz RACI')
    ps.append(p)
    return ps


def relatorio():
    secoes = [p.json(i) for i, p in enumerate(paginas())]
    cfg = {'version': '5.43', 'themeCollection': {}, 'activeSectionIndex': 0, 'defaultDrillFilterOtherVisuals': True,
           'settings': {'useNewFilterPaneExperience': True, 'allowChangeFilterTypes': True, 'useStylableVisualContainerHeader': True,
                        'exportDataMode': 1, 'useDefaultAggregateDisplayName': True}}
    return {'config': json.dumps(cfg), 'layoutOptimization': 0, 'sections': secoes}


def gravar(caminho, obj):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        if isinstance(obj, str):
            f.write(obj)
        else:
            json.dump(obj, f, ensure_ascii=False, indent=2)
            f.write('\n')


def main():
    sm, rp = NOME + '.SemanticModel', NOME + '.Report'
    gravar(os.path.join(SAIDA, NOME + '.pbip'), {'version': '1.0', 'artifacts': [{'report': {'path': rp}}], 'settings': {'enableAutoRecovery': True}})
    gravar(os.path.join(SAIDA, sm, 'definition.pbism'), {'version': '1.0', 'settings': {}})
    gravar(os.path.join(SAIDA, sm, 'model.bim'), modelo())
    gravar(os.path.join(SAIDA, rp, 'definition.pbir'), {'version': '1.0', 'datasetReference': {'byPath': {'path': '../' + sm}, 'byConnection': None}})
    gravar(os.path.join(SAIDA, rp, 'report.json'), relatorio())
    gravar(os.path.join(SAIDA, '.gitignore'), '**/.pbi/localSettings.json\n**/.pbi/cache.abf\n')
    print('ok:', os.path.join('powerbi', NOME + '.pbip'), len(MEDIDAS), 'medidas,', len(paginas()), 'páginas')


if __name__ == '__main__':
    main()
