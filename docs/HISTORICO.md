# Histórico do site

Registro dia a dia de tudo o que entrou no site, do mais antigo para o mais novo. Cada linha traz o hash do commit: para ver o motivo completo e o que mudou, rode `git show HASH`.

Ao terminar um trabalho, acrescente as linhas do dia no fim deste arquivo, no mesmo formato.

## Fase 0. Primeira versão

### 14/06/2026

- `a33e972` Add files via upload

## Fase 1. Redesenho

### 23/10/2026

- `2e458ce` Redesenha o portfólio e adiciona projetos e publicações
- `dfd3bc5` Versão em inglês no novo visual e imagem de compartilhamento
- `0402cf8` Reorganiza o site em Trajetória, Projetos e Publicações
- `3064b4b` Adiciona o GitHub nos contatos do site

### 24/10/2026

- `c0856a5` Pede o e-mail antes de baixar o currículo e oferece o WhatsApp
- `2441458` Publica o vídeo e o artigo sobre erro de forecast
- `012663e` Troca o vídeo de Incoterms pela versão narrada, com legendas
- `55e8909` Segurança, SEO, engajamento e simulador de Incoterms
- `3401c87` Publica o vídeo e o artigo "Importação, o jogo dos prazos"
- `7087fe4` Coloca o artigo de importação no padrão novo do site

### 26/10/2026

- `bbdadda` Publicações em inglês
- `4dd256b` Troca o vídeo do forecast pela versão com efeitos

### 27/10/2026

- `de2d25d` Adiciona o projeto Caçador de Vencimentos
- `a7edcce` Troca o vídeo de Incoterms por um Reel vertical refeito
- `0d24258` Tira os sinais de template do visual do site
- `6c4fb64` Junta os ajustes de design na main

### 28/10/2026

- `70c1820` Publicações na voz do Alexandre e WhatsApp sem número à mostra
- `7deed3d` Projetos em inglês com seletor PT/EN

## Fase 2. Projetos interativos

### 29/10/2026

- `9830ee6` Validador de documentos roda no navegador
- `4376d8d` Página de automações com Power Automate

### 03/11/2026

- `7254b53` Modelo de S&OP mensal (PPTX PT e EN) e prints dos slides
- `ffb1b72` Download de arquivo liberado pelo e-mail (mesma janela do currículo)
- `66f72e7` Página S&OP mensal slide a slide
- `e7f8b6e` S&OP page in English
- `4de5b6c` Slide do waterfall do forecast no S&OP (19 slides)
- `b5bf0e8` Card do S&OP na home, sitemap e prévia
- `fb1acbe` Correções da revisão: trânsito pelo pipeline, SLOB do estoque e lag 3 convergindo
- `45c5982` SLOB lote a lote: unidades, valor, provisão e estratégia por faixa
- `5cbf2ac` E-mail antes de usar as demonstrações (validador, boletim, automações e app)

### 04/11/2026

- `8270e8c` Produtos da Sanofi na trajetória, com fotos do Wikimedia Commons
- `ec725bb` Produtos da Sanofi: principais marcas de Established Products em fundo branco
- `9084b1b` Portfolio Sanofi: Specialty Care e Vacinas
- `48f08f3` Portfolio Sanofi: legendas por business unit
- `f0a1f5f` Portfolio Funed: BU de medicamentos sinteticos
- `72ba546` Portfolio Funed: sem BU, Entecavir como PDP com Farmanguinhos
- `ff6b4cc` Funed: volta a descricao completa do estagio (tres itens)
- `d3dcac9` Portfolio Hering: piramide de produto (basicos, sazonal, newness)

## Fase 3. Backend e dados

### 05/11/2026

- `c1f13ed` Ingles automatico fora do Brasil, Conquistas em carrossel e novas transicoes
- `c8ca41a` Intro mais tecnica e novo texto do projeto A3 (PT e EN)
- `d1dc88e` Contato e leads gravam no Supabase
- `d7f936a` Painel /admin para ler mensagens e leads
- `36b3b49` Docs e migracao do Supabase no repositorio

### 06/11/2026

- `3f100f5` Supabase: limites no servidor, aviso por e-mail e detalhe dos leads
- `8feb0f1` Docs: admin criado e liberado no Supabase
- `5bea5c7` Visitas: registro de acesso e jornada, com paginas de privacidade
- `f77bd41` Trajetoria: produtos da linha Epic da Abbott, com tamanhos
- `4555a85` Painel de visitantes: formato de tempo, sitemap e documentacao
- `6ef79b5` Visitas: localizacao aproximada, etiqueta de link e fuso de Brasilia
- `e1b2d15` Painel de visitantes diz o que falta em vez de ficar zerado
- `131207f` Visitas funcionam sem variavel de ambiente nenhuma
- `313cf9e` Corrige o tempo por secao, que nunca era registrado
- `cf4ce68` Validacao: barreira de origem e teste de saude mostrando o token
- `3d0cd35` Docs: validacao por token ligada e barreira de origem
- `77932a2` Painel: quem acessou mais, estados no lugar do CEP
- `7fbf367` Redesenha os graficos do painel de visitantes
- `7dc77af` Painel em portugues: traduz caminhos e junta a home
- `4722aba` Banco pronto para guardar o dono da rede, coleta ainda desligada
- `cdeed81` Painel mostra o dono da rede, com aviso de privacidade atualizado
- `2b4e405` Hero ganha cartao de indicadores com numeros que sobem
- `2077989` Revert "Hero ganha cartao de indicadores com numeros que sobem"
- `cbc9238` Trajetoria: a linha acompanha a leitura e os pontos acendem
- `4c3d095` Progresso de leitura nas paginas longas
- `99d36e4` Aviso na hora quando alguem de empresa se interessa

### 07/11/2026

- `18872b4` Bandeiras do Brasil e dos EUA no seletor de idioma
- `73cad00` Protecao contra copia: deteccao, regras para robos e licenca

### 08/11/2026

- `a14e591` Revisao de SEO: dados estruturados, hreflang x-default e head das paginas de privacidade

## Fase 4. Migração para Cloudflare (branch)

### 12/11/2026

- `ef0c922` Migra Supabase e Vercel para Cloudflare (Workers + D1 + Access) **[branch `cloudflare-d1`, não está na `main`]**

## Fase 5. Conteúdo e refinamento

### 13/11/2026

- `2f00953` Tira os enfeites que nao carregam informacao
- `1543cb9` Trajetoria com modo STAR e painel que oculta itens da home

### 16/11/2026

- `08df388` Faixa de produtos na Hypera, com as marcas de maior valor
- `2be883f` Projetos ligados a trajetoria: filtro por empresa
- `595652e` Edicao ao vivo, palavras-chave, curriculo por area e ping do banco
- `338d6f2` Mapa da trajetoria, boletim detalhado e curriculos impessoais
- `da83009` Publicacao sobre reposicao de estoque, com simulador
- `1f0cea0` Painel de invoices de importacao, com dados ficticios
- `9da303b` Publicacao sobre cobertura de estoque que engana
- `d6d000f` Publicacao sobre MPS que cabe na linha, com simulador
- `85589a7` Painel de capacidade e cobertura de uma fabrica de confeitos
- `43dbed5` Revisao de seguranca, mapa com letreiros e animacoes

### 17/11/2026

- `b54c2c4` Mapa com estados em marca d'agua e Abbott em vidro
- `02f671e` Mapa: FUNED como a sede real e letreiros legiveis no telhado

## Fase 6. Documentação

### 18/11/2026

- `7bffa82` README reescrito com passo a passo para retomar com qualquer IA, e este histórico
- `306f04a` Migrações de `itens_site` (13/11) e `textos_site` (16/11) copiadas do Supabase para `supabase/migrations/`

## Fase 7. Segurança e acesso

### 22/11/2026

- Site liberado só para o estado de São Paulo (`middleware.js`), com chave no painel para desligar
- Mesmo dia, ajuste: fora de SP o site não fecha mais, leva para a versão em inglês; Últimas jornadas no topo do painel
- Bloqueio de visitantes: `rede_id` (hash fixo do IP com o sal, IP não gravado), tabela `bloqueios`, botão Bloquear nas jornadas e Bloquear e-mail nos leads
- Tempo no site e rede em cada jornada do painel
- Texto não selecionável, cópia e atalhos bloqueados, marca d'água e impressão desativada
- Aba Visitantes virou painel visual: 4 cartões com tendência contra o período anterior e minilinha, jornadas com etiquetas coloridas, mapa de acessos (mundo, Brasil, SP) e cartão escuro de acesso e bloqueios. Nova função `resumo_painel` e contornos em `assets/js/admin-mapa.js`

### 24/11/2026

