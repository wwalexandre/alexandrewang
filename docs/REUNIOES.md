# Reuniões: como funciona e por quê

Página privada `/reunioes/`, com o login da Central. Feita em 27/12/2026.

## Caminho do áudio

1. O navegador grava e guarda no aparelho (IndexedDB) em pedaços de 2 segundos. Voltar sem querer não para a gravação: a página segura e pergunta. Se a página fechar, ao abrir de novo ela oferece "Continuar gravando" na mesma reunião, ou encerra e transcreve; sem resposta, transcreve sozinha em 2 minutos.
2. A cada 13 minutos começa uma parte nova, transcrita enquanto a reunião segue. O serviço só separa quem fala em até 15 minutos por parte.
3. O navegador manda o áudio direto ao serviço, com endereço ou token de uso curto dado por `api/reuniao.js`. Só na última reserva (Groq ou OpenRouter) ele passa pela função da Vercel, sem ficar guardado. O Supabase só guarda a cópia para ouvir depois.
4. Ao encerrar, o texto ao vivo já entra como rascunho. A versão final de cada parte troca o rascunho dela.
5. Só o texto vai para a tabela `reunioes`. O áudio fica 25 dias no aparelho que gravou; sem transcrição, nunca é apagado sozinho.
6. Depois de virar texto, uma cópia do áudio sobe para o balde fechado `reunioes-audio` (só o dono administrador lê, grava e apaga), para ouvir em qualquer aparelho. Vence em 25 dias. O teto é 800 MB, porque o plano grátis tem 1 GB para tudo: dá umas 55 horas a 32 kbps, metade disso no iPhone. Quando enche, sai o mais antigo da nuvem e fica a cópia do aparelho. Parte maior que 12 MB (áudio importado) não sobe.

## Sem internet

- `reunioes/sw.js` guarda os arquivos públicos da página, inteiros e numa versão só. **Mudou qualquer arquivo da página: rode `node tests/reunioes_versao.mjs` antes de publicar.** O teste avisa se faltou.
- No aparelho ficam a lista, as 30 últimas reuniões, os cartões, a agenda e o texto ao vivo ainda não salvo (IndexedDB `reunioes-copia`). Somem se outra conta entrar.
- Funciona: abrir, ler, gravar, anotar, ouvir o áudio do aparelho e perguntar por escrito aos cartões, conceitos e ideias. O texto ao vivo sai do próprio aparelho, depois de baixar o motor uma vez. Não funciona: respostas da IA. A versão final do texto é feita quando a rede volta.

- **Versão nova:** o app procura ao abrir, ao voltar para a tela e a cada hora. Parado, troca sozinho; em uso, mostra "Atualizar". Nunca troca durante a gravação. Vale também para o app Android, que abre esta página. Teste: publicar uma versão com o app aberto e gravando.
- **Para testar queda de rede, corte a conexão de verdade** (um intermediário que recusa). O modo sem internet do Playwright às vezes derruba a página de teste, no Edge e no Chrome; com o corte real ela não caiu.

### Texto ao vivo sem internet

- **Motor no aparelho:** `reunioes/motor/`, baseado no TinyASR (GPL-3.0, origem e versão em `ORIGEM.md`). São 39 MB, baixados uma vez, conferidos por SHA-256 e guardados no aparelho. Sem rede móvel paga, baixa sozinho 4 s depois de abrir; em rede móvel, só com um toque.
- **Quando entra:** serviço online desligado, sem resposta ou com o som parado na fila. Não depende só do aviso do navegador, que às vezes diz que há rede quando não há. Assume em cerca de 3 s, recebe também o som que o serviço não respondeu e devolve a vez depois de fechar a frase.
- **O online é o principal:** se a rede só engasga, o texto do aparelho é provisório por até 16 s de fala. Voltando nesse tempo, o serviço ouve de novo e escreve por cima. Sem rede de verdade, ou passando disso, o texto do aparelho fica guardado.
- **Idiomas misturados:** cada trecho é lido num idioma só; quando ele muda no meio, o trecho é dividido no ponto da troca. Portunhol dentro da mesma frase ainda sai com erro.
- **Isolamento:** o motor roda num worker com política própria (`connect-src 'none'`) e o WebAssembly só importa um relógio. Ele não alcança a rede.
- **Memória:** cerca de 140 MB a mais enquanto transcreve. É solta depois de 90 s de internet firme.
- **Erro nos trechos medidos, com frases fechadas:** português 9,8%, inglês 4,6% a 10,6%, espanhol 3,1% numa entrevista montada e 22,3% numa palestra com aplausos. É pior que o online, por isso a versão final é refeita quando a rede volta.

