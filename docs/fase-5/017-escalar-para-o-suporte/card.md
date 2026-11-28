# 017 - Escalar para o suporte humano

**Depende de:** fase-5/016-janela-de-chat
**Origem:** CLAUDE.md (Etapa 5: Chat do cliente + escalar para o suporte humano)

## Problema
Quando o chat não resolve, o cliente precisa explicar tudo de novo para o atendimento.

## Objetivo
O cliente gera um resumo da conversa, pronto para enviar ao suporte.

## Critérios de aceite
- [ ] CA1: a janela de chat tem o botão "Falar com o suporte", disponível a qualquer momento.
- [ ] CA2: quando a resposta indica que o caso deve ir para o suporte, o botão é destacado.
- [ ] CA3: o resumo traz data, tela, erro com código, contexto, a conversa e o identificador da captura, quando ela foi salva.
- [ ] CA4: o cliente vê o resumo e pode revisar antes de copiar.
- [ ] CA5: "Copiar resumo" coloca o texto na área de transferência e confirma que copiou.
- [ ] CA6: nada é enviado automaticamente a ninguém.
- [ ] CA7: o resumo funciona sem conexão e depois de uma falha do chat.
- [ ] CA8: falha ao copiar mostra mensagem e mantém o texto selecionável.
- [ ] CA9: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Integração com sistema de chamados, e-mail ou mensageria.
- Anexar a imagem automaticamente.

## Plano técnico

### Contexto no código
- Janela de chat e conversa em memória, criadas no card 016.
- `src/main/windows/preview.ts`: usa `clipboard.write` com `ClipboardItem`; no Wayland, o app só escreve na área de transferência com uma janela em foco.
- `src/main/storage.ts`: `getCapture(id)` informa se a captura foi salva.

### Passos
1. Escrever a montagem do resumo como função pura (novo), com testes.
2. Criar a tela de revisão e o botão de copiar.
3. Usar a indicação de suporte devolvida pelo serviço para destacar o botão.
4. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1 e CA2: abrir o chat e fazer uma pergunta que o modelo não saiba responder.
- CA3: teste unitário do resumo, com e sem erro e captura salva.
- CA4 e CA5: revisar, copiar e colar em um editor.
- CA6: observar que não há envio.
- CA7: parar o serviço e gerar o resumo.
- CA8: teste unitário com falha na cópia.
- CA9: rodar os três comandos.

## Pontos em aberto
- Como o cliente fala com o suporte hoje (e-mail, WhatsApp, sistema de chamados)? Pode mudar o formato do resumo ou justificar um card de integração.
- O cliente deve poder editar o resumo antes de copiar?
- Se a captura não foi salva, o resumo deve orientar a anexar o print?