- Revisão de segurança contra os 10 ataques mais comuns (tabela em `docs/SUPABASE.md`)
- Verificação em duas etapas (TOTP) no `/admin/`, exigida também pelo banco via `is_admin()`
- `is_admin()` e `sessao_do_dia()` fechadas para visitante anônimo; escrita de `textos_site` e `itens_site` pela mesma regra do painel
- Teto diário nos avisos de cópia; `.gitignore` contra `.env` e chaves

### 25/11/2026

- Aba Pergunte (PT) e Ask (EN): assistente com IA (Google Gemini, plano gratuito) que responde sobre a trajetória, os projetos e o código do site
- Base de conhecimento gerada só com conteúdo público (`scripts/gerar_conhecimento.py`)
- Limite diário por rede no banco (`registrar_pergunta`) e seção nova na página de privacidade
- O assistente virou um balão flutuante em todas as páginas (`assets/js/balao.js`), com modelo reserva quando o Gemini está sobrecarregado
- O assistente deixou de explicar como o site foi construído: README do site fora da base, regra de recusa e sugestões de pergunta trocadas
- Proteção do assistente contra vazamento: regras confidenciais, filtro de saída (trechos das regras, nomes de variáveis, chaves e tokens viram recusa padrão) e gerador que apaga comentários do HTML e para se achar algo com cara de segredo
- Banco: tabelas de loja fechadas só para o admin e escritas públicas desnecessárias cortadas; teste de ataque com a chave pública barrado em tudo

### 08/12/2026

- Publicação Ozempic ou Mounjaro (Lilly x Novo Nordisk), a primeira pílula de mercado: vídeo com legendas em PT e EN, comparativo em PDF com as fontes nas duas línguas, cartões na home e no `en.html`, sitemap e nomes no painel

### 09/12/2026

- Foto do hero com fundo marinho (`assets/img/alexandre-wang-marinho.jpg`, nome novo por causa do cache de 7 dias das imagens)
- Topo vivo: rede 3D de fábrica, CDs e lojas atrás da foto, com caixas andando pelas rotas (`assets/js/topo-vivo.js`)
- Trajetória resumida: 3 tópicos por empresa e botão Ver mais / Show more
- Marca d'água com metade da opacidade (de 6% para 3%)
- Pasta do site mudou para `D:\Segundo Cérebro\Segundo Cérebro\07-Site\alexandrewang` (worktrees reparados com `git worktree repair`)
- Conquistas com o que estava só no LinkedIn: prêmios Abbott Excellence Award Enduring (jun 2024) e Pioneering pela automação do táxi (ago 2023), e as certificações SITTech SP 2026 (Moovi Education), Power BI: Formação Básica (LinkedIn Learning), Excel Avançado 2.0, Gerenciamento de processos (Pipefy) e Fundamentos de Administração Financeira (FGV). Seis cartões ganharam a imagem do prêmio ou do certificado (`assets/img/conquistas/`), que abre grande no visualizador da Trajetória
- Avatar guia na página principal (PT e EN): desenho do Alexandre que segue o cursor, fala uma frase por seção e abre o assistente. Ideia tirada do Reel de portfólio com avatar 3D salvo no vault
- Rede do topo clicável: cada bloco mostra o nome e leva a uma seção, com onda no chão ao clicar. O avatar passou a convidar a clicar nos blocos, e as falas dele por seção foram corrigidas na versão em inglês (ids diferentes)
- Rede do topo refeita a pedido do Alexandre: os cubos e caixas viraram ícones com nome (gráfico, maleta, vídeo, prédio, loja, troféu, envelope) e pontos de luz nas rotas
- Topo mais limpo a pedido do Alexandre: mapa em canvas trocado por órbita de ícones em volta da foto redonda, fundo só com um brilho suave, avatar trocado por um mascote original (caixinha de supply chain com óculos, cápsula e gráfico) que passa a ser o único botão do assistente, e correção do menu que sobrava 9 px em telas estreitas
- Trajetória: cada formato (Tópicos, STAR, Palavras-chave) com subtítulo e explicação, o mascote sai do canto e vai até o seletor para guiar, e o mapa virou parte fixa da Trajetória, sem botão de ligar
- Mais interação a pedido do Alexandre: turma de quatro mascotes originais (Caixinha, Cápsula, Dado, Faísca) em rodízio a cada sessão, mascote andando no mapa no lugar do pino, botões de tema por empresa com a frase do próprio cartão e ícones nos projetos e filtros
- Órbita aparece em qualquer largura de tela; ícones no menu, nos cartões do topo (com Conquistas) e nos títulos das seções; balão de fala do mascote escondido no celular para não cobrir o conteúdo
- Duas certificações de nov/2026 nas Conquistas: SENAI (IA generativa com Google Antigravity, imagem com o documento de identidade tarjado) e Ka Solution (SAP para Iniciantes)
- 11/12/2026: a foto do topo vira e mostra o QR code do site (mouse em cima; toque ou teclado alternam). As mudanças de influência, frase do topo e publicação sobre estoque no cliente ficaram só na branch influencia-e-comercial: o Alexandre não aprovou
- 11/12/2026: assistente com OpenRouter como IA principal (NVIDIA Nemotron 3 Ultra, gratuito, com Nemotron 3.5 Super de reserva no próprio OpenRouter) e Gemini como reserva final. Chave em OPENROUTER_API_KEY na Vercel; sem ela, segue só o Gemini. Avisos do balão, da aba Pergunte e da privacidade atualizados
- 11/12/2026: mascote e assistente conforme a página (assets/js/contexto.js): frase do mascote por projeto, publicação e seção, saudação e sugestões de pergunta do chat por contexto, e a página atual enviada ao api/chat.js para entender "este projeto"
- 11/12/2026: chat blindado (api/chat.js): pedidos de instruções, dados pessoais, senhas e texto completo são recusados antes de chamar a IA; respostas com telefone, e-mail, CPF, CEP, endereço, salário ou mais de 30 palavras copiadas do material são trocadas pela recusa; falas forjadas no histórico são descartadas; resposta limitada a 2500 caracteres
- 12/12/2026: segurança no padrão do IFOMME: cabeçalhos próprios da API (CSP fechada, noindex), limite de tamanho do pedido no chat (32 KB, 413) e na contagem de visitas (16 KB), freio de rajada na memória (chat: 5 perguntas em 10 s por rede; visitas: 40 em 10 s), aviso à IA de que o texto do visitante é só pergunta, /api/ fora de todos os robôs, ping só aceita GET, llms.txt para buscas com IA (sem o projeto de planejamento comercial)
- 12/12/2026: freio de rajada do assistente passou para o banco (migração 20261212120000): 5 perguntas por rede a cada 10 s, com trava por rede para pedidos simultâneos. Testado no ar: 6 perguntas ao mesmo tempo, 1 barrada (429)

### 14/12/2026

