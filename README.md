# alexandrewang.vercel.app

Portfólio de Alexandre Wang: Supply Chain Analytics e Automação (Demand Planning, IBP/S&OP, PCP).

Site no ar: https://alexandrewang.vercel.app

Este README serve para duas coisas: explicar o site e permitir que **qualquer pessoa ou IA** (Claude, ChatGPT, Gemini, Cursor, Antigravity, Codex) continue o trabalho sem precisar de explicação verbal. Se você é uma IA chegando agora, comece pela seção [Como retomar o trabalho](#como-retomar-o-trabalho-passo-a-passo).

---

## Sumário

1. [Estado atual (leia primeiro)](#estado-atual-leia-primeiro)
2. [Como retomar o trabalho, passo a passo](#como-retomar-o-trabalho-passo-a-passo)
3. [Onde mora o contexto](#onde-mora-o-contexto)
4. [Arquitetura em uma página](#arquitetura-em-uma-página)
5. [Mapa dos arquivos](#mapa-dos-arquivos)
6. [Passo a passo das tarefas comuns](#passo-a-passo-das-tarefas-comuns)
7. [Regras do projeto](#regras-do-projeto)
8. [Decisões tomadas e por quê](#decisões-tomadas-e-por-quê)
9. [Histórico](#histórico)
10. [Pendências](#pendências)

---

## Estado atual (leia primeiro)

Atualizado em 02/01/2027 (branch de prévia, ver Pendências).

| Item | Situação |
|---|---|
| Site em produção | Vercel, publicado a partir da branch `main` |
| Acesso | Português só no estado de São Paulo; de fora, o `middleware.js` leva para a mesma página em inglês (chave no painel, em Visitantes, "Acesso e bloqueios"). Redes bloqueadas veem acesso indisponível. Painel, robôs de busca e de prévia de link sempre liberados |
| Assistente (balão e aba Pergunte) | Balão flutuante em todas as páginas (`assets/js/balao.js`, carregado pelo `main.js`; o link Pergunte/Ask do menu abre o balão). Versão em tela cheia em `assistente.html` e `assistente-en.html`. Função `api/chat.js` com Google Gemini no plano gratuito (`GEMINI_API_KEY` na Vercel). Responde só com o texto público das páginas e o README do repositório `conferencia-caixa`, mais um índice com datas. Não explica como o site foi construído (o README do site fica fora da base, a pedido do Alexandre). Filtro de saída troca por recusa qualquer resposta que repita as regras ou tenha cara de chave, token ou variável secreta; o gerador para se a base tiver algo assim (`api/_conhecimento.js`, gerado por `scripts/gerar_conhecimento.py`). Limite de 20 perguntas por rede e 200 no total por dia (`registrar_pergunta`) |
| Segurança | Revisão de 24/11/2026 contra os 10 ataques mais comuns e teste de ataque de 26/11/2026 com a chave pública, tudo barrado (`docs/SUPABASE.md`). Tabelas de loja (`produtos`, `vendas`, `itens_venda`, vazias e sem uso) só para o admin. Cadastro de contas novas desligado no Supabase. `.env`, `.git` e arquivos de configuração dão 404 no site. Painel com verificação em duas etapas pronta, **ainda não ativada** |
| Minha Central | Desde 23/12/2026. Página privada em `/central/`, com o mesmo login do painel. O repositório só tem a casca: os dados ficam na tabela `central_docs`, que só o admin lê e grava (`docs/SUPABASE.md`). O Painel junta o histórico do que foi feito, e os dois sites de treino gravam o progresso em `central_apps`. Fora do Google e sem cache |
| Sites privados novos | Desde 26/12/2026: `/dados/` (treino de dados, do dado à decisão) e `/londres/` (viagem), com o login e o banco da Central (documentos `dados_trilha` e `londres`). A Central ganhou filtro por assunto no calendário, Fila e pedidos por site. Falta testar em iPhone e TV de verdade |
| Central sem depender de uma IA | Desde 27/12/2026. Caminho por objetivo, ciclo semanal de melhoria feito por regras (`central-ciclo.js`), resumo do dia em áudio (`central-ouvir.js`), tela Atualizações (`central-novo.js`) e agenda lida direto do endereço secreto que o dono cola na própria tela. Cada mudança em `central_docs` e `central_apps` guarda a versão anterior em `central_versoes` (`docs/SUPABASE.md`) |
| Links de acesso | Feito em 27/12/2026. A Central, `/londres/` e `/treinos/` têm a aba Compartilhar: o dono escolhe as partes, cria um link com prazo e desliga quando quiser. Quem abre só lê uma cópia, sem login, em `/ver/`, `/londres/` ou `/treinos/`. A chave vai depois do `#` e não chega ao servidor de páginas. O filtro do que nunca sai fica no banco (campo `link` dos documentos), não no código. Tabela `central_links` e função `abrir_link` (`docs/SUPABASE.md`) |
| Votar e ajustar o dia em Londres | Feito em 28/12/2026. Um link com a parte "Votar" deixa a outra pessoa marcar o que quer ver, e só isso. O roteiro ordena cada dia pelo caminho mais curto e, na semana da viagem, sugere trocar lugar aberto por coberto quando vai chover. Contas em `assets/js/londres-dia.js` e `assets/js/londres-voto.js`, testes em `tests/londres.mjs`. |
| Londres e Treinos com mapa | Feito em 27/12/2026. Fotos de licença livre com crédito (`assets/js/londres-fotos.js`) e Leaflet 1.9.4 hospedado aqui, com `innerHTML` trocado por texto. Só essas duas páginas podem carregar imagem de `tile.openstreetmap.org`, por CSP própria. Londres também pode carregar imagem do Wikimedia (só imagem, OK do dono em 27/12/2026). `/treinos/` é privada, com o conteúdo no documento `treinos` |
| Sem internet | Feito em 27/12/2026. Central, TV, Dados, Inglês, Londres e Treinos abrem com a última cópia do aparelho, guardam o que for mudado e enviam na volta. Tudo passa por `assets/js/semrede.js` (fila, junção de dois aparelhos, faixa de aviso) e `assets/js/sw-base.js` (telas guardadas). Arquivo novo numa dessas páginas entra na lista do `sw.js` da pasta; `node tests/semrede.mjs` confere. Links de acesso continuam pedindo internet, para poderem ser desligados. |
| Lugares novos em Londres | Feito em 28/12/2026. Outra IA grava uma lista num repositório privado, o GitHub Actions envia a `londres_receber` e o lugar aparece na página, sem publicar o site. O roteiro ganhou foto por lugar e períodos do dia. Se a foto não puder carregar, aparece a letra do lugar |
| Londres: ficha, filtro e dinheiro | Feito em 28/12/2026. Cada lugar abre uma ficha com mapa, preço, metrô e dicas (`londres-ficha.js`, documento `lo_det`). A legenda do mapa filtra. O dinheiro virou painel por dia, tipo e atração (`londres-dinheiro.js`) |
| Londres: animação e transição | Etapas 1 e 2 no ar desde 28/12/2026. Etapa 1: abertura e saudação pela hora de Londres, faixa de dias, modo noite com botão. Etapa 2 (`londres-movimento.js`): cada área abre de um jeito, a foto acompanha o mouse, o cartão acende o pino do mapa, o ônibus anda no roteiro e o voto se arrasta |
| Londres: eventos e melhorias | 28/12/2026. Qualquer IA propõe evento, correção de preço e ideia por `londres_novidades`, e um robô do GitHub Actions lê agendas abertas sem IA. A escolha do dono fica em `lo_evd` e `lo_idd`, que a entrada nunca escreve. Mudança de código continua por branch, com prévia da Vercel e OK antes da `main`. |
| Central atualizada por outra IA | Feito em 28/12/2026. Uma IA grava arquivos num repositório privado, o GitHub Actions envia a `central_receber` e a página muda, sem publicar o site. Informação mais velha não entra por cima da mais nova. |
| Treino de inglês | Desde 27/12/2026, em `/ingles/`, com o login da Central. As perguntas ficam no documento privado `en_base`, nunca no repositório |
| Reuniões | Feito em 27/12/2026. Página privada `/reunioes/` (mesmo login da Central) que grava, mostra o texto ao vivo, transcreve separando quem fala, ouve de novo para corrigir, resume e guarda. Áudio fica só no aparelho e some em 7 dias depois de virar texto. Usa planos grátis em fila, com troca automática se um falhar. `api/mcp.js` deixa o Claude ler as reuniões. Detalhes em `docs/REUNIOES.md` |
| Melhorias dos salvos (prévia) | Branch `melhorias-salvos-20270102`, ainda não publicada: Reuniões offline resistente (instalação do service worker um por um se o conjunto falhar, navegação cai para a cópia, entrada não trava em rede ruim, fila retoma quando a internet volta e a cada minuto para o que espera) e camada de auditoria anti cara de IA em Central, Londres, Treinos, Reuniões e site público, dentro da identidade atual. Só vai para a `main` com o OK do Alexandre na prévia |
| Modo Apresentar | Desde 26/12/2026. Botão na abertura do site público, em português e inglês |
| Vigia de segurança | Desde 22/12/2026. `tests/seguranca/checar_codigo.mjs` (segredos, cabeçalhos, CSP, scripts de fora, base do assistente, ataques ao chat com IA simulada e linha de base que não pode piorar) e `checar_ao_vivo.mjs` (57 ataques ao site publicado: cabeçalhos, arquivos proibidos, chat e banco com a chave pública). Rodam no GitHub Actions a cada push e todo dia às 7h (`.github/workflows/seguranca.yml`, falha vira e-mail do GitHub). Toda segunda às 10h a tarefa agendada `red-team-site` faz a revisão crítica do que mudou e escreve o relatório na nota "Segurança do Site" do vault |
| Proteção do conteúdo | Texto não selecionável, cópia bloqueada, marca d'água (opacidade 3% desde 09/12/2026) e impressão desativada (`style.css` e `main.js`). Desencoraja, não impede |
| Topo e Trajetória | Rede de supply chain em 3D atrás da foto do hero (`assets/js/topo-vivo.js`, canvas sem biblioteca, para quando sai da tela e fica parada com menos movimento). Na Trajetória, formato Tópicos, cada empresa mostra 3 tópicos e um botão abre o resto (`topicosResumidos` em `main.js`); a ordem dos `<li>` decide quais aparecem |
| Trajetória com rolagem e descrições sob demanda | No ar desde 24/12/2026. O mapa da Trajetória fica preso na tela e o mascote anda de FUNED até Sanofi conforme os cartões passam (`assets/js/mapa.js`, `.traj-palco` em `style.css`); com JavaScript os cartões ficam em ordem cronológica. No celular o mapa fica no topo, sem os botões de tema. Cada empresa começa resumida (nome, cargo e palavras-chave) e abre em "Expandir" ou "Expandir tudo" (`trajetoriaResumida` em `main.js`). Cada parte tem um jeito próprio, a pedido do Alexandre, para não repetir: Conquistas é uma vitrine em profundidade, em Projetos a imagem cresce e vira janela (`assets/js/vitrine.js`) e Outros projetos são faixas que abrem uma por vez (`descricoes` em `main.js`). Os cartões do HTML são a fonte e aparecem sem JavaScript, na impressão e no modo de edição. Giro de cartões, carrossel automático e texto sobre o certificado foram descartados. No celular o mascote some enquanto os atalhos em órbita passam pelo canto dele (`avatar.js`) |
| Conquistas | 13 cartões (6 prêmios e reconhecimentos, 7 certificações), em `index.html` e `en.html`. Imagens dos prêmios e certificados em `assets/img/conquistas/`, abertas na janela de `assets/js/vitrine.js`. Os números do topo da seção são escritos à mão: ao somar um cartão, atualizar o `ach-nums` Card do Foundry com o nome CaixaCerto e imagem do agente rodando, publicado em 28/12/2026. |
| Avatar guia | `assets/js/avatar.js`, carregado pelo `balao.js` em todas as páginas com assistente: mascote original (caixinha laranja com óculos, cápsula na cabeça e gráfico na barriga) no canto inferior direito, que é o botão do assistente (o botão "Pergunte" fica escondido enquanto ele está na tela e volta se o visitante o esconder). Segue o cursor, pisca e fala uma frase por seção. Na Trajetória, sai do canto e vai até o seletor de formato para explicar Tópicos, STAR e Palavras-chave |
| Atalhos do topo | `assets/js/topo-vivo.js` e `.orbita` em `style.css`: foto redonda com sete links em órbita (Projetos, Publicações, Contato, Conquistas, Hering, Sanofi, Trajetória). O giro para com mouse ou foco; aparece em qualquer largura. Substituiu o mapa em canvas |
| Banco em produção | Supabase (projeto `antgravity`), usado por contato, leads, visitas, avisos, textos editados e visibilidade dos cards |
| Migração para Cloudflare | **Decidida, feita na branch `cloudflare-d1`, ainda não publicada.** A branch está atrás da `main` e não tem as mudanças feitas a partir de 07/11/2026 (mapa da trajetória, edição ao vivo, novas publicações e painéis, revisão de segurança). Ver [Pendências](#pendências) |
| Estatísticas Umami | Código pronto, desligado (`UMAMI_ID` vazio em `assets/js/main.js`) |
| Branches abertas | Só `cloudflare-d1`. Todas as outras já foram incorporadas na `main` e servem apenas como registro |
| Mapa 3D do S&OP e IBP | Só na branch `mapa-3d-pcp`, não publicado. Plano em 6 fases em `docs/plano-mapa-3d-sop-ibp.md`. **Fase 1 (dados) feita em 14/12/2026:** empresa fictícia Meridara (nome escolhido pelo Alexandre em 14/12/2026), em `assets/js/pcp-dados.js` (fábrica e ciclo de IBP) e `assets/js/pcp-rede.js` (mundo, Brasil, BUs, KPIs e cenários); CSVs do Power BI em `dados/mapa-sop/` (`node scripts/gerar_csv_mapa.mjs`); testes em `node scripts/testar_mapa_pcp.mjs`. **Fase 2 (mapa em 3 níveis) feita em 14/12/2026:** botões Mundo, Brasil e Planta na mesma tela, com voo de câmera e fusão rápida; mundo e Brasil desenhados à mão em latitude e longitude em `assets/js/mapa-rede-cena.js` (cena) e `assets/js/pcp-rede-mapa.js` (textos dos cartões, SAP ERP e IBP, links, KPIs por nível e BU, alertas), ligados em `assets/js/mapa-pcp.js`; filtro de BU, cartão de cada local e rota, cenários da rede (`CENARIOS_REDE` e `simularRede`), alertas da fábrica e da rede juntos, tutorial do mascote nos 3 níveis e textos da página em português. Imagens dos 3 níveis aprovadas pelo Alexandre em 14/12/2026. **Depois da aprovação, também em 14/12:** Incoterm, avião x navio e documentos nas rotas; botão Portfólio; canais de venda, MTS x MTO e o ciclo do consignado (`pcp-canais.js`); modo Estados com colunas por UF, sazonalidade, ABC/XYZ, validade e simulador de falta (`pcp-regioes.js`); filtro de BU, produto, estratégia e canal que tira do mapa o que não entra (`pcp-filtro.js`); painel IBP com ciclo, módulos, dados mestres, algoritmos e matriz RACI, e o bloco "No SAP IBP" em cada cartão (`pcp-ibp.js`). A página passou a se chamar "Mapa 3D do IBP". **Realismo, também em 14/12 (lista de arquivos aprovada pelo Alexandre):** contornos reais (Natural Earth e malha dos estados do IBGE) em `assets/js/pcp-contornos.js`, gerado por `scripts/gerar_contornos.mjs`; modelos 3D da Kenney (CC0: navio, caminhão e fábrica) em `assets/js/pcp-modelos.js`, gerado por `scripts/gerar_modelos.mjs`; divisas dos estados na placa, cada estado pintado no modo Estados e clique em qualquer ponto do estado. Os arquivos baixados ficam fora do repositório. Página em inglês `projetos/mapa-pcp-en.html` feita em 14/12/2026, com as duas URLs no `sitemap.xml` e no painel. Card na página inicial (`index.html` e `en.html`), primeiro da lista de projetos, com a prévia `assets/img/previews/mapa-pcp.png` |
| Atlas de BI | Publicado em 22/12/2026 (commits a10dea9 e aa2e5d9, a pedido do Alexandre: "Publica"). `projetos/atlas-bi.html` e `-en`, com o BI da Meridara (108 itens, 324 ligações, dados fictícios em `assets/js/atlas-bi-dados.js`) em três vistas adaptadas do Archify (Apache-2.0): anel 2D, árvore de partículas 3D e caixas. Three.js r128 próprio (`assets/js/vendor/three-r128.min.js`, global, separado do r187 do mapa), licenças em `assets/js/vendor/licencas/`. Card em segundo na página inicial, prévia `atlas-bi.png`, sitemap e nomes no painel. A base do assistente já tem a página. **Vista 04 Holograma** (nuvem por área, esfera de arame e HUD, desenho original) publicada em 22/12/2026 |

Quando algo desta tabela mudar, atualize a tabela no mesmo commit.

---

## Como retomar o trabalho, passo a passo

Funciona igual para uma pessoa ou para qualquer IA. Siga na ordem.

### 1. Ler o contexto (10 minutos)

1. Este README inteiro, principalmente [Estado atual](#estado-atual-leia-primeiro), [Regras](#regras-do-projeto) e [Pendências](#pendências).
2. `docs/SUPABASE.md`: banco, segurança, painel de visitantes, avisos e detecção de cópia, com o porquê de cada escolha.
3. `docs/HISTORICO.md`: tudo o que foi feito, dia a dia, com o hash do commit.
4. O histórico do Git. As mensagens de commit explicam o motivo de cada mudança, não só o quê:

   ```bash
   git log --format='%n%ad %h %s%n%b' --date=short | less
   ```

   Para entender um arquivo específico: `git log --follow -p caminho/do/arquivo`.

5. Se tiver acesso ao segundo cérebro do Alexandre (ver [Onde mora o contexto](#onde-mora-o-contexto)), leia a pasta `07-Site` e o currículo-mestre antes de mexer em qualquer texto sobre carreira.

### 2. Preparar o ambiente

```bash
git clone https://github.com/wwalexandre/alexandrewang.git
cd alexandrewang
python -m http.server 5500
```

Abra http://localhost:5500. O site é HTML, CSS e JavaScript puros, sem build e sem `npm install`. As funções de `api/` só rodam na Vercel (ou com `vercel dev`).

### 3. Trabalhar

1. Crie uma branch a partir da `main`: `git checkout -b nome-curto-da-mudanca`.
2. Faça a mudança nas **duas línguas** (arquivo PT e arquivo `-en`).
3. Teste localmente no computador e no celular (DevTools, modo responsivo), nos temas claro e escuro.
4. Faça commit seguindo o [padrão de commit](#padrão-de-commit).
5. `git push -u origin nome-curto-da-mudanca`. A Vercel gera um link de prévia para essa branch.
6. Confira a prévia. Se estiver certo, abra o Pull Request e faça o merge na `main`. O merge publica o site.

### 4. Fechar

1. Se mudou o banco, criou página ou tomou decisão, atualize este README (tabela de estado, mapa de arquivos, decisões) e o doc correspondente em `docs/`.
2. Acrescente a linha do dia em `docs/HISTORICO.md`.

---

## Onde mora o contexto

O site é só uma parte. O contexto completo fica em três lugares:

| Lugar | O que tem | Quem consegue ler |
|---|---|---|
| Este repositório | Código, docs técnicos, histórico de commits | Qualquer um (é público) |
| Segundo cérebro (cofre do Obsidian em `D:\Segundo Cérebro`, no computador do Alexandre) | Carreira, currículo-mestre, conversas exportadas com IA, rascunhos de publicações e a pasta `07-Site` | Só no computador dele, ou quando ele compartilhar a pasta |
| Painéis Vercel, Supabase e Cloudflare | Configuração, variáveis secretas, usuários | Só o Alexandre logado |

Partes do site são **geradas fora do repositório**, na pasta `07-Site` do segundo cérebro:

| Gerador | Produz |
|---|---|
| `07-Site/ferramentas/validador-kit/gerar_kit.js` | Kit fictício do validador em `assets/docs/validador/` |
| `07-Site/ferramentas/sop-deck/` (`npm run gerar` e `exportar_slides.ps1`) | Modelo PPTX do S&OP e os prints em `assets/docs/sop/` |

Sem acesso a essa pasta, não regenere esses arquivos: edite só o que já está no repositório.

---

## Arquitetura em uma página

```
Visitante
   │
   ▼
Vercel ──── vercel.json: cabeçalhos de segurança, cache, redirecionamento por país, cron diário
   │
   ├── Páginas estáticas: index.html, en.html, projetos/, publicacoes/, admin/
   │
   ├── api/visita.js  ── grava visita e eventos (sem IP), dispara "aviso na hora", detecta cópia
   ├── api/ping.js    ── cron diário para o Supabase gratuito não pausar
   ├── api/tempo.js   ── previsão de chuva para a página da viagem
   │
   ▼
Supabase (Postgres + RLS)
   ├── contato e leads (funções enviar_mensagem e registrar_lead, com limites)
   ├── visitas, eventos, avisos, cópias detectadas
   ├── textos_site (edição ao vivo) e visibilidade dos cards
   └── admins (quem entra no /admin/)

formsubmit.co ── e-mails de aviso (contato, download, interesse de empresa, cópia)
```

Na branch `cloudflare-d1`, Vercel e Supabase são trocados por um Worker do Cloudflare, banco D1 e login do `/admin/` pelo Cloudflare Access. Detalhes em `docs/CLOUDFLARE.md` daquela branch.

---

## Mapa dos arquivos

Toda página tem versão em português (`nome.html`) e em inglês (`nome-en.html`), exceto a home (`index.html` e `en.html`) e a privacidade (`privacidade.html` e `privacy.html`).

### Páginas

| Caminho | Conteúdo |
|---|---|
| `index.html`, `en.html` | Página principal: intro, Trajetória (tópicos, STAR, palavras-chave, imagens e mapa), Projetos, Publicações, Conquistas, Contato |
| `projetos/boletim-ruptura.html` | Dashboard de ruptura de lojas (réplica web de um Power BI), com lista de reposição e explicação de cada indicador |
| `projetos/validador-documentos.html` | Validador de documentos de importação no navegador (`assets/js/validador.js`): 12 checagens, relatório, e-mail para o fornecedor |
| `projetos/automacoes.html` | Seis fluxos de Power Automate (Sanofi, Hypera, Abbott) desenhados no formato do editor, com animação (`assets/js/automacoes.js`) |
| `projetos/sop-mensal.html` | S&OP mensal slide a slide (19 slides) com modelo PPTX em PT e EN liberado após o e-mail (`assets/js/sop.js`) |
| `projetos/cacador-vencimentos.html` | Caçador de Vencimentos: app no Lovable que simula consumo FEFO e perda por validade (app em cacador-de-vencimentos.lovable.app) |
| `projetos/painel-invoices.html` | Painel de invoices de importação com dados fictícios (`assets/js/invoices.js`) |
| `projetos/painel-fabrica.html` | Capacidade e cobertura de uma fábrica de confeitos (`assets/js/fabrica.js`) |
| `publicacoes/importacao-jogo.html` | Artigo e vídeo: o fluxo de importação aérea como jogo de tabuleiro |
| `publicacoes/forecast-erro.html` | Artigo e vídeo sobre erro de forecast (erro por família, FVA, Bias), com checklist em PDF |
| `publicacoes/sanofi-x-lilly.html` | Pílula de mercado #2: aquisições da Lilly x Sanofi em três rodadas (caixa, relógio, risco), com vídeo e comparativo em PDF com as fontes |
| `publicacoes/lilly-x-novo.html` | Pílula de mercado: Lilly x Novo Nordisk em três rodadas, com vídeo e comparativo em PDF com as fontes |
| `publicacoes/incoterms.html` | Artigo e vídeo sobre os 11 Incoterms 2020, com simulador |
| `publicacoes/ponto-de-pedido.html` | Reposição de estoque (quanto pedir, quando, estoque de segurança), com simulador (`assets/js/reposicao.js`) |
| `publicacoes/cobertura-que-engana.html` | Cobertura de estoque: o mesmo estoque, duas leituras (`assets/js/cobertura.js`) |
| `publicacoes/mps-que-cabe-na-linha.html` | MPS e teto de ocupação da linha, com simulador (`assets/js/mps.js`) |
| `admin/index.html` | Painel privado: mensagens, leads, visitantes, cópias, aba Conteúdo (mostrar ou ocultar cards) e modo de edição ao vivo. Fora do Google |
| `central/index.html` | Minha Central, privada (`assets/js/central.js`, `assets/css/central.css`). Nunca escrever dado pessoal nos arquivos dela, porque o repositório é público |
| `privacidade.html`, `privacy.html` | O que é registrado nas visitas e o que não é |
| `404.html` | Página de erro |

### Código e configuração

| Caminho | Conteúdo |
|---|---|
| `assets/js/main.js` | Script do site inteiro. No topo: `SITE_URL`, `UMAMI_ID`, `SB_URL`, `SB_KEY` (chave publicável, pública por design) |
| `assets/js/mascotes.js` | Turma de quatro mascotes originais, um por sessão em rodízio. Usado pelo avatar, pelo guia da Trajetória e pelo mapa |
| `assets/js/mapa.js` | Mapa isométrico da trajetória (um prédio em SVG por empresa). Parte fixa da página desde 09/12/2026, sem botão de ligar |
| `assets/js/editar.js` | Modo de edição ao vivo (correções salvas em `textos_site`) |
| `assets/js/admin.js`, `assets/css/admin.css` | Painel `/admin/`. Ao criar página nova, acrescente o nome dela em `PAGINAS_NOME` |
| `assets/js/simulador.js`, `ruptura.js` | Simulador de Incoterms e boletim de ruptura |
| `assets/js/vendor/` | Bibliotecas hospedadas aqui (Chart.js, SheetJS, pdf.js, supabase-js) para a CSP não liberar terceiros |
| `assets/fonts/` | Barlow, Barlow Condensed e JetBrains Mono hospedadas no próprio site |
| `assets/img/`, `assets/video/`, `assets/docs/` | Imagens, vídeos com legendas `.vtt` e arquivos para download |
| `api/visita.js` | Função da Vercel que grava visitas, avisos e detecção de cópia |
| `api/agenda.js` | Função da Vercel que lê o Google Agenda para a Minha Central. Só responde à sessão do admin; o endereço secreto da agenda fica em `central_docs`, nunca no código. Teste: `node tests/agenda.mjs` |
| `api/ping.js` | Cron diário que mantém o Supabase ativo |
| `api/tempo.js` | Previsão por período do dia, da Open-Meteo, sem chave e sem receber nada de quem chama |
| `supabase/migrations/` | SQL do banco, fonte da verdade. Nunca edite uma migração antiga; crie outra. O projeto Supabase `antgravity` também guarda tabelas de outro projeto (PadariaTech: `produtos`, `vendas`, `itens_venda`, `registrar_venda`), que não pertencem a este site |
| `vercel.json` | CSP e cabeçalhos, cache, redirecionamento por país, cron |
| `.vercelignore` | O que fica fora da Vercel. Os `.mp4` de `assets/video/` e os `.bin` e `.wasm` de `reunioes/motor/` são servidos pelo repositório `site-arquivos` (GitHub Pages), pelos `rewrites` do `vercel.json`, para não gastar os 10 GB de armazenamento da Vercel. **Vídeo ou arquivo de motor novo ou trocado: suba primeiro no `site-arquivos` (`video/` ou `motor/`), com nome em minúsculas, números e hífen, e só depois aqui** |
| `sitemap.xml`, `robots.txt`, `.well-known/security.txt` | Busca, regras para robôs (inclusive de IA) e contato de segurança |
| `LICENSE` | Todos os direitos reservados (o código é público para leitura, não para cópia) |
| `docs/SUPABASE.md` | Banco, segurança, painel de visitantes, decisões |
| `docs/HISTORICO.md` | Histórico do projeto dia a dia |

Os dashboards e relatórios de demonstração usam **dados fictícios**. Nenhum dado interno de empresa é publicado aqui.

---

## Passo a passo das tarefas comuns

### Criar uma publicação nova

1. Copie uma publicação existente (por exemplo `publicacoes/ponto-de-pedido.html` e `-en.html`) com o nome novo.
2. Troque título, `description`, `canonical`, `hreflang`, Open Graph e o JSON-LD do `<head>`.
3. Escreva o texto nas duas línguas, na voz do Alexandre, em terceira pessoa quando for sobre ele.
4. Se tiver simulador, crie `assets/js/nome.js` e carregue só nessa página.
5. Acrescente o card na seção Publicações de `index.html` e `en.html`.
6. Acrescente as duas URLs em `sitemap.xml`.
7. Acrescente o caminho em `PAGINAS_NOME` de `assets/js/admin.js`.
8. Se tiver versão `-en`, confira se o redirecionamento por país do `vercel.json` cobre a página.

### Criar um projeto novo

Mesmos passos, em `projetos/`. Se for ligado a uma empresa da trajetória, marque a empresa para o filtro "Projetos ligados à trajetória" funcionar.

### Mexer no banco

1. Crie `supabase/migrations/AAAAMMDDHHMMSS_nome_curto.sql`.
2. Aplique no Supabase (SQL Editor ou CLI).
3. Faça commit da migração junto com o código que a usa.
4. Atualize `docs/SUPABASE.md`.

### Ligar um serviço externo (Umami, por exemplo)

1. Libere o domínio em `script-src` e `connect-src` da CSP em `vercel.json`.
2. Preencha a configuração no topo de `assets/js/main.js` (`UMAMI_ID`).
3. Atualize a página de privacidade nas duas línguas.

### Idioma automático

Quem abre de fora do Brasil vai para a versão em inglês, pelo cabeçalho `x-vercel-ip-country` nas regras de `redirects` do `vercel.json`. Robôs não são redirecionados. Quem clica em PT ou EN ganha o cookie `lang` e deixa de ser redirecionado. Para testar: VPN fora do Brasil, janela anônima.

---

## Regras do projeto

Valem para pessoas e IAs.

1. **Nada de segredo no repositório.** Ele é público. A chave do Supabase em `main.js` é a publicável; a proteção é o RLS. Nunca commite `service_role`, tokens ou `.env`.
2. **Dados sempre fictícios** em demos e painéis. Nenhum dado interno de Sanofi, MicroPort, Hypera, Abbott, Hering ou FUNED.
3. **Duas línguas sempre.** Mudou o PT, muda o EN no mesmo commit.
4. **Sem travessão longo (caractere U+2014) nos textos.** Use vírgula, ponto ou dois-pontos.
5. **Não descrever o Alexandre como farmacêutico.** Ele é formado em Farmácia, mas nunca atuou como farmacêutico.
6. **Sem terceiros na CSP** sem necessidade. Fontes e bibliotecas ficam em `assets/`.
7. **Texto de visitante sempre como texto** (`textContent`, nunca `innerHTML`).
8. **Nada de enfeite que não carrega informação** (decisão de 13/11/2026): animação ou ícone só se ajudar a entender.
9. **Branch, prévia e depois `main`.** Push direto na `main` publica na hora.

### Padrão de commit

- Título em português, no presente, dizendo o resultado: "Publicação sobre MPS que cabe na linha, com simulador".
- Corpo explicando **o porquê** e o que muda para quem visita. Esse corpo é o que permite a outra IA entender a história depois.
- Se uma IA ajudou, acrescente a linha `Co-Authored-By:` dela no fim.

---

## Decisões tomadas e por quê

| Data | Decisão | Motivo |
|---|---|---|
| 23/10/2026 | Site organizado em Trajetória, Projetos e Publicações | Recrutador acha rápido o que procura |
| 24/10/2026 | E-mail antes de baixar currículo e arquivos | Saber quem se interessou |
| 05/11/2026 | Inglês automático fora do Brasil | Vagas internacionais |
| 05/11/2026 | Supabase só para contato, leads e painel; projetos continuam estáticos | Banco para páginas pioraria o SEO e exigiria campos PT e EN |
| 05/11/2026 | Sem depoimentos públicos | Depoimento enviado por visitante pesa pouco para recrutador |
| 06/11/2026 | Visitas sem IP, sessão com hash que muda à meia-noite | Privacidade de verdade e página de privacidade honesta |
| 06/11/2026 | CEP fora do painel, Estados no lugar | Geolocalização por rede devolvia sempre o centro de SP |
| 06/11/2026 | Aviso por e-mail só para rede de empresa | Provedor doméstico viraria ruído diário |
| 07/11/2026 | Detectar cópia em vez de tentar impedir | Impossível impedir; dá para ter prova e data |
| 12/11/2026 | Migrar Vercel e Supabase para Cloudflare (Workers, D1, Access) | Concentrar tudo num lugar e trocar o login do admin pelo Access. Ainda não publicado |
| 13/11/2026 | Tirar enfeites sem informação | Visual mais sério, menos cara de template |
| 16/11/2026 | Currículos em três versões (supply chain, transformação digital e dados, automação) e versão para RH | Cada vaga lê uma coisa |
| 16/11/2026 | Fontes e Chart.js hospedados no site | CSP sem terceiros |
| 25/11/2026 | Assistente com Gemini no plano gratuito, base só com conteúdo público e sem gravar perguntas | Custo zero; o plano gratuito pode usar as perguntas para treino, então o aviso pede para não digitar dados pessoais |
| 26/11/2026 | Assistente não explica como o site foi construído; README do site fora da base | Como o site foi feito é assunto reservado do Alexandre |
| 26/11/2026 | Tabelas de loja só para o admin e público sem escrita desnecessária | Regras antigas deixavam conta logada criar produto e venda com qualquer preço |
| 24/11/2026 | Duas etapas exigidas pelo banco (`is_admin()` com `aal2`), não só pela tela | Senha vazada sozinha não abre os dados, nem chamando a API direto |

---

## Histórico

Resumo por fase. O registro dia a dia, com hashes, está em [`docs/HISTORICO.md`](docs/HISTORICO.md).

| Fase | Período | O que aconteceu |
|---|---|---|
| 0. Primeira versão | 14/06/2026 | Site enviado por upload no GitHub |
| 1. Redesenho | 23 a 28/10/2026 | Visual novo, versão em inglês, seções Trajetória, Projetos e Publicações, e-mail antes do currículo, primeiras publicações em vídeo (forecast, Incoterms, importação), Caçador de Vencimentos, projetos em inglês, ajustes para tirar cara de template |
| 2. Projetos interativos | 29/10 a 04/11/2026 | Validador de documentos rodando no navegador, automações de Power Automate, S&OP mensal slide a slide, e-mail antes das demos, portfólio de produtos de Sanofi, FUNED, Hering |
| 3. Backend e dados | 05 a 08/11/2026 | Supabase (contato, leads, `/admin/`), painel de visitantes sem IP, aviso na hora para empresas, detecção de cópia e licença, revisão de SEO |
| 4. Migração (branch) | 12/11/2026 | Versão Cloudflare (Worker, D1, Access) na branch `cloudflare-d1`, não publicada |
| 5. Conteúdo e refinamento | 13 a 17/11/2026 | Trajetória com STAR, palavras-chave e mapa isométrico, edição ao vivo pelo painel, currículos por área, três publicações novas com simulador, painéis de invoices e de fábrica, revisão de segurança |
| 6. Documentação | 18/11/2026 | Este README reescrito para permitir retomar o trabalho com qualquer IA, criação do `docs/HISTORICO.md`, `AGENTS.md` e `CLAUDE.md`, e registro no repositório das migrações de `itens_site` e `textos_site`, que só existiam no Supabase |
| 8. Assistente com IA | 25 e 26/11/2026 | Balão "Pergunte" com Gemini em todas as páginas, índice de projetos com datas, proteção contra vazamento das instruções e teste de ataque no banco |
| 7. Segurança e acesso | 22 a 24/11/2026 | Acesso em português só em SP, bloqueio de visitantes, painel visual e revisão contra os 10 ataques mais comuns, com verificação em duas etapas no painel |

---

## Pendências

Em ordem de prioridade.

1. **Decidir o destino da migração para Cloudflare.** A branch `cloudflare-d1` precisa receber tudo o que entrou na `main` depois de 07/11/2026, incluindo as tabelas novas (`textos_site`, `itens_site`, `clones`, `avisos`) e o endurecimento de funções, antes de publicar. Os passos manuais estão em `docs/CLOUDFLARE.md` daquela branch (login no wrangler, aplicar o D1, criar o aplicativo no Cloudflare Access, preencher `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD`, deploy). Depois de publicar, atualizar este README, `SITE_URL`, canonical e sitemap se o domínio mudar.
2. Enviar uma mensagem real pelo formulário e conferir no `/admin/`.
3. Decidir sobre ligar o Umami.
4. **Ativar a verificação em duas etapas no `/admin/`** (botão "Ativar duas etapas"). Enquanto não for ativada, só a senha protege o painel. Ligar a proteção contra senhas vazadas no Supabase (exige plano Pro). Ligar duas etapas também no GitHub e na Vercel.
5. Atualizar o SheetJS (`assets/js/vendor/xlsx.full.min.js`, versão 0.18.5, usado no validador) para 0.20.3, baixando de cdn.sheetjs.com. Risco baixo: só lê o arquivo que o próprio visitante escolhe.
6. Avaliar deixar o repositório privado no GitHub (Settings, General, Change visibility). Ele é público, então qualquer pessoa lê o código e estas instruções; a Vercel continua publicando normalmente.
7. Conferir no iPhone de verdade: voz, microfone e o atalho do fone Bluetooth.
7. Sempre que mudar texto do site ou publicar projeto novo, rodar `python scripts/gerar_conhecimento.py` para o assistente aprender a versão nova.
8. **Mapa 3D, fase 3 em diante** (branch `mapa-3d-pcp`): as imagens dos 3 níveis foram aprovadas pelo Alexandre em 14/12/2026 e os blocos 1 a 5 da fase 3 (Incoterm, canais, estados, filtro e IBP com RACI) e o realismo (contornos reais e modelos 3D) estão na branch; a página em inglês `projetos/mapa-pcp-en.html` também está feita; o card na página inicial também; agora, a fase do Power BI. Só publicar com o "Publica" dele.
10. **Prévia das melhorias dos salvos:** abrir a prévia da branch `melhorias-salvos-20270102`, testar Reuniões sem internet (abrir, gravar, fechar, voltar com internet e ver subir) e aprovar ou pedir ajuste antes de qualquer ida para a `main`.
11. **Reuniões:** testar no Android (APK) e no iPhone com a tela apagada; conferir a reserva do OpenRouter com serviço real; se quiser mais reserva, pôr `GROQ_API_KEY` ou `DEEPGRAM_API_KEY` na Vercel; criar a chave em "Ligar às suas IAs" e ligar no Claude.
