# Plano: mapa 3D do S&OP e do IBP de uma multinacional (site e Power BI)

Data: 14/12/2026. Status: aprovado em 14/12/2026, com as decisões da seção 9.

## 1. O objetivo, nas palavras dele

Mostrar como o S&OP e o IBP de uma multinacional trabalham de verdade: olhando o Brasil inteiro, as importações que chegam das fábricas de outros países, as várias BUs e até o estoque que fica no cliente. Não é o PCP de uma fábrica fechada.

O resultado precisa:
- ser bonito e parecer menos artificial;
- trazer uma análise completa, útil para quem trabalha com planejamento;
- ter um mapa 3D em que dá para "entrar", indo do mundo até a linha de produção;
- estar no Power BI, para ele poder dizer que fez lá.

Os dados são sempre fictícios, e nenhuma empresa real é citada.

## 2. O que já está pronto (fase 0)

Branch `mapa-3d-pcp`, commit 3a9ac6c, ainda não publicado:
- uma fábrica 3D com o prédio de planejamento em 3 andares, com o ciclo de IBP (5 reuniões) no andar de cima;
- 6 KPIs do S&OP no topo; cada um abre a tendência de 12 meses, a fórmula e o lugar dele no SAP IBP;
- cenários "E se?" (demanda, atraso do cacau, sábado extra) que repintam a fábrica;
- alertas no estilo torre de controle;
- cartões com os apps do SAP na nuvem, as transações do ERP e links para os projetos, as publicações e a trajetória;
- um tutorial de 9 passos guiado pelo mascote do site.

Quase tudo isso é aproveitado. O que muda é a história (a empresa) e o tamanho do mapa.

## 3. A história: uma multinacional fictícia

Proposta (a decidir):
- **Uma multinacional de saúde com 3 BUs**, porque é o mais próximo da trajetória dele (farma e dispositivos médicos):
  - **Farma:** comprimidos feitos na fábrica do Brasil, mais itens importados de fábricas do grupo na Europa e na Ásia;
  - **MedTech:** implantes e instrumentais importados, com estoque em consignação nos hospitais (o "estoque no cliente");
  - **Consumo:** produtos de farmácia feitos no Brasil, vendidos para redes de farmácia e distribuidores.
- **Fábricas do grupo no exterior** (fictícias): uma na Europa, uma na Ásia e uma na América do Norte, cada uma com o lead time, o modal (navio ou avião) e o porto ou aeroporto de chegada.
- **No Brasil:** a fábrica local, o CD nacional perto de São Paulo, os CDs regionais (Sul, Nordeste, Centro-Oeste, Norte), os clientes (distribuidores, redes de farmácia, hospitais) e o estoque consignado nos hospitais.

Alternativa: manter a fábrica de confeitos e só acrescentar a rede e a importação. É mais barato, mas fica longe da experiência dele.

## 4. O mapa em 3 níveis (o "entrar")

A câmera mergulha de um nível para o outro sem trocar de tela:

1. **Mundo:** um globo estilizado com as fábricas do grupo e as rotas até o Brasil (navio, avião), com o estoque em trânsito andando nelas.
   - Clique numa rota para ver o lead time, o atraso, o custo e o risco.
2. **Brasil:** um mapa com os contornos reais dos estados.
   - Mostra a fábrica, os CDs, os portos e aeroportos, as rotas de caminhão, a cabotagem até o Norte e os clientes.
   - Cada CD mostra cobertura, OTIF e ocupação, com cor de status.
   - Os hospitais com consignação aparecem como pontos com o estoque no cliente.
3. **Planta e CD:** a fábrica de hoje, com o prédio do IBP, e um CD por dentro (porta-paletes, docas, expedição).

Um filtro de BU (Farma, MedTech, Consumo) muda as cores e os números dos 3 níveis.

## 5. A análise completa

| Nível | O que dá para analisar |
|---|---|
| Mundo | lead time de importação, estoque em trânsito, custo landed, aderência ao plano de suprimentos entre empresas do grupo, risco por fábrica e por porto |
| Brasil | cobertura por CD e por BU, OTIF por região, risco de ruptura, custo de frete, estoque consignado (valor, giro, itens perto do vencimento), sell-in contra sell-out |
| Planta | ocupação das linhas, MPS, MRP, qualidade e expedição (como hoje) |
| IBP | as 5 reuniões do ciclo, agora com a visão por BU e o fechamento em valor |

Cenários de rede:
- navio atrasado;
- greve no porto;
- pico de demanda numa região;
- falta de capacidade na fábrica local;
- um hospital pedindo reposição urgente da consignação.

Cada cenário repinta o mapa e mostra o impacto em OTIF, cobertura, custo e receita em risco.