- Mapa 3D do S&OP e IBP, fase 1 (só dados), na branch `mapa-3d-pcp`: a fábrica de confeitos saiu e entrou a multinacional fictícia de saúde Meridara (nome escolhido pelo Alexandre; a busca na web não achou empresa de saúde com o mesmo nome, o INPI não foi consultado), com as BUs Farma, MedTech e Consumo
- `assets/js/pcp-rede.js` (novo): 3 fábricas do grupo no exterior, rotas, portos e aeroportos, fábrica local, CD nacional e regionais, clientes, estoques, consignação nos hospitais, métricas, indicadores e KPIs com 12 meses e 5 cenários de rede
- CSVs para o Power BI em `dados/mapa-sop/` (`scripts/gerar_csv_mapa.mjs`), com guia das tabelas no `LEIAME.md` da pasta
- Testes: de 2.128 para 11.246 verificações
- Para a fase 2: o cenário da fábrica agora usa `atrasoIfa` (era `atrasoCacau`) e devolve `ocupacaoGargalo` e `coberturaFoco` (eram `ocupacaoL3` e `coberturaCho`); o gargalo é a `L2` (`LINHA_GARGALO`) e o item em foco é `FAR-01` (`SKU_FOCO`). Por isso o painel "Cenários" não abre até `assets/js/mapa-pcp.js` ser ajustado
- Mapa 3D, fase 2 (na mesma branch `mapa-3d-pcp`): o mapa ganhou 3 níveis na mesma tela, Mundo, Brasil e Planta, com botões, voo de câmera e uma fusão rápida na troca, sem recarregar a página. O mundo é um mapa de pontos com as 3 fábricas do grupo e as rotas de navio e avião até o Brasil, com cargas andando e a cor pelo atraso. O Brasil é um contorno simplificado feito à mão em latitude e longitude, com portos, aeroportos, a fábrica de Anápolis, os CDs, os hospitais com consignação, caminhões e a cabotagem até o Norte e Suape
- Cena nova em `assets/js/mapa-rede-cena.js` e textos, KPIs e alertas da rede em `assets/js/pcp-rede-mapa.js` (sem DOM, testado no Node). Cada local e cada rota abre um cartão com o que é, KPIs, BUs, o que muda no S&OP, SAP ERP (ME21N UB, VL10B, MIGO, MB5T; consignação KB, KE, KR, KA, estoque especial W, MB58), SAP IBP e links para o portfólio
- Filtro de BU (Todas, Farma, MedTech, Consumo) muda cores, KPIs do topo e cartões; o que não é da BU fica cinza
- Consertado o que a fase 1 deixou quebrado: o painel Cenários usa `CENARIOS_REDE` e `simularRede` e abre no nível onde o cenário acontece; os alertas juntam a fábrica e a rede; o tutorial do mascote passa pelos 3 níveis; os textos da página falam da Meridara e das 15 etapas (tabela gerada a partir de `ETAPAS`); base do assistente regerada
- Botão "Planta" da câmera virou "De cima", para não confundir com o nível Planta
- Testes: de 11.246 para 13.951 verificações. Testado no navegador do app em 1440x900 e 375x812, tema claro e escuro, sem erro no console (só o 501 do `/api/visita`, que não existe no servidor local)
- O Alexandre aprovou as imagens dos 3 níveis (Mundo, Brasil e Planta) em 14/12/2026. A fase 3 começa pela lista dos arquivos a baixar, com site e tamanho, para ele aprovar
- Mapa 3D, pedidos do Alexandre depois da fase 2 (14/12/2026), bloco 1, na branch `mapa-3d-pcp`: cada rota de importação ganhou um Incoterm 2020 (DAP, FOB, CIF, CPT na contingência e FCA), com a faixa do cartão mostrando até onde o vendedor paga e onde o risco passa, o texto do que isso muda no S&OP e o lugar do Incoterm no pedido do SAP. O nível mundo tem 3 modos: Status, Avião x navio (cor pelo modal e valor por kg) e Incoterm (cor pelos grupos F, C e D, com uma bandeira no ponto da viagem em que o risco passa)
- Avião x navio: peso por unidade de cada item importado (`PESO_UN`), frete de referência por kg e viagem por modal (`FRETE_KG`, `VIAGEM`). O cartão mostra por que a rota usa aquele modal e a tabela "E se viesse de navio/avião?" com frete, frete sobre o valor, dias de viagem e dinheiro parado em trânsito. O frete das rotas de importação foi revisto para valores realistas (o aéreo da Europa caiu de R$ 410 mil para R$ 80 mil no mês)
- O "Biológico refrigerado" (FAR-05) virou "Vacina da gripe (2 a 8 °C)", sem mudar nenhum número
- Documentos de cada trecho (`DOCUMENTOS`, `documentosDaRota`): invoice, packing list, CoA, B/L ou AWB, CE Mercante, registro de temperatura, LPCO da Anvisa, DUIMP e NF-e na importação; NF-e, CT-e e MDF-e no Brasil; e os 3 documentos da consignação no cartão do hospital
- Botão Portfólio: cada publicação e cada projeto do site com os lugares do mapa onde aparece (`ondeNoMapa`); o texto sobre os dois líderes do mercado de canetas entrou na revisão de portfólio e nas fábricas do grupo
- CSVs novos para o Power BI: `incoterms.csv`, `documentos.csv` e `rotas_documentos.csv`; `rotas.csv` ganhou peso, Incoterm e local. Testes: de 13.951 para 17.370 verificações
- Bloco 2 (mesma data e branch): módulo novo `assets/js/pcp-canais.js`, sem DOM, com 7 canais de venda (rede de farmácias, distribuidor, franquia, consignação, venda direta a hospitais, licitação pública e loja online), a estratégia de produção de cada item (MTS, MTO, campanha ou consignação) e o ciclo do consignado em 8 passos, cada um com o documento, a transação do SAP e o que costuma dar errado, mais a comparação com a consignação de joias. Botão Canais no mapa e, no cartão do hospital, o atalho para o ciclo. Testes: 18.023 verificações
- Bloco 3 (mesma data e branch): módulo novo `assets/js/pcp-regioes.js`, sem DOM: os 27 estados com centro e população do Censo 2022, sazonalidade por família de item e por região (dengue, gripe, campanha da vacina, festas, cirurgia eletiva e uso contínuo), demanda por estado e mês, curva ABC e XYZ do Brasil e de cada região, cobertura se o estoque não subir antes do pico, validade que sobra na entrega e simulador de falta com 3 regras (proporcional, igualar a cobertura e prioridade por canal). Na cena, uma coluna de 6 lados por estado no nível Brasil (`pintarColunas`); na página, o modo Estados com item, leitura, mês, botão de passar o ano e o cartão de cada estado
- Bloco 4: filtro de BU, produto, estratégia (MTS, MTO, campanha, consignado) e canal de venda em `assets/js/pcp-filtro.js` (`mapaDoFiltro`). O que não entra no filtro some do mapa (`esconderLocal` e `esconderRota`), em vez de ficar cinza, como o Alexandre pediu; os KPIs seguem a BU dos itens filtrados; o fluxo de baixo, os alertas, os canais, os estados e os cartões mostram só os itens do filtro
- Bloco 5: o mapa passa a ser do IBP, a pedido do Alexandre ("conversar com o IBP, não só com o S&OP"). Módulo novo `assets/js/pcp-ibp.js`: o que é IBP, os 5 módulos do SAP IBP e onde cada um aparece no mapa, 8 dados mestres (Location, Product, Customer, Location Product, Location Source, Customer Source, Production Source, Resource), 9 algoritmos, a integração com o S/4HANA (CPI-DS e RTI) e a matriz RACI de 12 atividades com 8 times (um único A por linha). Botão IBP com o painel e, em cada cartão de local e rota, o dado mestre, os key figures, o algoritmo e quem decide. Título da página trocado para "Mapa 3D do IBP: do mundo ao caminhão"
- CSVs novos: `ufs.csv`, `demanda_uf_mensal.csv`, `curva_abc.csv`, `canais_itens.csv` e `raci.csv`. Testes: de 18.023 para 20.351 verificações
- Realismo (mesma data e branch), depois de o Alexandre aprovar a lista de arquivos: contornos reais da terra e das fronteiras (Natural Earth 1:110m, domínio público) e dos 27 estados (malha do IBGE, qualidade mínima), simplificados por `scripts/gerar_contornos.mjs` em `assets/js/pcp-contornos.js` (55 KB). A simplificação é feita por trecho de divisa, então os vizinhos ficam com a mesma linha. A geografia (ponto dentro do polígono, terra ou mar, estado de um ponto e as rotas pelo mar) saiu da cena para `assets/js/pcp-geo.js`, sem DOM e testada
- Modelos 3D da Kenney (CC0): navio de contêineres (Watercraft Kit), caminhão baú (Car Kit) e fábrica com tanque e chaminé (City Kit Industrial), convertidos por `scripts/gerar_modelos.mjs` em `assets/js/pcp-modelos.js` (80 KB): cada triângulo pega a cor da paleta da Kenney e vira um material do mapa, sem textura nem GLB no site. As normais são calculadas no navegador
- Na cena: placa do Brasil com o contorno real, divisas dos estados, fronteiras dos vizinhos, cada estado pintado no modo Estados e clique em qualquer ponto do estado (`ufNoRaio`). Testes: de 20.351 para 20.490 verificações
- Página em inglês do mapa 3D (14/12/2026, branch `mapa-3d-pcp`): `projetos/mapa-pcp-en.html`, tradução da página em português, com as duas URLs no `sitemap.xml` e em `PAGINAS_NOME` do painel. Antes dela, o botão EN e o `middleware.js` (que leva quem é de fora para a versão `-en`) caíam numa página que não existia
- No mapa: `cidadeDe` em `pcp-rede.js` (Antuérpia vira Antwerp em inglês), nomes de registro do ciclo do consignado e de app do SAP IBP nas duas línguas, textos em inglês americano (color, não colour) e o texto do painel de estados explica o clique no estado. Testes: de 20.490 para 20.564 verificações
- Card do mapa 3D na página inicial (14/12/2026, branch `mapa-3d-pcp`): primeiro da lista em `index.html` e `en.html`, `data-item="mapa-pcp"`, e o texto de abertura dos projetos passa a falar em seis demos. Prévia nova `assets/img/previews/mapa-pcp.png` (1280x800, 146 KB, 256 cores), que também é a imagem de compartilhamento da página
- 14/12/2026: chat com busca por trechos (api/_busca.js, BM25 com sinônimos PT/EN): cada pergunta recebe o índice, o resumo da página inicial, a página atual e os trechos mais próximos, no idioma da pergunta (cerca de 18 mil caracteres em vez de 130 mil). A base passou a ter as páginas em inglês. Idioma da resposta = idioma da pergunta (ou da página, se não der para saber), com instrução no sistema e no fim da pergunta e conferência da resposta. Corrida: OpenRouter (Nemotron, reserva GLM 5.3) começa e o Gemini entra aos 6 s ou na hora se o OpenRouter falhar ou errar o idioma; limite total de 20 s com aviso de demora. Mascote único: sempre a Caixinha, sem rodízio por visita
- Power BI do mapa 3D (15/12/2026, branch `mapa-3d-pcp`): `scripts/gerar_powerbi.py` gera `powerbi/Meridara IBP.pbip` (modelo TMSL e relatório em texto). 17 tabelas lidas por `Web.Contents` dos CSVs publicados em `/dados/mapa-sop/` (parâmetro `BaseDados`), 40 medidas DAX em 6 pastas, 6 páginas 1280x720. Aberto no Power BI Desktop do Alexandre: atualização com acesso anônimo, todas as páginas com números. Guia em `dados/mapa-sop/LEIAME.md`. Falta: o visual 3D (.pbiviz), que depende do kit npm `powerbi-visuals-tools` e da aprovação do download.
- 15/12/2026: fábrica detalhada no nível Planta. Almoxarifado com recebimento, IFA importado, excipientes, quarentena, liberado, embalagem primária e secundária; área limpa com pesagem, granulação, secagem, mistura, compressão e revestimento; 3 linhas de embalagem com blisteradeira, encartuchadeira, balança de checagem, serialização e paletização. Modo Processo, 18 postos clicáveis com KPIs, SAP e IBP, cartão de cada linha (pcp-planta.js).
- 15/12/2026: Conquistas reordenadas, com SAP e IA na frente e depois da mais recente para a mais antiga (PT e EN). Cinco páginas em inglês passaram a usar /whatsapp/en em vez do link em português.