### O texto não se perde

- Pausar e Encerrar pedem confirmação, e a gravação segue até a resposta. Sem resposta em 8 s, o pedido some.
- Em pausa, a tela mostra um aviso grande e avisa quando há gente falando.
- Cada frase fechada é guardada no aparelho; com internet, o rascunho também vai para a nuvem a cada 20 s, mais ou menos. Se a página fechar, a tela Gravar mostra o último texto e continua a mesma gravação.
- `semRepetir` só corta repetição curta quando ela está colada no começo: antes, "processo de" repetido mais adiante apagava a frase.

## Telas

- Quatro lugares fixos: Gravar (`#/`), Reuniões (`#/reunioes`), Treinar (`#/preparo`) e Ajustes (`#/ligar`). O menu some na gravação e no treino, para um toque errado não tirar ninguém de lá.

## Fila de serviços

Todas as gravações seguem a mesma fila, sem divisão por tipo. No plano grátis, o serviço pode usar o conteúdo para melhorar o produto dele; a tela de gravar avisa.

| Ordem | Transcrição | Separa quem fala | Precisa de chave nova |
|---|---|---|---|
| 1 | `gemini-transcribe-1` (30 por minuto e 300 por dia, partes de 13 min) | Sim | Não |
| 2 | `gemini-3.5-transcribe`, cota própria | Sim | Não |
| 3 | `gemini-3.5-flash-lite`, cota própria | Sim, com hora menos exata | Não |
| 4 | Deepgram `nova-3` | Sim | `DEEPGRAM_API_KEY`, opcional |
| 5 | Groq `whisper-large-v3-turbo` | Não | `GROQ_API_KEY`, opcional |
| 6 | OpenRouter `fish-audio/transcribe-2-pro:free` | Depende do serviço | Não |

Quem falha descansa 10 minutos. Resumo e perguntas: `gemini-3.5-flash-lite`, `gemini-3.6-flash` e, se os dois caírem, modelos `:free` do OpenRouter com preço máximo zero.

**Teste com serviço real:** veja as seções de 31/12/2026, no fim.

## Corrigir uma palavra

Botão nas abas Resumo e Conversa. A pessoa toca na sigla suspeita ou escreve, diz o certo, e a troca vale para as falas, o título e o resumo, que se refaz (menos quando já há passo marcado, para não perder a marca). A avaliação da aba Melhorar também se refaz. Com "Trocar sempre", o par entra em `central_docs`, linha `reunioes_cfg`, campo `pares`, e o termo certo vai para o começo do `vocab`. Daí em diante a troca vale no texto ao vivo e na versão final. Toda troca fica em `r` e dá para desfazer; em Ajustes dá para tirar o par. Editar uma fala à mão oferece a mesma troca. Palavra comum ou de até 2 letras não vira regra.

## Pastas

- **De onde vêm:** três próprias (processo seletivo, supply chain, estudos), os assuntos da Central e as que o dono criar. A regra fica em `reunioes-pastas.js`.
- **Quem separa:** a IA, ação `separar` em `api/reuniao.js`, ao abrir a lista e depois de cada resumo. Só aceita pasta que existe. Usa como exemplo as escolhas do dono.
- **Escolha do dono manda:** com `assunto_meu` ligado, a IA não mexe. Tirar uma pasta não apaga gravação.
- **Sem fala:** gravação vazia vai para esse grupo. Nada é apagado.
- **MCP:** `listar_reunioes` aceita `pasta` e mostra o nome dela.

## Mandar para a IA

