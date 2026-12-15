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

## Como somar

- **Média de um número em vários locais ou BUs:** sempre ponderada pela coluna `peso`: `SUMX(tabela, valor * peso) / SUM(peso)`.
- **Valores em reais** (`receita`, `orcamento`, `estoque-transito`, `consignado-valor`, `sell-in`, `sell-out`, `frete-internacional`): somar direto, sem peso.
- **Cobertura em dias:** estoque a custo dividido pela demanda diária a custo, não a média das coberturas.

## Classe de cada número

A coluna `classe` de `kpis.csv` diz o que ele é. Só é **KPI** o que tem meta, dono e decisão. **Indicador** mostra uma relação. **Métrica** é o dado bruto.