### 15/12/2026

- Pílula de mercado #2, Lilly ou Sanofi: quem compra melhor? (aquisições de 2026: mais de 12 da Lilly x a Insmed de US$ 41 bi da Sanofi). Vídeo com legendas em PT e EN, comparativo em PDF com as fontes nas duas línguas, cartões na home e no `en.html`, sitemap e nomes no painel. Números conferidos em 15/12/2026
- 15/12/2026: Bloco 'Para recrutadores, em 10 segundos' no topo (PT e EN), com vaga buscada, formação, 3 resultados e botões de currículo e WhatsApp. O e-mail para baixar o currículo passou a ser opcional.
- 15/12/2026: O bloco 'Para recrutadores' pode ser escondido e mostrado no painel /admin, aba Conteúdo, grupo 'Blocos da página inicial' (itens_site, tipo bloco, slug recrutadores; migração 20261215120000 aplicada).
- 18/12/2026: Pílula #2 com vídeo novo de 2:53, tabelas das 12 compras da Lilly, da Insmed e de como cada empresa ganha dinheiro, e o que faz cada remédio (PT e EN). PDF com 4 páginas. Links do vídeo e do PDF com `?v=2` por causa do cache de 7 dias.
- 21/12/2026: projeto IFOMME (página PT/EN, card em destaque e "Finalista do Hack Brasil 2026" em Conquistas), com duas fotos da final. Chat: a IA reserva entra aos 2 s, antes 6 s. Migração 20261221120000 cria a linha do card no painel.
- 22/12/2026: Atlas de BI (branch `atlas-bi`, não publicado): página `projetos/atlas-bi.html` e `-en` com o BI da Meridara, a farmacêutica fictícia do mapa 3D, como grafo de 108 itens em 9 áreas (organograma, ciclo S&OP e IBP, KPIs, painéis, sistemas, tabelas, portfólio, canais e fábrica) e 324 ligações de quem usa o quê. Três vistas adaptadas do Archify (tt-a1i/archify, Apache-2.0, com NOTICE e aviso de mudança nos arquivos): anel 2D em canvas com setor que abre, árvore de partículas 3D em camadas (Tarjan) e caixas por área. Busca, filtro por área, destaques (mais usados, atualizados hoje, sem ligação, maior volume) e painel lateral com quem usa e o que usa. Three.js r128 hospedado no site, sem CDN e sem script em linha. Véu com `data-lead-demo="atlas de bi"`. Card em segundo lugar em `index.html` e `en.html` (texto de abertura fala em oito demos), prévia 1280x800, sitemap e `PAGINAS_NOME` do painel. Nasceu de um visualizador local das notas do Alexandre, que não sai do PC dele
- 22/12/2026: Atlas de BI publicado na `main` (a10dea9 e aa2e5d9) depois do "Publica" do Alexandre. Base do assistente gerada de novo (`api/_conhecimento.js`, que também ganhou a data do IFOMME). Conferido no ar: página PT e EN, card, prévia, sitemap, pedido de e-mail e as três vistas sem erro no console
- 22/12/2026: Atlas de BI, vista 04 Holograma (branch `atlas-holograma`, não publicada), a pedido do Alexandre: interface holográfica de ficção científica desenhada do zero em `assets/js/atlas-bi-holo.js` (Three.js r128 e canvas 2D). Cada área vira uma nuvem de pontos numa esfera de arame com anéis de órbita, ligações entre áreas curvam pelo centro, chão com grade polar e varredura, e um HUD com régua de direção, anéis do retículo, rótulos com linha de chamada, telemetria com os números reais e retículo âmbar com pacotes de luz nas ligações do item escolhido. Textos das páginas e do card passam a falar em quatro vistas
- 22/12/2026: vista 04 Holograma publicada na `main` depois do "Publica" do Alexandre (e6c261e e o commit seguinte, com a base do assistente gerada de novo)
- 22/12/2026: toque no celular, a pedido do Alexandre (publicado em 22/12/2026 depois do "Publica"). No Atlas de BI e no Mapa 3D do IBP, fora da tela cheia um dedo rola a página e o toque só escolhe itens; o botão "Tela cheia" (só em tela de toque) abre a demo ocupando a tela, onde um dedo gira ou arrasta, a pinça dá zoom e há botões +, - e voltar. O voltar do celular e o Esc saem da tela cheia. No atlas, o mascote passa a sugerir por onde começar: uma dica por vista, outra depois da primeira escolha e outra se o visitante ficar 16 s parado
- 22/12/2026: vigia de segurança, a pedido do Alexandre ("preciso de uma checagem que seja mais constante e não tenha que ficar pedindo"). `tests/seguranca/` com a checagem do código (linha de base gravada: 45 innerHTML, 45 scripts embutidos de tema, 5 eval só no pdf.js de terceiros, bloqueado pela CSP) e a do site publicado (57 verificações ok na primeira rodada). Workflow `.github/workflows/seguranca.yml` e tarefa semanal `red-team-site`. `tests/` e `.github/` fora do deploy. Regra nova no AGENTS.md
- 23/12/2026: Minha Central em `/central/`, a pedido do Alexandre ("coloque isso no meu site também"). Página privada com o login do painel, para abrir no celular e no tablet: tarefa do dia, treino de 5 perguntas com repetição espaçada, projetos, quadro com limite de 2 e painel. Funciona sem conexão e sobe depois. Tabela `central_docs` só para o admin; nenhum dado pessoal no repositório. O vigia de segurança passou a testar a tabela e a página
- 23/12/2026: histórico na Minha Central, a pedido do Alexandre (todos os projetos guardando o progresso). O Painel mostra cada atividade com a meta da semana, a última vez e o total, mais o histórico dia a dia, com cópia em texto. Os sites treino-joule e treino-raciocinio passaram a salvar na conta com um código, pela função `app_progresso`, e juntam o que foi feito em aparelhos diferentes.
- 23/12/2026: certificado do SENAI de Microsoft AI Foundry ganhou a imagem (com o RG coberto) e a descrição do curso nos cards de Conquistas, em PT e EN. A frase com as ferramentas do projeto fica fora da base do assistente (data-fora-do-assistente).
- 23/12/2026: textos dos cards de Microsoft AI Foundry e Google Antigravity corrigidos e detalhados (PT e EN). O projeto do Foundry é o agente Conferente de Caixa; Stitch, Supabase, Vercel e Cloudflare são do Antigravity.
- 23/12/2026: agenda, férias e feriados na Minha Central, a pedido do Alexandre. A tela Hoje mostra os compromissos e o tempo livre; viagem e férias ficam sem tarefa e não quebram a sequência; em feriado em casa ele escolhe. `api/agenda.js` lê o Google Agenda só com a sessão do admin. Cubo mágico e Desafios Talentos passaram a gravar o progresso na conta.
- 23/12/2026 (Claude): Minha Central ganhou a aba BD (trilha por ferramenta, perguntas e pontos a treinar) e gráficos no Painel (curva de acerto, plano x feito, cascata, barras e colunas), em SVG e CSS, sem biblioteca. Treinar tem filtro por assunto e grava acertos por assunto. Todo o conteúdo fica no banco (`central_docs`), nada no repositório.
- 23/12/2026: card do Microsoft AI Foundry ganhou o link do agente no Foundry, com o aviso de que pede login da Microsoft (PT e EN).
- 23/12/2026 (Claude): Desafios Talentos e raciocínio lógico viraram uma atividade só na Minha Central, a pedido do Alexandre, porque o treino foi juntado em treino-raciocinio.
- 24/12/2026 (Claude): bloco para recrutadores, base do assistente e `llms.txt` passam a dizer "Formado em Farmácia pela UFMG" ("Degree in Pharmacy" em inglês), a pedido do Alexandre, como pede a regra 5 do README.
- 24/12/2026 (Claude), publicado com o OK do Alexandre: a pedido do Alexandre, o mapa da Trajetória acompanha a rolagem, cada empresa começa resumida com botão de expandir e as descrições ficaram sob demanda: cada parte com um jeito diferente (PT e EN): vitrine em profundidade nas Conquistas, imagem que vira janela nos Projetos e faixas em Outros projetos, inspiradas no Originkit e no 21st.dev. O mascote deixou de cobrir o atalho Contato no celular.