- **O que vai:** a conversa até agora, a pergunta escrita (se houver), fatos, cartões e notas de estudo. Volta o que dizer, o porquê em partes, conta, exemplo e pergunta de volta.
- **Internet:** a pesquisa sai logo depois, sozinha, só com o tema. Se falhar, a resposta da IA continua na tela.
- **Ordem das IAs:** as duas do Google primeiro, a reserva depois. A tela avisa quando foi a reserva que respondeu.
- **Rodízio da pesquisa:** Google e Tavily se alternam no começo. O Groq (dois modelos) só entra quando os dois falham ou passam do tempo, porque já errou a direção de um número. A Wikipédia fica por último. Se um falha, entra o próximo. O Tavily só liga com `TAVILY_API_KEY` na Vercel e recebe só a frase de busca, nunca a conversa.
- **Ano na pesquisa:** o ano no fim de um conselho sai (`semAno`). Fica quando a linha tem outro número, fala de lei ou de uma data.
- **FEFO na pesquisa:** com validade na linha, FIFO vira FEFO (`fefo`). Frase que nega ou compara os dois fica como veio.
- **Notas de estudo:** linha `saber` em `entrevista`, privada. A página baixa uma vez, guarda no aparelho e só baixa de novo quando muda. Nunca entram no repositório.
- **Dica rápida:** passou a receber o que foi dito antes da pergunta e até 4 notas.
- **Método não vira experiência:** "eu uso o FVA" vira "dá para usar o FVA".

## Segunda escuta

Depois da transcrição, `gemini-3.6-flash` ouve a parte de novo e aponta palavras erradas. O servidor só aceita a troca se: não tiver número; não mudar nome de pessoa, a não ser para um termo da lista "Nomes e siglas"; e o som for parecido. A original fica guardada e a tela tem "Desfazer". O plano grátis tem limite baixo para este modelo: quando acaba, o texto fica como veio da transcrição.

## O que foi medido (27/12/2026)

Diferença em relação à legenda feita por gente, em três vídeos públicos de 8 minutos ou menos. Parte da diferença é a legenda limpar a fala, não erro.

| Serviço | Diferença |
|---|---|
| `gemini-transcribe-1` | 5,6% |
| `gemini-3.5-flash-lite` | 5,9% |
| `gemini-3.5-transcribe` | 5,9% |
| ElevenLabs `scribe_v2` | 6,2% |
| Whisper large v3 turbo, no PC | 6,4% |

Com a lista de nomes e siglas, os dois vídeos de S&OP foram de 5,2% para 4,6%. É o que mais ajuda.

Tempo depois de encerrar uma gravação de 1 minuto: texto ao vivo em 0,1 s, versão final em 6 s, resumo em 8 s, segunda escuta em 18 s. Importar 39 minutos: resumo em 64 a 67 s.

## Preparar, treinar e ajuda na hora

- **Três usos separados:** Gravar (só transcreve), Preparar e treinar, e a ajuda na tela durante a conversa.
- **Cartões** (`entrevista`, linha `base`): pergunta e resposta curta em português e inglês, aprovadas pelo dono. Cartão com `i: 1` é ideia de mercado, não experiência: a tela avisa e ele nunca responde a "conte uma vez em que" (`pedeCaso`).
- **De onde veio o conhecimento:** 53 transcrições de reuniões de planejamento e 376 perguntas de treinamento viraram conceitos genéricos (`reunioes-conceitos.js`, texto e números próprios), cartões privados e a lista `GRAFIA` de `reunioes-texto.js`, com os termos que a transcrição mais erra. Nada das reuniões entra no repositório: nem nome, nem número, nem empresa.
- **Na hora:** a página procura o cartão no próprio aparelho e mostra assim que a pergunta termina; a IA confirma ou troca em seguida. Sem IA, o cartão continua na tela. Resposta com número que não está na fonte cai; resposta no idioma errado também (`trocouIdioma`).
- **Arquivos** (`reunioes-arquivos.js`): Word, PowerPoint, Excel, CSV e texto são lidos no aparelho e só o texto segue. PDF e imagem vão inteiros para o Google e são apagados depois de lidos; nesses, os números não são conferidos e a tela avisa.
- **Trilha** (`reunioes-trilha.js`): conta de datas, sem IA. Vai de hoje até a véspera, com o simulado por último. Na Central, cada passo é uma `tn_<n>` com `u` apontando para `/reunioes/#/...`; `central-tarefas.js` recusa outro endereço. Feito de um lado aparece feito no outro.
- **Depois da entrevista:** avalia pergunta por pergunta e sugere cartões novos, que só entram com o "Guardar".