## 6. Como entra no Power BI

- **Os mesmos dados para o site e para o Power BI:** um conjunto de tabelas (locais, rotas, BUs, SKUs, estoques, KPIs mês a mês, cenários) em planilha ou CSV.
- **No Power BI:** o modelo com essas tabelas, as medidas em DAX dos KPIs e 3 ou 4 páginas:
  - Mapa 3D;
  - Ciclo de IBP e KPIs;
  - Rede e importações;
  - Estoque no cliente.
- **O 3D dentro do Power BI:** um visual personalizado (arquivo .pbiviz) feito com o mesmo código 3D do site. Ele lê as tabelas do modelo, então filtros e segmentações (BU, mês, cenário) mudam as cores do mapa. Assim ele pode dizer com segurança: "o mapa 3D é um visual personalizado que fiz para o Power BI, ligado ao modelo de dados".
- **O que vai para o site e o LinkedIn:** um vídeo curto e prints do relatório. O "Publicar na web" do Power BI depende de licença, então não conto com ele. A versão interativa fica no site.
- O Power BI Desktop já está instalado no PC dele. O teste final dentro do Power BI ele faz junto comigo.

## 7. Menos artificial

- **Modelos 3D gratuitos e de licença livre (CC0):** caminhões, navio, avião, armazéns, empilhadeiras e máquinas. Antes de baixar, ele aprova a lista com o nome do arquivo, o site e o tamanho.
- **Mapas com contornos reais,** a partir de dados públicos (IBGE ou Natural Earth). Também com a lista aprovada antes do download.
- **Luz, sombras e materiais melhores,** com cores sóbrias e a cor forte só para o status, como nas referências do LinkedIn.
- **Validar o visual antes de construir tudo:** primeiro uma amostra (um print de um nível pronto) para ele aprovar.

## 8. Fases, esforço e créditos

| Fase | Entrega | Esforço |
|---|---|---|
| 1. História e dados | empresa, BUs, rede, KPIs e cenários numa planilha base, com testes | meia sessão |
| 2. Mundo e Brasil em 3D | os 3 níveis com o mergulho da câmera, CDs, rotas e consignação | 1 a 2 sessões |
| 3. Realismo | modelos 3D, mapa real, luz e sombra, depois de aprovar a amostra | 1 sessão |
| 4. Análise e cenários | painéis por nível, cenários de rede, filtro de BU, tutorial atualizado | 1 sessão |
| 5. Power BI | modelo, DAX, páginas e o visual 3D personalizado | 1,5 a 2 sessões, mais o teste com ele |
| 6. Site, vault e publicação | páginas PT e EN, cards, bot, diário; vai ao ar só com o "Publica" | meia sessão |

Total: de 6 a 8 sessões de trabalho.

A estimativa de créditos fica na nota do vault (privada), não aqui.

**Como gastar menos:**
- **Cada fase numa conversa nova, a partir deste plano.** É o que mais pesa: nesta conversa, cada passo relê cerca de 270 mil tokens de histórico.
- **Fases mecânicas com o modelo Sonnet,** que é mais barato: dados, DAX e textos.
- **Menos prints nos testes:** testar por código e mandar só os prints finais.
- **Aprovar o visual por amostra antes de construir tudo.**

## 9. Decisões

Tomadas em 14/12/2026:
1. **Empresa fictícia:** multinacional de saúde com 3 BUs (Farma, MedTech, Consumo). A fábrica 3D vira farmacêutica (compressão, blister, embalagem). A de confeitos sai.
2. **Power BI:** visual 3D personalizado (.pbiviz) dentro do Power BI, com o mesmo código do site e ligado ao modelo de dados.

Ainda em aberto:
3. O nome da empresa fictícia (precisa não existir de verdade).
4. O ritmo: a recomendação é uma fase por conversa nova, começando pela fase 1.

## 10. Andamento

- 14/12/2026: fases 1 e 2 feitas e aprovadas. Da fase 3, os pedidos novos do Alexandre (Incoterm, documentos, canais e consignado, estados, filtro, IBP com RACI) e o realismo (contornos do Natural Earth e do IBGE, modelos da Kenney) estão na branch `mapa-3d-pcp`. Falta o card na página inicial e a fase do Power BI.
- 14/12/2026: página em inglês `projetos/mapa-pcp-en.html` feita, com o mesmo texto da página em português. O nome de cidade que muda em inglês (Antuérpia, Antwerp) e os nomes de registro e de app do SAP que tinham palavras em português agora seguem a língua da página.
- 14/12/2026: card do mapa na página inicial, em português e em inglês, como primeiro projeto da lista, com a prévia de 1280x800 (o nível Mundo, gerada pelo Edge sem janela). Falta a fase do Power BI.