## 24/12/2026 (Claude): painel de gestão diária em /central/tv

- Nova tela privada `central/tv.html` com `assets/js/central-tv.js` e `assets/css/central-tv.css`, para TV, computador e celular. Usa o mesmo login e os mesmos dados da Central.
- Três telas: Hoje (letras S, Q, E, P e C, uma casa por dia do mês, como no quadro de gestão da fábrica), 2027 (rota do ano e metas) e Futuro (cartazes por área, com opção de usar foto própria, guardada só no banco).
- Central: marcação das cinco letras em um toque e registro de decisões com motivo, prazo, resultado e lição. Cores alinhadas ao site.
- Documentos novos em `central_docs`: `gd_AAAA-MM-DD`, `dc_...` e `ft_N`. Nenhum dado pessoal no código.

## 24/12/2026: Minha Central refeita

- Cinco abas: Hoje, Mural, Treinar, Projetos e Progresso. Os endereços antigos (`#bd`, `#quadro`, `#mais`) continuam funcionando dentro delas.
- Hoje abre com uma tarefa só e três passos. Um amanhecer em SVG sobe a cada passo concluído.
- Mural 2027: colagem com foto própria por área, metas quebradas em passos, um carimbo por mês e uma carta que só abre em 20/12/2027.
- `assets/js/central-cenas.js` guarda os desenhos e a redução de foto usados pela Central e pela TV.
- Documentos novos em `central_docs`: `ps_META`, `fm_META` e `carta_2027`. Nenhum dado pessoal no código.

## 24/12/2026 (Claude): revisão dos dois mapas da Meridara (branch `atlas-revisao`, não publicada)

- Atlas de BI e Mapa 3D do IBP, PT e EN: resumo de 2 frases no topo, troca entre os dois mapas, "Comece por aqui" com 3 passos que acionam a demonstração (depois do pedido de e-mail, que não mudou), artigo com "Em 1 minuto" e o texto longo recolhido, e a mesma lista "No mesmo assunto, no site".
- Mapa: o tutorial de 13 passos deixou de abrir sozinho (continua no botão Tutorial); Atlas de BI e IFOMME entraram no Portfólio do mapa (o teste cobrava); no celular o mascote sai da frente quando há um cartão aberto.
- Atlas: anel um pouco menor no celular para os nomes das áreas caberem.

## 24/12/2026: Minha Central com o mapa das seis áreas

- As cinco letras do quadro de fábrica saíram. No lugar, um cenário com seis lugares: Corpo, Alimentação, Conhecimento, Inteligência, Dinheiro e Relações. Cada lugar acende quando a área foi cuidada no dia.
- Novo `assets/js/central-mundo.js` (desenhos, câmera, carreta, céu pela hora) e `assets/css/central-mundo.css`, usados na aba Hoje e no painel de TV.
- As marcas antigas (S, Q, P, C) continuam lidas: S vale Corpo, Q vale Conhecimento, C vale Dinheiro, P vale Relações. E (Entrega) não tem área equivalente e não aparece mais.
- Trocar de aba desliza para o lado certo, e o sol é o mesmo elemento em todas as telas (`view-transition-name: sol`).
- Mural: as fotos se encaixam ao abrir, e os planos de 5 e 10 anos viraram um caderno que vira a folha.
- Com movimento reduzido no aparelho, nada se mexe. Fora da tela, as animações pausam.

## 24/12/2026: Minha Central com hoje, amanhã, ritmo das metas e medição de uso

- A tela Hoje abre com a lista do dia em ordem, com o tempo e a meta de cada tarefa, depois o amanhã, a ideia do dia e o ritmo de cada meta. No celular a lista vem antes do mapa.
- `assets/js/central-uso.js`: mede o tempo por tela e assunto, só com a página na frente e em uso, e monta o relatório em Progresso, Meu uso. Tabela `central_uso` e função `app_uso` na migração `20261224193000`. Os sites de treino medem do mesmo jeito, só com o código ligado, e abrem já ligados quando vêm da Central.
- Melhoria contínua por dados, sem publicar o site: documentos `ajuste` (convite, tamanho da rodada, ordem dos treinos e destaque), `me_<data>` (uma mudança em teste, com antes e depois) e `in_<data>` (ideia do dia, com a resposta do dono).
- `assets/js/central-atlas.js` está pronto mas escondido: a aba só aparece quando `ajuste.atlas` é verdadeiro. O dono aprova o desenho antes.

## 24/12/2026: painel de TV no navegador da própria TV Samsung

- TVs Samsung de 2023 usam um Chromium 94, sem `dvh`, `subgrid`, `:has` nem a propriedade `translate`. Entraram alternativas em `central-tv.css` e `central-mundo.css`. Ao mexer no painel, manter as alternativas.

## 24/12/2026: assistente privado da Central

- `api/assistente.js`: separado do bot público. Só responde ao dono (o banco decide, por RLS), lê uma lista fechada de documentos, troca compromisso de saúde e salário por "Compromisso pessoal", usa só servidores sem retenção (`zdr`) e para em US$ 5 por mês. Pergunta e resposta não são gravadas.
- Chave própria na Vercel: `OPENROUTER_API_KEY_CENTRAL`, com teto mensal também no OpenRouter. Sem ela, a tela avisa e nada é cobrado.
- Modelos trocáveis sem publicar, no documento `ia_config`. Tela em `assets/js/central-ia.js`. Teste sem gasto: `node tests/assistente.mjs`.

## 24/12/2026: Desfazer na lista de hoje

- A tarefa principal e o treino marcados como feitos ganharam o botão Desfazer. Antes, um toque sem querer não tinha volta na tela.

## 24/12/2026: Atlas da Central com pedras brutas (aguarda aprovação do dono, aba escondida)

- `assets/js/central-pedras.js`: seis pedras em 3D e o portal de nebulosa, em WebGL puro, sem biblioteca e sem imagem. As telas são criadas uma vez e reaproveitadas. Diminui a resolução se o aparelho ficar lento, para com a aba escondida, fica parado com movimento reduzido e vira círculos de luz sem WebGL.
- `assets/js/central-atlas.js`: cada área é uma pedra, que cresce com o número de notas. O documento `atlas` ganhou `h`, a contagem por dia.

## 24/12/2026: Atlas da Central aprovado pelo dono

- A aba passa a aparecer pelo documento `ajuste` do banco (`atlas: true`), só para o admin logado.
- No celular, o botão Perguntar fica ao lado do título do Atlas, para não cobrir o nome das pedras. No tablet, o texto não encosta mais no anel.

## 24/12/2026: atividades explicadas, edição, uso por clique e assistente gratuito