## App Android

**Baixar pelo celular:** Ajustes, "App para Android" (`/reunioes/Reunioes.apk`). Ao trocar o arquivo, atualize a versão no texto da tela e a soma em `tests/reunioes.mjs`.

Projeto em `D:\Projetos\reunioes-android` e chave em `D:\Projetos\reunioes-assinatura`, fora deste repositório. Abre `/reunioes/` e acrescenta: aviso fixo que mantém o microfone com a tela apagada, "Compartilhar" de um áudio para o app e salvar na pasta Downloads. A página conversa com ele por `window.AppReunioes` (`gravando`, `recebido`, `salvar`, `pede`). Desde a 1.1.0 tem widget, atalhos do ícone e botão rápido (gravar, treinar, preparar): a classe `Atalho` não é exportada. A 1.2.0 tem um segundo ícone, "Gravar reunião" (classe `Gravar`), para o botão Power do Samsung. Por ser um ícone, outro app também consegue abri-lo: ele só começa uma gravação, com a tela à vista e desbloqueada. O pedido espera o desbloqueio e vence em 1 minuto. Desde a 1.2.1 o app repete o aviso a cada 0,4 s até a página pegar o pedido, também grava quando quem abre é o próprio sistema (`getReferrer` = `android`, como se espera do botão Power) e mostra em Ajustes a versão instalada e quem o abriu. **Falta testar em um celular.**

## Ligar uma IA (MCP)

Em "Ligar às suas IAs", criar a chave e usar o endereço `/api/mcp` com `Authorization: Bearer`. São três ferramentas, todas só de leitura: `listar_reunioes`, `ler_reuniao` e `buscar_reunioes`. "Cortar acesso" vale na hora.

## Limites conhecidos

- Arquivo importado vai até 400 MB.
- No iPhone, a gravação pode parar se a tela bloquear ou se trocar de app. A página tenta manter a tela acesa. Para reunião longa, gravar no app Gravador e usar "Importar um áudio".
- Som do computador (Meet, Teams, Zoom) só no Chrome ou Edge de computador. Celular não deixa gravar a ligação.
- Em gravação com mais de uma parte, a mesma pessoa pode aparecer como duas até o resumo ou você dar o nome.
- A transcrição erra nome e sigla. A lista "Nomes e siglas" ajuda, e dá para corrigir tocando no texto.

## Testes

`node tests/reunioes.mjs`, que também roda dentro do `checar_codigo.mjs`.

## Gravação com o menu aberto (29/12/2026)

- **Menu:** gravando, dá para abrir Reuniões, Preparar e Ajustes. A tela da gravação (`G.no`) sai da página e volta igual. Fora dela, uma faixa mostra o tempo e leva de volta. O botão Voltar só é segurado na tela da gravação. Treino e áudio antigo esperam a gravação terminar, por causa do microfone.
- **Ordem da tela:** texto ao vivo, resposta, "Mandar para a IA" em destaque, botões menores e, no fim, as notas. "Me ajuda" e "Contraponto" saíram: o cartão ou conceito que já está no aparelho aparece na hora, enquanto a IA pensa. Sem internet, o mesmo botão usa os cartões.
- **Pesquisar:** gravação sem preparo quebrava antes de sair do aparelho (`p.empresa` com `p` vazio), desde 27/12. Agora a página manda o fim da conversa, e `oQueBuscar` descobre a dúvida e escreve a busca, sem nome de pessoa nem de cliente. Se falhar, há "Pesquisar de novo".
- **Preparar:** assunto, pauta e arquivos primeiro, com reunião e a data de hoje já marcadas. O treino vem depois.

## Tradução, agenda e telas mais curtas (29/12/2026)

