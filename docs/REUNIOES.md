# Reuniões: como funciona e por quê

Página privada `/reunioes/`, com o login da Central. Feita em 27/12/2026.

## Caminho do áudio

1. O navegador grava e guarda no aparelho (IndexedDB) em pedaços de 5 segundos. Fechar a página ou perder a internet não perde a gravação: ao abrir de novo, ela é transcrita sozinha.
2. A cada 13 minutos começa uma parte nova, transcrita enquanto a reunião segue. O serviço só separa quem fala em até 15 minutos por parte.
3. O navegador manda o áudio direto ao serviço, com endereço ou token de uso curto dado por `api/reuniao.js`. Áudio nunca passa pela Vercel nem pelo Supabase.
4. Só o texto vai para a tabela `reunioes`. O áudio some do aparelho 7 dias depois de transcrito; sem transcrição, nunca é apagado sozinho.

## Dois tipos de conversa

| | Pessoal ou estudo | Trabalho ou reservada |
|---|---|---|
| Transcrição | `gemini-transcribe-1`, grátis | Deepgram `nova-3`, crédito inicial |
| Ao vivo | Sim | Não |
| Resumo | `gemini-3.5-flash-lite` | `z-ai/glm-5.3:free` no OpenRouter, só em servidor que não guarda |
| O serviço pode usar o conteúdo? | **Sim**, nos termos do plano grátis do Google | Não, com `mip_opt_out` e `zdr` |

O tipo é lido do banco e não pode ser trocado depois. O servidor recusa mandar uma reservada ao Google, mesmo se a tela pedir.

## Ligar a reservada

Criar a conta no Deepgram, gerar uma chave e pôr em `DEEPGRAM_API_KEY` nas variáveis da Vercel. O caminho foi testado com serviço simulado; **falta testar com chave real**.

## Ligar uma IA (MCP)

Em "Ligar às suas IAs", criar a chave e usar o endereço `/api/mcp` com `Authorization: Bearer`. São três ferramentas, todas só de leitura: `listar_reunioes`, `ler_reuniao` e `buscar_reunioes`. "Cortar acesso" vale na hora.

## Limites conhecidos

- No iPhone, a gravação pode parar se a tela bloquear ou se trocar de app. A página tenta manter a tela acesa. Para reunião longa, gravar no app Gravador e usar "Importar um áudio".
- Som do computador (Meet, Teams, Zoom) só no Chrome ou Edge de computador. Celular não deixa gravar a ligação.
- Em gravação com mais de uma parte, a mesma pessoa pode aparecer como duas até o resumo ou você dar o nome.
- A transcrição erra nome e sigla. A lista "Nomes e siglas" ajuda, e dá para corrigir tocando no texto.

## Testes

`node tests/reunioes.mjs`, que também roda dentro do `checar_codigo.mjs`.