- Cada atividade da Central abre numa ficha (`central-plano.js`): por que fazer, passo a passo marcável, link, como saber que terminou e a escada objetivo, meta e atividade. O texto vem do banco (`conteudo.guias`), nunca deste repositório.
- O dono edita, muda de dia, tira, traz de volta e cria atividade. Regra única em `central-tarefas.js`, usada pela Central, pela TV e pelo assistente. Documentos: `ed_<id>`, `tn_<n>`, `x_<n>`, `pp_<id>`.
- As 6 áreas do mapa podem ser vistas, trocadas e limpas em lista, também nos 13 dias anteriores. O passo só fecha com as 6 respondidas.
- Exercícios de SQL com dados inventados (`central-sql.js`). `node tests/sql.mjs` roda as respostas num banco em memória; com `grava`, refaz os resultados.
- Uso: tempo por parte da tela, toques em botões, aberturas, saídas em menos de 10 s e até onde rolou. Guarda nome de botão, nunca texto digitado.
- Assistente só com modelo gratuito, preço máximo zero e servidor que não guarda a conversa. Usa `OPENROUTER_API_KEY_CENTRAL` ou, sem ela, a chave do bot público. A cota gratuita é por conta, então os dois dividem.

## 24/12/2026: Kai, o assistente em duas camadas

- `central-pronto.js` responde na hora, no navegador, sem IA e sem cota: o que fazer agora, hoje, amanhã e na semana, como fazer uma atividade, datas, metas, desânimo, carta para 2027 e treino de entrevista. `central-termos.js` é o dicionário.
- Só vai para a IA o que pede raciocínio, ou quando o dono toca em "Não era isso". Se a IA falhar, aparece a resposta pronta mais próxima.
- O servidor separa cota do dia (`cota`, com a hora da volta) de fila do modelo (`cheio`).
- Data que não existe na agenda nem no plano responde "Não achei". Nunca trocar por algo parecido.
- `node tests/pronto.mjs` faz as perguntas de quem nunca usou. Pergunta nova que falhar entra lá.

## 24/12/2026: Central percorrida como iniciante

- **Defeito corrigido:** ao entrar no Mural pelo menu, as fotos voavam de fora da tela, o celular alargava a página em cerca de 80 px, encolhia tudo e o botão do Kai deixava de receber o toque. O corte fica em `.colagem{overflow-x:clip}`. O teste de largura precisa comparar com a largura do aparelho (`screen.width`), não com `innerWidth`, que cresce junto.
- **Kai:** botão "O que faço nesta tela?" sempre visível, com uma explicação por tela em `TELA` (`central-pronto.js`), sem IA.
- **Projetos** abre só com o que está em uso; a busca procura em todos e há um botão para ver a lista inteira.
- **Mural:** os botões das metas dizem "Concluí 1" e "Tirar 1".

## 25/12/2026: Kai entende fala solta e dia citado

- **Defeito corrigido:** "o que tenho segunda?", "o que tenho dia 04/01?" e "depois de amanhã" respondiam com o dia de hoje ou de amanhã. Agora `qualDia` lê dia da semana, data e mês por extenso. Data que não existe é avisada.
- `solta` troca abreviação e erro comum ("oq", "hj", "pra") e uma letra errada em nome técnico, só dentro de uma lista curta. Texto entre aspas fica como está.
- Respostas prontas novas: o que ficou para trás, o que já fiz, descansar, onde fica cada coisa, TV, endereço, preparo de entrevista ou prova, medo e risco de vida (CVV 188). O que não tem resposta nos dados continua indo para a IA.
- `tests/pronto.mjs` ganhou 47 perguntas soltas e 7 que não podem ter resposta pronta, tudo inventado.
- **Hoje:** a próxima data marcada (até 14 dias) aparece no topo, "Ficou para trás" subiu para junto da lista do dia, e o texto claro sobre o céu no celular ganhou contraste.
- **Treino fixo com data:** `conteudo.treinos2 = { de, l }` troca o treino da semana sozinho a partir do dia `de`.

## 25/12/2026: exercícios de SQL por toque

- **Motivo:** no uso medido, "Ver a resposta" foi tocado várias vezes e "Conferir" nenhuma. Digitar consulta no celular travava o começo.
- Cada espaço da consulta oferece três palavras para tocar (`OP` em `central-sql.js`). Digitar livremente continua valendo.
- Conferir diz qual espaço está errado, mostra o resultado quando acerta e leva ao próximo. Antes, uma palavra errada em alguns espaços passava como certa.
- `tests/sql.mjs` testa todas as combinações: só a certa passa, e ela dá no banco o mesmo resultado da resposta.

## 25/12/2026: calendário na Minha Central

- Aba nova, Calendário, com semana, mês e ano (`assets/js/central-cal.js`, `assets/css/central-cal.css`). Junta compromissos da agenda, passos do plano e a data de chegada de cada meta. O filtro por meta mostra só o caminho até ela.
- "Repartir nos próximos dias" propõe novas datas para o que atrasou, só confirma com um toque e dá para desfazer.
- Os arquivos continuam sem nenhum dado pessoal: tudo vem do banco, com login.

## 26/12/2026: treinos com a cara das ferramentas, SQL em história e calendário novo

- **Ferramentas** (`#lab`): 19 missões curtas em telas que lembram Salesforce, Databricks, TabNet do DataSUS e Power BI. Clicar no botão errado explica para que ele serve; "Mostrar onde é" marca o lugar. Uma tela por arquivo (`central-lab-sf.js`, `-dbx`, `-tab`, `-pbi`), o motor em `central-lab.js` e o visual em `central-lab.css`. Sem logotipo nem fonte das marcas. Dados inventados, menos os do DataSUS, que são públicos.
- **SQL:** 20 exercícios em 7 capítulos, da tabela vazia ao número do painel, dentro da tela do Databricks. Cada um é conferido num banco próprio em `tests/sql.mjs`.
- **Calendário:** refeito como planner. Celular com faixa da semana e lista do dia; computador com o mês à esquerda e o dia à direita. Junta mais de uma agenda (`api/agenda.js`, até 4 endereços) e mostra concursos com "Vou fazer" e "Não vou" (`conteudo.concursos`).
- **O que não foi feito** muda de dia sozinho, uma atividade por dia livre, com "Desfazer" (`central-rola.js`, `ajd_<data>`). Depois de três mudanças ou sem espaço antes do prazo, a tela pergunta.
- **Fechar o dia:** rendeu ou não, e o que atrapalhou (`av_<data>`). Falta de tempo ou cansaço deixam o dia seguinte com no máximo 90 minutos.

## 26/12/2026: Dados, Londres, fila de pedidos e modo Apresentar

- **`/dados/`** (privado): uma viagem em oito paradas, do pedido à decisão, com o login e o banco da Central. Cenas em `dados-arte.js`, viagem em `dados.js`, missões em `central-lab-*.js`. A lista "O que esperam de mim" vem do documento privado `dados_trilha`; o arquivo público só tem o desenho da tela.
- **Missões novas** (`central-lab-neg.js`): Negócio (pedido vago, canal e consignado, cadastro, cobertura e frequência, bowler) e Paciente (funil, previsão, evento, procedimento). Números e pessoas inventados.
- **`/londres/`** (privado): conteúdo só no documento `londres`.
- **Central:** calendário com filtro por assunto, Fila, cofres, bingo e fila de pedidos (`fila_<n>`).
- **Site público:** modo Apresentar e Projetos logo depois da Trajetória.
- **Correções:** página comprida cortada pela animação de abertura em `/dados/`; rolagem para o lado em telas de 320 px; aviso quando a abertura demora mais de 9 segundos.

## 26/12/2026: Atualizações na Central

- Notinha em Hoje e tela Atualizações, dentro de Projetos (`assets/js/central-novo.js`): o que chegou, quando cada fonte foi lida e as versões de cada site, com o pedido para voltar a uma anterior.
- O conteúdo vem do documento privado `novidades`, escrito só pelas rotinas. A tela grava apenas `nv_visto`. Fonte que passa do limite de dias aparece como "Atrasada". Regras testadas em `tests/novo.mjs`.

## 27/12/2026: Central sem depender de uma IA e treino de inglês

- **Central:** caminho de cada objetivo (para onde leva e quando), ciclo semanal de melhoria por regras, "Ouvir meu dia" em português e inglês britânico, música calma opcional e agenda ao vivo.
- **Inglês:** site novo em `/ingles/`, com voz britânica, situações do dia a dia, entrevistas e prova. O conteúdo vem do documento privado `en_base`.
- **Dados e Londres:** botão Voltar do navegador, nomes mais claros nos botões e volta para a Central.
- **Banco:** tabela `central_versoes` com gatilhos. Guarda até 60 versões por documento, no máximo uma por hora. Não guarda `codigo` nem `agenda`.
- Testes novos: `tests/caminho.mjs`, `tests/ciclo.mjs` e `tests/ouvir.mjs`.

## 27/12/2026: Reuniões