- **Traduzir:** chave discreta ao lado de "Ao vivo", desligada por padrão. O que foi dito em inglês ou espanhol aparece em português, com o original menor embaixo. Rota `traduzir`: até 12 frases, uma resposta para cada, senão recusa. Ordem: Groq, Gemini leve, OpenRouter.
- **Agenda:** a página lê `/api/agenda` ao abrir e ao voltar depois de 30 min, até 200 dias à frente. Sem a leitura ao vivo, usa `agenda_copia`. Mostra 5 e "Ver todos".
- **Preparo da agenda:** ao abrir, prepara até 2 conversas: entrevista em até 21 dias, reunião ou aula em até 7. Passeio, prazo e consulta só com um toque. Usa a ficha da entrevista em `central_docs.en_base`, as gravações e as notas do mesmo assunto. O número do preparo sai do título e do dia, para dois aparelhos não criarem dois. Apagado não volta. Se o compromisso muda de dia, o preparo vai junto.
- **Resposta completa:** recebe até 3 conversas passadas do mesmo assunto e só diz que usou quando a resposta bate com ela. Espera menos antes de trocar de IA (2,8 e 3,2 s).
- **Transcrição:** `emenda` junta a frase cortada entre dois pedaços e tira só a palavra repetida na emenda.
- **Telas:** lista por dia, sem as gravações sem fala; Preparar e Treinar em abas; Ajustes em seções que abrem.
- **Trava do prazo:** a IA já trocou "viernes" por "fim de semana". `mesmoPrazo` confere dia, mês e número. Se não bater, tenta outra IA, e no fim a frase fica no original.

## Intérprete ao vivo (29/12/2026)

- **Por que demorava:** numa fala corrida, o transcritor só fecha a frase depois de 10 a 25 s, e a tradução esperava a frase fechar.
- **Agora:** com Traduzir ligado, abre uma segunda conexão, com `gemini-4-live-translate` (grátis, sem limite diário publicado, 20.000 tokens por minuto; uma sessão gasta cerca de 3.000). Ele traduz enquanto a pessoa fala. `A.interprete` cuida da conexão e `T.pares` casa original e tradução.
- **Medido no PC** com 1 min de palestra em inglês acelerada 1,4x com música: 3% de erro no original e cerca de 1 a 1,5 s até a tradução. O transcritor principal ficou igual: as regulagens testadas (volume, frase curta) perderam palavras.
- **Vocabulário:** vai na `systemInstruction`. Sem ela, "MAPE" virava "mapeamento".
- **Reserva:** se cair, a rota `traduzir` assume e já traduz a frase aberta a cada 6 palavras, até o intérprete voltar. Com economia de dados ligada no aparelho, só a reserva é usada.
- **Resgate:** o que só o intérprete ouviu entra no texto guardado, 15 s depois, se o principal já seguiu adiante. Isso também mostra à versão final onde escutar de novo.
- **Dados:** o serviço só trabalha com voz na volta, que é descartada: cerca de 4 MB por minuto de fala estrangeira.
- **Limite:** a trava `mesmoPrazo` vale só na reserva. No intérprete, a proteção é a instrução e o original ao lado.
- **Palavra não entendida:** com barulho, o serviço às vezes escreve em outro alfabeto. Na tela e no texto guardado vira (?). Letra grega fica, por causa das fórmulas.

## Chave Dicas (30/12/2026)

- "Desligar dicas" tirava a área e não havia volta. Virou a chave **Dicas**, ao lado de Traduzir, sempre no mesmo lugar. Desligar só esconde: as respostas voltam ao ligar. Também liga as dicas numa gravação que começou só para transcrever.
- Na gravação de entrevista com preparo a chave não aparece: ali as dicas ficam sempre ligadas.

## Tradução depois da gravação, só o texto e imagens nas notas (30/12/2026)

