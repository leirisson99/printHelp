# 026 - Assistir ao trecho do YouTube no chat

**Depende de:** fase-5/025-videos-e-faq-na-resposta
**Origem:** Ideia descrita na conversa: o cliente assistir no próprio chat ao vídeo do YouTube, no momento que responde à pergunta.

## Problema
Os trechos de vídeo da resposta abrem no navegador do sistema. O cliente sai do chat para assistir.

## Objetivo
O cliente assiste ao trecho dentro da resposta, já no instante certo.

## Critérios de aceite
- [ ] CA1: cada trecho da resposta mostra o player do YouTube na própria resposta, posicionado no instante do trecho, sem precisar clicar para ele aparecer.
- [ ] CA2: nenhum vídeo começa a tocar sozinho.
- [ ] CA3: os players só carregam quando se aproximam da área visível.
- [ ] CA4: voltar ao editor, trocar de aba ou adicionar uma captura interrompe a reprodução.
- [ ] CA5: o app monta o endereço do player a partir do identificador validado do vídeo e do instante; um endereço sem identificador válido não ganha player.
- [ ] CA6: um link "Abrir no navegador" fica disponível no player, para vídeos que não permitem incorporação.
- [ ] CA7: o player avisa que o vídeo vem do YouTube, que recebe dados de quem assiste.
- [ ] CA8: a janela só incorpora páginas de `www.youtube-nocookie.com`, e a página incorporada não tem acesso às funções do app, não abre janelas e não recebe permissões.
- [ ] CA9: `npm run typecheck`, `npm run lint`, `npm run test` e `npm run build` passam.

## Fora de escopo
- Tocar o arquivo de vídeo servido pela API própria.
- Impedir dois vídeos tocando ao mesmo tempo.
- Tela cheia.
- Transformar o `momento_start` dos passos em link.

## Plano técnico

### Contexto no código
- `src/renderer/preview/HelpView.tsx`: componente `Message`, com a lista de trechos; a conversa fica montada e escondida ao voltar ao editor.
- `src/renderer/preview/index.html`: a política de conteúdo não permite `iframe` externo.
- `src/main/videoLink.ts`: `videoUrl` valida os endereços do YouTube.
- `src/main/windows/preview.ts`: recusa novas janelas e navegação.
- `src/shared/chat.ts`: `ChatMoment`.

### Passos
1. Testar um vídeo incorporado em uma janela do Electron. O YouTube pode recusar a reprodução (erro 153) quando a página vem de `file://` e o pedido não tem `Referer`.
2. Derivar o identificador do vídeo no processo principal e montar o endereço do player.
3. Mostrar o player em `HelpView` e liberar o domínio na política de conteúdo.
4. Ajustar o pedido ao YouTube, se o passo 1 mostrar que é preciso, e negar permissões.
5. Atualizar `docs/manual-tests.md` e o `CLAUDE.md`.

### Como testar
Os testes manuais precisam da API rodando e de internet.

- CA1, CA2 e CA6: perguntar algo que devolva vídeo, tocar e abrir no navegador.
- CA3: com uma resposta longa, conferir os pedidos de rede ao rolar.
- CA4: voltar ao editor e trocar de aba com o vídeo tocando.
- CA5: teste unitário com formatos de endereço válidos e inválidos.
- CA7 e CA8: conferir o aviso, a política de conteúdo e `window.api` dentro do player.
- CA9: rodar os quatro comandos.

## Pontos em aberto
- Vídeos sem permissão de incorporação só funcionam no navegador.
