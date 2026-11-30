# 020 - Chat e suporte no novo layout

**Depende de:** layout/018-base-visual, fase-5/016-janela-de-chat
**Origem:** Layout do Claude Design: https://claude.ai/artifact/A6BWyVaT2GtuaqwcVUPF8s (arquivos `project/*.dc.html`)

## Problema
O chat é uma coluna simples e não há como levar o caso ao suporte.

## Objetivo
O chat segue o layout, mostra o print e o que foi identificado e prepara o resumo para o suporte.

## Critérios de aceite
- [ ] CA1: o chat ocupa a própria janela da captura, com a imagem analisada e os itens identificados à esquerda e a conversa à direita
- [ ] CA2: as mensagens seguem o desenho, em balões
- [ ] CA3: há a caixa "Falar com o suporte", que copia um resumo conforme o card fase-5/017
- [ ] CA4: nada é enviado automaticamente ao suporte
- [ ] CA5: a imagem não é enviada pelo chat
- [ ] CA6: não aparecem fontes, passos numerados nem abertura de chamado, que ainda não existem
- [ ] CA7: `npm run typecheck`, `npm run lint` e `npm run test` passam

## Fora de escopo
- Base de conhecimento e citação de fontes.
- Integração com sistema de chamados.

## Decisões que valem para o redesenho
- Atalho continua Ctrl+Alt+P; o botão "Copiar" é mantido.
- Barra de título do sistema, não a desenhada.
- Tema claro ou escuro seguindo o sistema.
- Os avisos antes de enviar dados são mantidos, mesmo não aparecendo no desenho.

## Plano técnico

### Contexto no código
- `src/renderer/preview/HelpView.tsx` e `src/main/chat/`.
- Desenho: `project/Chat.dc.html`.

### Passos
1. Reorganizar o chat.
2. Implementar o resumo do card fase-5/017.

### Como testar
- CA1 a CA6: abrir o chat a partir de um print pixelado e conferir o que aparece e o que é enviado.
- CA7: rodar os três comandos.

## Pontos em aberto
- Como o cliente fala com o suporte hoje?
- "Isso resolveu?" só destaca a caixa de suporte; a resposta não é registrada (métricas são a etapa 7).