- **Traduzir**, na aba Conversa: aparece quando há inglês ou espanhol. `T.pedacos` corta a fala em trechos de uma ou duas frases, e cada um fica ao lado do português. Rota `traduzir` com `depois: true`, até 24 trechos por pedido. Fila: Gemini, Gemini leve, Groq, OpenRouter.
- **Guardada em `reunioes.traducao`**, por código do trecho (`T.codTrecho`). Texto corrigido muda o código, e só aquele trecho é traduzido de novo.
- **Prazo e número trocado:** o trecho volta para outras IAs. Se nenhuma acertar, aparece "Confira datas e números no original".
- **Só o texto:** esconde pessoas, horas e a faixa de quem falou. Vale para todas as gravações naquele aparelho.
- **Imagens nas notas** (`reunioes-fotos.js`): Ctrl+V ou Pôr imagem, também durante a gravação e sem internet. Reduzidas no aparelho e sem os dados escondidos da foto. Balde fechado `reunioes-fotos`, até 100 MB. Ficam até a imagem ou a gravação ser apagada. A IA lê cada uma (seção abaixo).
- **Publicar:** as migrações `20261230120000_reunioes_traducao_fotos.sql` e `20261230130000_reunioes_imagens_lidas.sql` entram antes do código, nesta ordem.

## A IA lê os prints, e o botão de print (30/12/2026)

- **Leitura:** rota `POST /api/reuniao?acao=imagem&id=`, JPEG de até 3,2 MB. Cada imagem é lida uma vez. O texto fica em `reunioes.imagens` e entra no resumo, em Perguntar, em Mandar para a IA (as duas últimas dos últimos 10 minutos), em Copiar tudo e no MCP.
- **Rodízio:** Gemini Flash-Lite 3.5, Flash-Lite 3.1, Groq (`qwen/qwen3.8-27b`) e três modelos `:free` do OpenRouter que leem imagem.
- **Medido no Google, resolução média:** 671 tokens de entrada e de 64 a 484 de saída por print comum. Planilha de 44 linhas em Full HD: 2.896 de saída e 175 de 176 números certos. Um minuto de áudio são 1.920 tokens. Leitura de 1,5 a 32 s, conforme a fila do Google.
- **Mais chaves:** no Gemini o limite é por projeto, e não por chave. Capacidade a mais vem de outro serviço. O OpenRouter dá 50 pedidos grátis por dia, divididos com o texto.
- **Print:** com som do computador, usa a tela já compartilhada (`g.tela()`). Só com microfone, pede a tela uma vez e guarda até encerrar. **Janelinha de print** abre uma janelinha por cima dos programas (Document Picture-in-Picture, Chrome e Edge no computador).
- **Desligar a leitura:** Ajustes, "A IA lê os prints", por aparelho.
- **Gravar a tela:** seção abaixo. A tela só é gravada com essa opção ligada.

## Vídeo da tela, salvo no computador (30/12/2026)

- **Onde fica:** `assets/js/reunioes-video.js`. Só no computador, em Chrome e Edge. O vídeo não sobe para a nuvem nem vai para a IA. Apagar a reunião no app não apaga o arquivo.
- **Ligar:** "Gravar a tela também" antes de gravar (o aparelho lembra), ou a chave "Gravar tela" durante a gravação. Desligar e ligar de novo cria "parte 2".
- **Pasta:** o Chrome não deixa site nenhum usar a pasta Downloads em si, mas aceita uma subpasta (`kDontBlockChildren` em `chrome_file_system_access_permission_context.cc`). Por isso a pessoa mostra `Downloads/Gravações de reunião` uma vez em cada computador. Se escolher outra pasta, o app cria `Gravações de reunião` dentro dela. Sem pasta, desce como download comum, com "Gravação de reunião" no começo do nome, e a cópia do navegador fica por um dia.
- **Nome:** `2026-12-30 14h05 Assunto.mp4`.
- **Formato:** MP4 (H.264 e AAC), até 1920x1200, 5 quadros por segundo. Medido: 77 MB por hora com slides; o som responde por 43 MB, porque o navegador grava AAC a 96 kbps.
- **Janela que muda de tamanho:** o MP4 do navegador corrompe. A imagem passa antes por um quadro de tamanho fixo (`MediaStreamTrackProcessor` e `MediaStreamTrackGenerator`).
- **Queda:** os pedaços ficam em IndexedDB (`reunioes-video`), a cada 10 s. Na volta, o vídeo vai sozinho para a pasta. Perde até uns 10 s do fim.
- **Duração no Windows:** `arruma()` refaz o índice ao salvar, sem recomprimir. Sem isso o Windows mostra duração zero.
- **Teste:** `timeout` que mata o navegador de teste aparece como "Target crashed". Uma página vazia faz igual: não é defeito da página.

