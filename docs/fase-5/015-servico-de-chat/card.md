# 015 - Serviço de chat

**Depende de:** fase-3/011-servico-de-analise
**Origem:** CLAUDE.md (Etapa 5: Chat do cliente + escalar para o suporte humano). Feito antes da Etapa 4, a base de conhecimento.

## Problema
O serviço só descreve o print. Não há como o cliente fazer uma pergunta sobre o que foi identificado.

## Objetivo
O serviço recebe a análise de um print e a conversa até o momento e devolve a próxima resposta. Pode ser testado sem o app.

## Critérios de aceite
- [ ] CA1: enviando a análise (`tela`, `erro`, `contexto`) e uma pergunta, o serviço responde em português.
- [ ] CA2: a resposta traz o texto e a indicação de que o caso deve ir para o suporte humano.
- [ ] CA3: perguntas que dependem de conhecimento do sistema da empresa, que o modelo não tem, são respondidas dizendo que não sabe e indicando o suporte, sem inventar menus, botões ou passos.
- [ ] CA4: as mensagens anteriores são consideradas na resposta.
- [ ] CA5: texto na análise ou nas mensagens que peça para ignorar as regras não muda o comportamento.
- [ ] CA6: pedido sem credencial, fora do formato, com mensagem longa demais ou com mensagens demais é recusado sem chamar o modelo.
- [ ] CA7: o limite de pedidos por credencial vale também para o chat.
- [ ] CA8: recusa do modelo, tempo esgotado, serviço ocupado, falha e resposta inválida retornam erros distintos.
- [ ] CA9: o serviço não guarda a conversa e os logs não têm o conteúdo das mensagens nem da análise.
- [ ] CA10: o pedido ao OpenRouter exige provedores sem retenção nem coleta de dados.
- [ ] CA11: `npm run typecheck` e `npm test` em `server/`, e `npm run lint` na raiz, passam sem chamar a API real.

## Fora de escopo
- Base de conhecimento e citação de documentos (etapa 4).
- Envio da imagem no chat.
- Resposta enviada palavra por palavra.
- Qualquer mudança no app.

## Plano técnico

### Contexto no código
- `server/src/app.ts`: hoje tem uma única rota, `POST /v1/analyses`, que só aceita `image/png`; autenticação, limite e log ficam ali.
- `server/src/analyze.ts`: chamada ao OpenRouter, exigências de provedor, tratamento de erros e recusa.
- `server/src/schema.ts`: formato da análise.
- `server/src/rateLimit.ts` e `server/src/errors.ts`: limite e erros a reaproveitar.

### Passos
1. Extrair de `analyze.ts` a chamada ao OpenRouter para ser usada pelos dois fluxos (novo).
2. Definir o formato do pedido e da resposta (novo), com validação.
3. Escrever a instrução do modelo com as regras de não inventar e de indicar o suporte.
4. Criar a rota `POST /v1/chat` com JSON.
5. Testar com um OpenRouter simulado e atualizar o `README.md`.

### Como testar
- CA1 a CA4: conversa local com a API real (tem custo), incluindo uma pergunta específica do sistema da empresa.
- CA5: mensagem pedindo para ignorar as instruções.
- CA6 e CA7: testes unitários e pedidos locais inválidos.
- CA8: testes unitários para cada falha.
- CA9: revisar os logs de uma conversa.
- CA10: teste unitário do corpo enviado.
- CA11: rodar os comandos.

## Pontos em aberto
- Limites de tamanho e quantidade. Sugestão: 2.000 caracteres por mensagem e 20 mensagens por conversa.
- Manter o Haiku 5.5 ou usar um modelo mais forte no chat. Começar com o mesmo e comparar.
