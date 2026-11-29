# 023 - Ligar e desligar o encaminhamento ao suporte

**Depende de:** fase-5/017-escalar-para-o-suporte
**Origem:** Ideia descrita na conversa: uma opção nas Configurações para ativar o atendimento pelo suporte; desligada, o chat se comporta apenas como assistente.

## Problema
O chat sempre encaminha para o suporte: mostra "Falar com o suporte" e o assistente é instruído a mandar o cliente para lá quando não sabe a resposta. Não há como usar o chat só como assistente. A tela Configurações é apenas de consulta e o app não guarda preferências.

## Objetivo
O cliente liga e desliga o encaminhamento ao suporte nas Configurações. Desligado, que é o padrão, o chat continua tirando dúvidas, sem oferecer o suporte.

## Critérios de aceite

### Opção nas Configurações
- [ ] CA1: a tela Configurações tem um interruptor "Encaminhar para o suporte", que o próprio cliente liga e desliga.
- [ ] CA2: sem preferência salva, inclusive em quem já usava o app, o interruptor começa desligado.
- [ ] CA3: a escolha continua valendo depois de fechar e abrir o app.
- [ ] CA4: se o arquivo de preferências estiver ilegível ou com valor inválido, o app abre normalmente, considera a opção desligada e registra o problema no log.
- [ ] CA5: se não for possível salvar, o cliente vê uma mensagem e o interruptor continua mostrando o valor que está de fato salvo.

### Chat com a opção desligada
- [ ] CA6: o chat continua respondendo às dúvidas, com as mesmas regras: não inventa menus, botões ou passos, não pede dados sigilosos e anexar nova captura continua funcionando.
- [ ] CA7: não aparecem o bloco "Falar com o suporte", o resumo para o suporte nem a pergunta "Isso resolveu?", mesmo quando o modelo indica que o caso precisa de atendimento.
- [ ] CA8: quando não sabe a resposta, o assistente diz que não sabe e informa que, para falar com um atendente, é preciso ligar "Encaminhar para o suporte" nas Configurações.
- [ ] CA9: quando o cliente pede para falar com uma pessoa, o assistente dá a mesma orientação do CA8.
- [ ] CA10: quando há risco de perda de dados ou de dinheiro, o assistente avisa do risco e dá a mesma orientação do CA8.
- [ ] CA11: ao atingir o limite de mensagens, o aviso não diz "Procure o suporte"; informa o limite e que a opção pode ser ligada nas Configurações.

### Chat com a opção ligada
- [ ] CA12: o comportamento é o atual: bloco "Falar com o suporte", destaque quando indicado, resumo para copiar, "Isso resolveu?" e o assistente orientando a procurar o suporte.

### Troca durante uma conversa
- [ ] CA13: ligar ou desligar com uma conversa aberta atualiza a janela de chat sem fechá-la e sem perder as mensagens; a mensagem seguinte já é respondida conforme a nova escolha.

### Qualidade
- [ ] CA14: na raiz, `npm run typecheck`, `npm run lint` e `npm run test` passam; em `server/`, `npm run typecheck` e `npm test` passam.

## Fora de escopo
- Integração com atendente, sistema de chamados, e-mail ou mensageria. Ligada, a opção libera o que já existe: o resumo que o cliente copia e envia.
- Outras preferências na tela Configurações.
- Controle da opção pela empresa (no serviço ou no `service.json`).
- Gravar a conversa.

## Plano técnico