## Botões no aviso do Android (1.3.0, 30/12/2026)

- O aviso "Gravando a reunião" tem Pausar e Encerrar. Em pausa, mostra Continuar e o minuto em que parou. Encerrar pede um segundo toque no próprio aviso e desiste sozinho em 8 segundos.
- `Botao` (não exportado) recebe o toque, `Tela.controla` chama `window.reunioesControla('pausar' | 'continuar' | 'encerrar')` e a página faz tudo. A página devolve a situação por `AppReunioes.estado(emPausa, segundos)`, também quando a pausa é feita por ela.
- O aviso é redesenhado com `notify`, nunca com outro `startForeground`: com o app fechado, o Android 14 recusa.
- Encerrar com o app fechado deixa o aviso "Gravação salva neste aparelho". O texto e o resumo terminam quando o app é aberto.
- Não usa sessão de mídia de propósito: um toque no fone de ouvido pausaria a gravação sem querer.

## Ata, procedimento, avaliação e PDF (30/12/2026)

- **Arquivos:** `reunioes-documento.js` (regras, sem rede), `reunioes-grafico.js` (desenhos), `reunioes-pdf.js` (PDF feito no aparelho, sem serviço externo), `reunioes-documento-tela.js` (aba Documento e os dois botões fixos).
- **Nada some calado:** a conversa vai em partes de 3.200 letras. Cada linha vira item ou é pulada com registro. O código compara números, códigos, siglas, endereços e nomes com o que a IA anotou, pede uma segunda leitura do que faltou e mostra o resto em "Trechos para conferir".
- **Gráfico:** só com número escrito no item citado. Cascata precisa fechar a soma. Sem número, vira esquema.
- **Banco:** coluna `documentos` em `reunioes`, até 1,5 MB. As outras IAs leem pelo MCP em `documento`.
- **E-mail:** quem envia é sempre a pessoa. No computador, o PDF desce e o Outlook ou o Gmail abre com assunto e texto genéricos, sem nome nem título no endereço. No celular e no app 1.4.0, o PDF já vai anexado.
- **PDF em qualquer versão do app:** se o app instalado não sabe salvar, ou falha, o PDF sobe para o balde fechado `reunioes-pdf` e desce pelo navegador do celular, com link de 10 minutos e nome sem o assunto. A página apaga o arquivo depois. Nunca pedir para atualizar o app antes de baixar.
- **Automático:** Ajustes, Documento automático (opcional). Não é preciso para baixar o PDF. Desligado de fábrica, para não gastar a cota do dia.
- **Avaliação:** seis critérios, nota calculada no código pela média. Avaliações antigas, sem critério, continuam abrindo.

## Dicas em cards (30/12/2026)

- Um card por vez, altura fixa, Voltar e Avançar no mesmo lugar. Também com o dedo e com as setas do teclado. O texto encolhe para caber.

## Recomendação da semana e espaço (30/12/2026)

- `reunioes-melhoria.js`: regras sobre o uso deste aparelho, sem IA. Uma por semana; a recusada descansa 4 semanas.
- Áudio na nuvem por 25 dias, com teto de 800 MB. Quando enche, sai o mais antigo. O texto fica.

## Mais uma IA grátis: Cloudflare (opcional)

- Variáveis na Vercel, em Production: `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_AI_TOKEN` (token só com Workers AI, leitura). Sem elas, nada muda. Entra depois do Groq e antes do OpenRouter.
- Modelo `gemma-4-26b-a4b-it` com o raciocínio desligado. Medido em 31/12/2026 com 33 mil letras: 14 e 16 s. Com raciocínio passava de 24 s. O `glm-4.7-flash` levou 43 s e o `qwen3-30b-a3b-fp8` responde 410.
- Grátis: 10 mil unidades por dia, que viram às 21h. Um pedido longo desses gasta perto de 120, então cabem perto de 80 por dia.

## Medidor de uso das IAs grátis (30/12/2026)