- **`/reunioes/`** (privado): grava no navegador, mostra a legenda ao vivo, transcreve separando quem fala, resume e responde perguntas. Pega o nome da reunião na agenda e põe os prazos no Google Agenda.
- **Para as IAs:** `api/mcp.js`, só leitura, com chave que dá para cortar na hora.
- **Fila de serviços:** três modelos do Google, cada um com a sua cota, depois Deepgram e Groq se houver chave, e OpenRouter gratuito. Um cai, o próximo assume.
- **Fim rápido:** o texto ao vivo entra na hora como rascunho; uma segunda escuta corrige palavras com travas e dá para desfazer.
- **App Android** fora deste repositório, feito sobre a mesma página. Falta testar em um celular.
- **Aprendido:** campo do JSON sem acento no pedido (`acoes`) fazia o modelo escrever o resumo inteiro sem acento (6 de 6). Com `ações`, 0 de 6.

## 27/12/2026: Londres refeita, Treinos e links de acesso

- **Londres:** abas Início, Roteiro, Lugares, Dicas, Eventos e Planejar; 31 fotos reais de licença livre, com crédito, no lugar das ilustrações; mapa real do OpenStreetMap.
- **Treinos (`/treinos/`, privado):** planos, academias no mapa, calendário mês a mês e conta por treino. Conteúdo só no banco.
- **Compartilhar:** link de acesso por pessoa, com partes escolhidas, prazo e botão de desligar. A Central abre em `/ver/`.
- **Leaflet:** os 10 pontos de `innerHTML` da biblioteca viraram texto puro, para não piorar a linha de base do vigia.
- **Vigia:** a CSP própria de Londres e Treinos só pode diferir da geral em `img-src` (OpenStreetMap) e em `script-src 'self'`, que é mais fechado. Conferência nova do banco, dos títulos e do `robots.txt`, que antes entregava o endereço de Londres.

## 27/12/2026: Reuniões prepara, treina e ajuda na hora

- **Preparar e treinar:** preparo por entrevista, reunião ou assunto, com arquivos; treino em voz alta com correção; simulado; trilha com um passo por dia, que pode ir para a Central.
- **Durante a conversa:** resposta curta na tela em português ou inglês, tirada dos cartões ou dos arquivos.
- **App Android 1.1.0:** widget, atalhos e botão rápido. O pedido de gravar vem de dentro do app, nunca de um endereço.
- **Aprendido:** o modelo às vezes devolve texto onde o pedido é lista ("42, 49"); aceitar os dois. Repetir um pedido com temperatura 0 repete o erro.

## 27/12/2026: sites privados sem internet

- **Problema:** a Central, a TV e o Dados nem abriam sem internet. Inglês, Londres e Treinos podiam pedir login quando a sessão vencia sem rede. E uma mudança feita sem internet apagava a que outro aparelho tinha feito no mesmo documento.
- **Agora:** abre na hora com a última cópia; a faixa no topo diz de quando ela é e quantas mudanças esperam; na volta, junta campo a campo. No mesmo campo, vale o mexido por último. A versão anterior continua em `central_versoes`.
- **Internet que não responde** conta como sem internet: a página abre da cópia em 4 segundos e avisa em 8.
- **Sair da conta** agora apaga também as cópias de Treinos, Dados e Inglês do aparelho. Antes só apagava Central e Londres.
- **Compartilhar por link** aparece na primeira tela de Londres, em Hoje e em Projetos na Central.
- **Aprendido:** sem a conta, o banco responde lista vazia, e não erro. Nunca trocar a cópia por uma resposta vazia.
- **Concluídas não se perdem:** cada tarefa feita guarda o próprio nome (`t`) junto da marca. Se o plano trocar ou tirar a tarefa, ela continua concluída e no histórico. Conferir com `node tests/concluidas.mjs`.

### 28/12/2026

- **Londres, roteiro mais completo:** cada dia tem manhã, tarde e fim do dia, com foto em cada lugar. Eventos de trabalho viraram "Se sobrar tempo".
- **19 fotos novas** do Wikimedia Commons, com autor e licença em "De quem são as fotos".
- **Lugares entram sozinhos:** função `londres_receber` e documento `lo_novos`. A página junta os novos ao roteiro, sem repetir nome, e deixa tirar e trazer de volta.
- **A Central também recebe de fora:** função `central_receber`, com o mesmo código. Concursos, atividades, ideia do dia e respostas da fila.
- **Aprendido:** no Postgres, repetição em expressão regular vai só até 255. Tamanho maior se confere com `char_length`.
- **Aprendido:** imagem com `width` e `height` no HTML precisa de `height:auto` no CSS para respeitar `aspect-ratio`. O teste não pegou, a tela sim.

## 28/12/2026: Londres com ficha de cada lugar, legenda que filtra e painel de dinheiro

- **Ficha do lugar** (`assets/js/londres-ficha.js`): a foto tocada cresce e abre o detalhe, com o mesmo movimento de Projetos (`vitrine.js`). Mostra dia, preço, horário, tempo, endereço, metrô mais perto, mapa, dicas e o caminho até o lugar anterior e o próximo do dia.
- **Conteúdo no banco:** documento `lo_det` (`l` por lugar, `via` com trajetos lidos na TfL). Sem ele a ficha ainda funciona, com o que dá para calcular.
- **Estações** (`assets/js/londres-estacoes.js`): 309, dos dados abertos da TfL. Lugar que chega dos salvos ganha metrô e distância sozinho.
- **Legenda do mapa filtra:** o grupo tocado fica aceso, o resto sombreado, no mapa e na lista.
- **Painel de dinheiro** (`assets/js/londres-dinheiro.js`): cada gasto vira uma linha com tipo e dia, e o total e todos os gráficos somam as mesmas linhas. Tocar em um tipo ou em um dia filtra a tela.
- **Detalhe do orçamento no banco:** `londres.orc.refei`, `orc.extras` e `orc.det`. Sem eles o painel mostra só o total de cada tipo.
- **Aprendido:** o evento `close` de um `<dialog>` chega depois. Se a janela já abriu de novo, ele limpava o conteúdo novo. O teste que abre os 60 lugares em sequência pegou.

### 28/12/2026: Londres aberta a qualquer IA

- **Eventos com data** (`assets/js/londres-novidades.js`, documentos `lo_evn`, `lo_ide`, `lo_bus` e `lo_ped`): o dono responde "Queremos ir" ou "Não", e o evento entra no roteiro no dia escolhido. Os eventos de dados e IA ficaram recolhidos.
- **Melhorias:** a ideia passa por três passos, ideia, prévia e feito, e cada um depende de um sim. A página avisa quando nenhuma IA procura evento há mais de 14 dias.
- **Correção de preço e horário:** entra em `lo_det`; `p` vale também na conta da viagem.
- **Aprendido:** num link de acesso sem as datas, a página não tem o período da viagem. Tela nova precisa ser testada também como visitante.

## 28/12/2026: app Android 1.2.0

- **Ícone "Gravar reunião":** abre o app já gravando, porque o botão Power do Samsung só abria o app, mesmo com o atalho Gravar escolhido. O atalho usa agora a mesma porta.
- **Tela bloqueada:** o pedido espera o desbloqueio, em vez de começar com o microfone cortado, e vence em 1 minuto.
- **App 1.2.1:** o aviso de gravar saía uma vez só e podia chegar antes de a tela desbloquear. Agora se repete. Ajustes mostra a versão instalada e quem abriu o app, para não adivinhar na próxima falha.

## 28/12/2026: corrigir palavra em Reuniões

- **Botão "Corrigir uma palavra":** troca nas falas, no título e no resumo, e aprende para as próximas gravações. Antes, a correção de uma sigla só valia na fala editada, e o resumo seguia errado.
- **Notas:** sigla escrita nas notas passa a valer sobre a sigla parecida que a transcrição ouviu.
- **Aprendido:** a lista de siglas ajuda o serviço de voz, mas não garante. MAPE já estava nela e saiu MEI, por isso a troca é feita depois, no texto.

## 28/12/2026: saúde na Central

- **Atalho para o BodyOS:** o painel de Saúde da Central abre o aplicativo de saúde, que tem endereço, login e banco próprios. A Central não lê nenhum dado de lá.
- **Novidade sem recarregar:** com a Central aberta, ela confere a cada minuto se algo mudou na nuvem e mostra. Antes, só ao sair e voltar para a aba.
- **Atlas:** um projeto pode aparecer também em uma área. O BodyOS está em Projetos e em Vida.

### 28/12/2026: Metas e Dinheiro em versão limpa

- **Metas** (`assets/js/central-visao.js`, aba Progresso): uma régua do ano com um ponteiro que se arrasta. Mostra, em cada data, o que já está feito e o que o plano pede. Prova com data marcada conta a partir do dia dela.
- **Dinheiro:** o caminho do mês (entra, sai, vai para os cofres, sobra), os cofres e uma curva de dez anos. Os valores são digitados pelo dono e ficam no documento `mes_dinheiro`.
- A aba Progresso ficou sem a ilustração do topo. O que havia nela continua em "Meu progresso".
- **Aprendido:** divisão igual do ano esconde atraso quando a meta tem data marcada.

