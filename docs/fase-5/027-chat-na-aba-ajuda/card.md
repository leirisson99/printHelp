# 027 - Chat na aba Ajuda

**Depende de:** fase-5/026-tocar-video-do-youtube-no-chat
**Origem:** Ideia descrita na conversa: implementar um chat na aba "Ajuda" da janela principal.

## Problema
Para perguntar qualquer coisa ao assistente é preciso capturar a tela. A aba "Ajuda" só traz instruções.

## Objetivo
O cliente conversa com o assistente por texto, direto na aba "Ajuda".

## Critérios de aceite
- [ ] CA1: a aba "Ajuda" tem um chat; com a conversa vazia, mostra como pedir ajuda sobre uma tela e, no Wayland, a dica do atalho.
- [ ] CA2: com o endereço da API própria configurado, ela responde; sem endereço, responde o serviço atual, sem análise de print.
- [ ] CA3: antes do primeiro envio, a tela avisa para onde o texto vai; sem confirmação, nada é enviado. Se o destino mudar antes da primeira mensagem, o aviso volta.
- [ ] CA4: depois da primeira mensagem, o destino da conversa não muda; um endereço novo vale na próxima conversa.
- [ ] CA5: a conversa continua ao trocar de aba ou fechar e reabrir a janela principal, e acaba ao sair do app. Nada é gravado em disco.
- [ ] CA6: "Nova conversa" apaga a conversa atual.
- [ ] CA7: a resposta mostra o mesmo que no chat da captura: passos, vídeos tocando ali, FAQ e perguntas relacionadas. Trocar de aba interrompe o vídeo.
- [ ] CA8: com "Encaminhar para o suporte" ligado, há "Isso resolveu?", o bloco do suporte e o resumo, sem pedir para anexar print.
- [ ] CA9: um botão inicia uma captura de área, sem anexá-la a essa conversa.
- [ ] CA10: erro no envio mostra mensagem e mantém o texto no campo; os limites de tamanho e de mensagens continuam.
- [ ] CA11: o serviço aceita o chat sem análise e, nesse caso, o assistente não afirma ter visto uma tela; o chat da captura não muda.
- [ ] CA12: na raiz, `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build` passam; em `server/`, `npm run typecheck` e `npm test` passam.

## Fora de escopo
- Enviar imagem ou captura para essa conversa.
- Gravar o histórico ou ter várias conversas.
- Resposta aparecendo aos poucos.

## Plano técnico

### Contexto no código
- `src/renderer/main/Home.tsx`: componente `Help`, hoje só com instruções.
- `src/renderer/preview/HelpView.tsx` e `preview.css`: chat da captura, com a mensagem e o bloco de suporte a compartilhar.
- `src/main/chat/conversation.ts`, `client.ts`, `apiHost.ts`, `summary.ts`: conversa, que hoje supõe um print.
- `src/main/windows/home.ts` e `src/main/index.ts`: janela principal.
- `server/src/chat.ts`: `chatRequestSchema` exige `analysis`.

### Passos
1. No serviço, tornar `analysis` opcional e ajustar o prompt. Publicar o serviço antes do app.
2. Criar a conversa sem print, mantida no processo principal.
3. Mover a mensagem, o bloco de suporte e os estilos do chat para `src/renderer/shared`.
4. Criar o chat da aba "Ajuda" e liberar o player de vídeo na janela principal.
5. Atualizar o `CLAUDE.md` e `docs/manual-tests.md`.

### Como testar
- CA1, CA5, CA6 e CA9: usar a aba, trocar de aba, fechar a janela, reabrir e capturar.
- CA2 a CA4: testes unitários e uso com e sem endereço, mudando-o antes e depois da primeira mensagem.
- CA7 e CA8: perguntar algo que devolva vídeo, com o suporte ligado e desligado.
- CA10: teste unitário e API desligada.
- CA11: testes em `server/` e do cliente.
- CA12: rodar os comandos.