- Ajustes, Uso das IAs grátis: quanto usou, quanto resta e quando renova. A conta é feita em `pede()` de `api/reuniao.js`, pelo endereço chamado, e vai para a tabela `reunioes_uso` depois da resposta. Só números, nunca texto. Apaga o que passa de 60 dias.
- OpenRouter e Tavily informam o saldo exato. O Groq informa a cada resposta. O Google não informa: vale a contagem deste app, com os limites do AI Studio em `LIM` (`reunioes-melhoria.js`). Se o Google recusar pelo limite do dia, o valor dele substitui o nosso.
- O dia do Google vira à meia-noite da Califórnia (5h em São Paulo, 4h no horário de verão de lá). Os outros viram à meia-noite UTC (21h).
- **Gemma 4** (`gemma-4-26b-a4b-it`): mesma chave do Google, 14.400 pedidos por dia, 16 mil tokens por minuto. Medido: 20 a 26 s por resposta e perto de metade falha. É o último da fila, só em pedido curto, e não entra na soma do medidor.
- Deepgram: pronto para ligar com `DEEPGRAM_API_KEY`. O áudio vai com `mip_opt_out`, para não treinar modelo.

## Várias gravações e ordem dos trechos (31/12/2026)

- `reunioes-varias.js`: "Selecionar" troca os links da lista por caixas. Com as marcadas dá para juntar, copiar os textos, mudar de pasta e apagar (pergunta antes).
- **Juntar cria uma gravação nova.** As originais ficam. A coluna `juntou` guarda de quais veio, em que segundo cada uma entra e quanto somar no número da parte (de 1000 em 1000), para a pessoa 1 de uma não virar a da outra.
- O áudio não é copiado: `acha()` toca o das originais. Se a original for apagada ou o prazo de 25 dias passar, a juntada fica só com o texto. Apagar a juntada nunca apaga áudio de outra.
- Os prints das notas ficam nas originais.
- **Organizar**, na aba Conversa: sobe, desce ou apaga um trecho, com Desfazer (20 passos, enquanto a tela estiver aberta). A hora de cada fala não muda. Só aparece na versão final do texto.

## AssemblyAI, última reserva da transcrição (31/12/2026)

- Entra depois de Google, Deepgram e Groq. Chave `ASSEMBLYAI_API_KEY` (ou `assemblyai`) na Vercel; a do Deepgram também vale como `deepgram`.
- Trabalha em fila: um pedido manda o áudio, outro abre a tarefa e os seguintes perguntam se ficou pronta. O áudio e o texto são apagados de lá no fim.
- **Fica por último de propósito:** no plano grátis não dá para recusar o uso do áudio na melhoria do modelo deles. O Deepgram aceita a recusa (`mip_opt_out`).
- Azure Speech ficou de fora: 5 horas por mês e pede cartão.

## Deepgram pelo servidor (31/12/2026)

- A chave criada no papel "Default" não emite passe temporário (precisa de "Member"). Nesse caso o áudio passa pela função do site, em pedaços de até 4,4 MB. O vocabulário vai no cabeçalho `X-Vocab`, porque o endereço fica em registros.

## Várias gravações de outro aplicativo (app 1.5.0, 31/12/2026)

- `reunioes-fila.js`. "Importar gravações" aceita vários arquivos, e o app Android aceita vários pelo Compartilhar (`SEND_MULTIPLE`, até 200). `AppReunioes.recebidos()` entrega nome, data e número; a página lê cada um em `/reunioes/_recebido?i=N`. O app antigo segue entregando um.
- Primeiro todos são copiados para o aparelho (IndexedDB `reunioes-fila`); depois viram texto, um por um. Fechar no meio não perde nada. Gravar tem prioridade: a fila espera.
- **Data da gravação:** a do nome, se tiver hora; senão a de dentro do m4a; senão a do arquivo. Mesma data e duração de outra reunião: não entra de novo.
- O áudio importado fica só no aparelho por 25 dias, no arquivo original (o aberto ocupa muito mais). Não sobe para a nuvem, para não tirar de lá as gravações novas.
- Limites: 400 MB por arquivo, 2 horas no celular e 5 horas no computador, por causa da memória. Se um arquivo fechar o app duas vezes, sai da fila com aviso.