### Contexto no código
- `src/renderer/main/Home.tsx`: componente `Settings`, hoje com o texto "Por enquanto, apenas para consulta."
- `src/shared/home.ts`: `HomeState`, `HomeApi` e os canais da tela inicial.
- `src/main/windows/home.ts`: monta o estado da tela inicial e registra os handlers.
- `src/main/ipc.ts` e `src/preload/index.ts`: IPC tipado; `registerHomeHandlers` valida o que vem do renderer.
- `src/main/analysis/config.ts`: `loadServiceConfig` é a referência para ler um JSON em `userData` tratando erro.
- `src/main/windows/preview.ts`: cria a conversa (`createChatHost`) e chama `requestChat`.
- `src/main/chat/conversation.ts`: monta o `ChatSnapshot`, com `needsSupport` e `full`.
- `src/main/chat/client.ts`: `requestChat` envia `{ analysis, messages }` a `v1/chat`.
- `src/shared/chat.ts`: `ChatSnapshot` e `ChatApi`.
- `src/renderer/preview/HelpView.tsx`: bloco de suporte, resumo, "Isso resolveu?" e aviso de limite. A conversa só é recarregada quando o painel é aberto.
- `server/src/chat.ts`: `chatRequestSchema` (`strictObject`) e o prompt `SYSTEM`, que manda orientar a falar com o suporte.
- Testes: `src/main/chat/chat.test.ts` e `server/src/chat.test.ts`.

### Passos
1. Criar `src/main/settings.ts` (novo), que lê e grava `settings.json` em `app.getPath('userData')`, com a opção desligada por padrão, e seus testes.
2. Expor a leitura e a gravação por IPC e criar o interruptor em `Settings`; ajustar o texto "apenas para consulta".
3. No serviço, aceitar em `chatRequestSchema` um campo booleano opcional (por exemplo `suporte`, ausente = desligado) e montar o prompt conforme o valor, mantendo as demais regras nos dois casos.
4. No app, ler a preferência a cada envio e passá-la em `requestChat`.
5. Incluir a opção no `ChatSnapshot` e, em `HelpView`, condicionar o bloco de suporte, o resumo, "Isso resolveu?" e o aviso de limite.
6. Avisar a janela de chat quando a preferência mudar, para ela atualizar o snapshot (a janela principal pode ser aberta a partir da janela de captura).
7. Atualizar o `CLAUDE.md` (a regra da Etapa 5 "diz isso e indica o suporte" passa a depender da opção) e `docs/manual-tests.md`.

O serviço precisa ser atualizado antes do app, ou junto: o esquema atual recusa pedidos com campos desconhecidos.

### Como testar
- CA1 a CA3: apagar `~/.config/printhelp/settings.json`, abrir o app, conferir que está desligado, ligar, reiniciar e conferir.
- CA4: teste unitário com JSON inválido e com valor que não é booleano.
- CA5: teste unitário com falha na gravação; conferir na tela que o interruptor não muda.
- CA6 e CA7: com a opção desligada, conversar, anexar uma captura e clicar em nada além do chat; conferir que não há elemento de suporte, também quando a resposta vem com `precisaSuporte: true`.
- CA8 a CA10: perguntar algo que depende do sistema da empresa, pedir para falar com uma pessoa e descrever um risco de perda de dados; ler as respostas. Em `server/src/chat.test.ts`, conferir o prompt enviado com a opção ligada e desligada.
- CA11: conferir o aviso ao chegar a 20 mensagens, com a opção desligada.
- CA12: ligar a opção e repetir as perguntas; gerar e copiar o resumo.
- CA13: com uma conversa aberta, abrir as Configurações, ligar, voltar e enviar outra mensagem; repetir desligando.
- CA14: rodar os comandos na raiz e em `server/`.

## Pontos em aberto
- Ligada, a opção não chama um atendente: só libera o resumo para copiar. A orientação "para falar com um atendente, ligue a opção" (CA8) pode criar essa expectativa. Confirmar o texto, ou definir o canal de atendimento em um card próprio.
- "Isso resolveu?" some com a opção desligada porque hoje só serve para destacar o suporte. Confirmar, em especial se essa resposta for usada em métricas no futuro.
- O `docs/roadmap.md` reserva os números 023 a 041 para fases ainda sem cards. Este card usa o 023; o roadmap precisa ser renumerado.