## 28/12/2026: pastas e "Mandar para a IA" em Reuniões

- **Pastas:** as gravações ganham assunto, no padrão da Central. A IA separa e o dono troca ou cria pasta na própria tela.
- **Mandar para a IA:** botão que leva a conversa até ali, responde em partes e pesquisa na internet em seguida.
- **Dicas mais fundas:** a dica rápida só recebia a última pergunta. Agora recebe também o que foi dito antes e as notas de estudo.
- **Ordem das IAs no "Mandar para a IA":** a segunda IA do Google responde antes da reserva, e a tela avisa quando foi a reserva. A pesquisa procura a decisão de trabalho, não a fórmula do produto.
- **Rodízio da pesquisa na internet:** Google, dois modelos do Groq, Tavily (quando houver chave) e Wikipédia revezam, para a cota de um só não parar tudo.

### 28/12/2026: Londres com voto, chuva e caminho

- **Voto de cada um** (`assets/js/londres-voto.js`, documentos `lo_vot` e `lo_vtl`, função `votar_link`): um lugar por vez. O voto do outro só aparece depois do seu. O resultado separa o que todos querem, o que falta conversar e o que ninguém faz questão.
- **Ordenar o dia** (`assets/js/londres-dia.js`, documento `lo_ord`): menor deslocamento, sem mudar o ritmo do dia, a reserva nem o que já foi visitado. Só aparece com ganho de 5 minutos ou mais, e dá para voltar.
- **Plano de chuva:** nos 7 dias antes, com 50% de chance ou mais e pelo menos 1 mm no período. Sugere um lugar coberto da própria lista e o parque vai para um dia seco. Nada muda sem o toque do dono.
- **Aprendido:** a previsão ia direto do navegador para fora, e a checagem de segurança recusou. Passou para `api/tempo.js`, e a página continua sem falar com site de fora.

### 28/12/2026: Londres, animação e transição, etapa 2

- Publicada com o OK do Alexandre. A branch `londres-movimento` juntou a etapa 1 com o voto, a chuva e o caminho. Arquivo novo: `assets/js/londres-movimento.js`.
- **Transição por área:** porta do metrô (Roteiro), pino que cresce do ponto tocado (Lugares), capa de guia (Dicas), cortina (Eventos), painel de estação (Planejar). Cerca de meio segundo. Entre abas da mesma área continua a transição curta.
- **Mouse:** a foto da porta acompanha o cursor, a capa ganha uma lanterna à noite, o cartão mostra o metrô mais perto e levanta o pino no mapa. No celular, nada depende disso.
- **Voto:** a foto se arrasta para os lados. Menos de 96 px não conta, para rolagem não virar voto. Os botões continuam.
- **Corrigido da etapa 1:** o menu do celular perdia a posição fixa, o brilho das fotos piscava sem parar, a marca do menu saía sempre do zero e o botão de noite cobria o "Próximo" no celular.
- **Aprendido:** quem manda na troca de tela é o relógio, não o fim da animação. Com a aba escondida, o navegador para de desenhar e a página ficaria presa atrás do pano.

### 28/12/2026: Londres, animação e transição, etapa 1

- Veio da branch `londres-animacao-etapa1`, publicada junto com a etapa 2. Abertura com degradê e saudação pela hora de Londres, contagem e progresso revelados, portas escalonadas, sublinhado da aba deslizando na cor da seção, faixa de dias com anterior, próximo e progresso da viagem, cartões com entrada ao filtrar, ficha abrindo e fechando no mesmo ponto, resposta ao toque, esqueleto de foto e modo noite pela hora de Londres com botão manual e preferência salva.
- Identidade preservada: Barlow, Barlow Condensed, branco, azul-marinho, cor por seção, capa, portas, navegação, login, cópia sem internet e sincronização. Movimento só com `transform` e `opacity`, entre 180 e 320 ms na interface, até 600 ms em abertura e tema, com movimento reduzido respeitado.

### 28/12/2026: Central, Calendário limpo

- Publicado com o OK do Alexandre. Mesma linha visual de Metas e Dinheiro: um fundo só, números finos, laranja apenas onde pede atenção. As cores são as de `.vz,.ca` em `central-visao.css`.
- **O dia primeiro:** antes vinham 16 botões na frente. Agora há período, "Filtrar", a faixa da semana e a lista do dia escolhido. As três da semana ficam abaixo dele.
- **Filtrar:** os assuntos aparecem só ao tocar. Com um assunto ligado, o painel dele abre. Sem filtro, o painel fica em "Ano".
- **Arrastar:** a atividade vai para qualquer dia da faixa, do mês ou da lista "Depois, nesta semana". Todo destino tem `data-solta` e `data-dia`.
- **Saiu:** os oito cartões da semana no computador e o campo de pôr em cada cartão.
- **Efeito em outra tela:** as regras soltas de `.cd` saíram de `central-cal.css`. Elas mudavam sem querer os cartões do Quadro, que voltaram ao desenho de `central.css`.

#### Meu progresso limpo

- Publicado com o OK do Alexandre. O desenho saiu do `central.js` e foi para `assets/js/central-progresso.js` e `assets/css/central-progresso.css`. Os dados e os formulários continuam no `central.js`. Teste das contas: `tests/progresso.mjs`.
- **Régua dos dias:** 56 dias no computador e 28 no celular. Arrastar mostra o que foi feito em cada dia, com desfazer e anotar.
- **Semana:** uma linha por atividade, sete pontos e "Fiz hoje". Substitui os cartões, as colunas por semana e os quadradinhos dos 14 dias.
- **Horas de preparação:** feito, passou sem fazer e pela frente em uma barra de riscos. A curva fica em "Ver dia a dia".
- **Contagem:** o "Entendi" de um aviso (`viu_`) não conta mais como dia de avanço. Ouvir o resumo do dia (`ouv_`) aparece no histórico. A frase do topo só fala em sequência com dias seguidos de verdade.

## 28/12/2026: CaixaCerto

- Card do Microsoft AI Foundry (PT e EN): o agente passou a se chamar CaixaCerto no site, e o link do Foundry, que pedia login, virou uma imagem com prints reais do teste (dados fictícios). Publicado na `main` em 28/12/2026 com o OK do Alexandre.
- 28/12/2026: card do Databricks Fundamentals (Databricks Academy) em PT e EN, com a imagem do certificado; contagem de certificações foi para 11.
- 28/12/2026: currículos PT e EN do site ganharam o link clicável do site no topo (?ref=curriculo) e a seção de cursos recentes.

## 28/12/2026: Londres com a favor, contra e foto em todos os cards

Cada card de lugar e de evento mostra vantagem, desvantagem e imagem; a ficha mostra por que ir, com quem combina, o que fica perto e o link da nota no Google Maps. O texto vem do banco (lo_bal), nunca do arquivo público. 18 fotos novas do Wikimedia, com crédito.
- 28/12/2026 (Londres): cada evento com foto própria e crédito dos autores, balanço dos eventos no link compartilhado, filtros por nota do Google e por lugar pouco badalado. Ainda sem publicar.

## 29/12/2026: Reuniões com o menu aberto na gravação

- Menu e outras transcrições durante a gravação, texto ao vivo em cima, "Mandar para a IA" em destaque, sem Contraponto, notas no fim, preparação com pauta e arquivos primeiro. Conserto da pesquisa na internet, que falhava em gravação sem preparo. Publicado na `main` com o OK do Alexandre.

## 29/12/2026: Reuniões com tradução e agenda

- Tradução ao vivo opcional, próximos eventos da agenda da Central com preparo, conversas passadas na resposta da IA, frases emendadas e telas mais curtas.

- 29/12/2026 (Central): "Ligar outra IA" em Progresso, Mais: conexão MCP só de leitura com as tarefas do dia e chave que dá para desligar. Ainda sem publicar.

## 29/12/2026: arquivos pesados fora da Vercel

- Cada deploy guardava cerca de 100 MB e a conta chegou a 75% dos 10 GB. Vídeos e motor de transcrição passam a sair do repositório `site-arquivos` (GitHub Pages), nos mesmos endereços do site. Cada deploy cai para cerca de 30 MB. Publicado na `main` com o OK do Alexandre.

### 02/01/2027 (branch de prévia, não publicado)

- Melhorias a partir dos posts salvos de site e layout: Reuniões offline resistente e camada anti cara de IA em Central, Londres, Treinos, Reuniões e site público, identidade preservada. Aguardando o OK do Alexandre na prévia para ir para a `main`.
