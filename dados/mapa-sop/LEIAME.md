# Dados do mapa de S&OP e IBP para o Power BI

Tudo é fictício. Os arquivos saem de `assets/js/pcp-rede.js` (os mesmos números do site) e não devem ser editados à mão:

```
node scripts/gerar_csv_mapa.mjs
```

Formato: separador `;`, vírgula decimal, UTF-8 com BOM. No Power BI, use a localidade Português (Brasil).

## Tabelas

| Arquivo | Uma linha é | Chave | Liga com |
|---|---|---|---|
| `locais.csv` | um ponto do mapa (fábrica, porto, aeroporto, CD ou cliente), com latitude e longitude | `local_id` | `cd_id` aponta para o CD que atende o cliente |
| `rotas.csv` | um trecho entre dois locais, com modal, lead time, atraso, frete, peso no mês e Incoterm | `rota_id` | `de_id` e `para_id` em `locais`, `incoterm` em `incoterms` |
| `incoterms.csv` | um Incoterm 2020: até qual parada o vendedor paga e em qual o risco passa (0 fábrica, 1 transportador, 2 cais ou aeroporto de origem, 3 a bordo, 4 destino, 5 descarregado) | `incoterm` | |
| `documentos.csv` | um documento da viagem, quem emite e o que é | `documento_id` | |
| `rotas_documentos.csv` | os documentos de cada trecho, na ordem em que aparecem | `rota_id` + `ordem` | `rota_id` em `rotas`, `documento_id` em `documentos` |
| `bus.csv` | uma BU, com receita, custo e orçamento do mês | `bu_id` | |
| `skus.csv` | um produto | `sku_id` | `bu_id` em `bus`, `origem_id` em `locais` |
| `estoques.csv` | o estoque de um produto num CD (`cd`) ou num hospital (`consignado`) | `local_id` + `sku_id` | `locais` e `skus` |
| `kpis.csv` | a definição de uma métrica, indicador ou KPI | `kpi_id` | |
| `kpis_mensais.csv` | o valor de um número num mês, local e BU (2026) | `data` + `local_id` + `bu_id` + `kpi_id` | `local_id` = `rede` é o Brasil inteiro; `bu_id` = `todas` é a soma das BUs |
| `cenarios.csv` | um cenário com um valor do controle, com e sem a ação | `chave` | |
| `cenarios_impacto.csv` | o status de um local ou rota dentro do cenário | `chave` + `id` | `chave` em `cenarios` |
| `ufs.csv` | um estado, com região, CD que atende, centro (lat e lon) e população | `uf` | `cd_id` em `locais` |
| `demanda_uf_mensal.csv` | um produto num estado num mês: demanda em unidades e em reais, índice do mês contra a média, cobertura se o estoque não subir e validade que sobra na entrega | `uf` + `sku_id` + `mes` | `ufs` e `skus` |
| `curva_abc.csv` | a classe ABC (receita) e XYZ (variação) de um produto no Brasil (`BR`) ou numa região | `escopo` + `sku_id` | `skus` |
| `canais_itens.csv` | um produto num canal de venda, com a estratégia (MTS, MTO, campanha, consignação) | `canal_id` + `sku_id` + `estrategia` | `skus`; é a tabela do filtro do mapa |
| `raci.csv` | o papel de um time numa atividade do ciclo de IBP (R, A, R/A, C ou I) | `atividade_id` + `time_id` | uma atividade tem um único A |

## Como somar

- **Média de um número em vários locais ou BUs:** sempre ponderada pela coluna `peso`: `SUMX(tabela, valor * peso) / SUM(peso)`.
- **Valores em reais** (`receita`, `orcamento`, `estoque-transito`, `consignado-valor`, `sell-in`, `sell-out`, `frete-internacional`): somar direto, sem peso.
- **Cobertura em dias:** estoque a custo dividido pela demanda diária a custo, não a média das coberturas.

## Classe de cada número

A coluna `classe` de `kpis.csv` diz o que ele é. Só é **KPI** o que tem meta, dono e decisão. **Indicador** mostra uma relação. **Métrica** é o dado bruto.

## Estados e IBP no Power BI

- **Mapa por estado:** `ufs.csv` tem latitude e longitude do centro de cada estado. No visual de mapa (Azure Maps), use `uf` como local e `demanda_reais` como tamanho; ou um Shape Map com o contorno dos estados.
- **Mês animado:** coloque `mes` de `demanda_uf_mensal.csv` num segmentador de reprodução (play axis), como o mapa faz.
- **Cobertura e validade:** são valores do estado no mês; para a região, faça a média ponderada pela `demanda_un`.
- **Filtro igual ao do mapa:** relacione `canais_itens.csv` com `skus.csv` por `sku_id` e use `canal_id` e `estrategia` como segmentadores.
- **RACI:** matriz com `atividade_pt` nas linhas, `time_pt` nas colunas e `papel` nos valores.

## Relatório pronto (pasta `powerbi/` do repositório)

`powerbi/Meridara IBP.pbip` é um projeto do Power BI Desktop em texto, gerado por `scripts/gerar_powerbi.py` a partir destas tabelas. Abra o `.pbip` no Power BI Desktop, clique em **Atualizar** e escolha **Anônimo** para `https://alexandrewang.vercel.app/`: os dados vêm deste site, sem arquivo local. Para ler de uma pasta do computador, troque o parâmetro `BaseDados` em Transformar dados.

São 17 tabelas, 40 medidas DAX em pastas (1 Ciclo de IBP a 6 RACI) e 6 páginas: Ciclo de IBP, Importação, Rede no Brasil, Estoque e consignado, Brasil por estado e RACI do IBP. O que deixa o relatório com a cara de quem o assina: revisar e reescrever as medidas, trocar o layout e o tema e gravar a explicação com a própria voz.

## Visual 3D no Power BI (`powerbi/Mapa 3D do IBP.pbiviz`)

Visual próprio, feito com o kit oficial da Microsoft (`powerbi-visuals-tools`) a partir do mesmo Three.js e dos mesmos contornos (Natural Earth e IBGE) que o site usa. Código em `powerbi/visual-mapa3d/src/visual.ts`; para gerar de novo: `npm install` e `npx pbiviz package` nessa pasta.

1. No painel Visualizações, clique nos três pontos, **Importar um visual de um arquivo** e escolha o `.pbiviz`.
2. **Barras por local:** `Locais[nome_pt]` em *Local ou UF*, `Locais[lat]` e `Locais[lon]` (Média) em Latitude e Longitude, uma medida em *Altura* (por exemplo, OTIF dos CDs %). Opcional: uma medida de 0 a 2 em *Status* pinta de verde, amarelo ou vermelho.
3. **Estados:** `Ufs[uf]` em *Local ou UF* e uma medida em *Altura*, sem latitude e longitude: cada estado sobe conforme o valor.
4. Os botões Auto, Brasil e Mundo trocam o nível; arraste para girar e role para aproximar. Clique numa barra ou num estado para filtrar o relatório (Ctrl para somar); clique no vazio para limpar.
