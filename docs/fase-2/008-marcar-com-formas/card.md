# 008 - Marcar o print com setas, retângulos e círculos

**Depende de:** fase-1/002-captura-de-area-wayland
**Origem:** CLAUDE.md (Etapa 2: Anotação)

## Problema
O cliente captura a tela, mas não consegue apontar onde está a dúvida ou o erro. Quem recebe o print precisa adivinhar o que observar.

## Objetivo
Antes de confirmar, o cliente desenha setas, retângulos e círculos sobre o print, na própria janela de prévia. Anotar é opcional.

## Critérios de aceite
- [ ] CA1: a prévia tem uma barra com as ferramentas "Seta", "Retângulo" e "Círculo", e a ferramenta ativa fica destacada.
- [ ] CA2: arrastando sobre a imagem, o cliente vê a forma durante o arraste e ela permanece ao soltar; funciona nas quatro direções.
- [ ] CA3: arrastar para fora da imagem limita a forma à borda; um clique sem arrasto não cria forma.
- [ ] CA4: há poucas cores fixas para escolher, e a cor escolhida vale para as próximas formas.
- [ ] CA5: "Desfazer" (botão e Ctrl+Z) remove a última forma e "Refazer marcação" (botão e Ctrl+Shift+Z) a devolve; os botões ficam desabilitados quando não há o que fazer.
- [ ] CA6: "Confirmar" salva o PNG já com as formas, na mesma largura e altura da captura, mesmo com a janela menor que a imagem.
- [ ] CA7: "Copiar" coloca na área de transferência a mesma imagem marcada que foi salva.
- [ ] CA8: a posição das formas no PNG salvo corresponde à vista na prévia, inclusive depois de redimensionar a janela.
- [ ] CA9: sem nenhuma forma, o PNG salvo é idêntico ao capturado.
- [ ] CA10: "Cancelar" e "Refazer" descartam as marcações junto com a captura.
- [ ] CA11: nem o original sem marcações nem arquivo temporário permanecem após "Confirmar" ou "Copiar".
- [ ] CA12: falha ao gerar ou gravar a imagem marcada mostra mensagem em português e não salva a imagem sem marcações no lugar.
- [ ] CA13: `CaptureResult` e `CaptureMetadata` continuam com os mesmos campos.
- [ ] CA14: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Selecionar, mover, redimensionar ou apagar uma forma específica.
- Reeditar uma captura já salva.
- Escolha de espessura.
- Esconder dados sensíveis e escrever texto.

## Plano técnico

### Contexto no código
- `src/renderer/preview/Preview.tsx`: mostra a imagem em um `<img>`, tem os botões "Copiar", "Cancelar", "Refazer" e "Confirmar", e usa Esc para cancelar.
- `src/shared/preview.ts`: `PreviewApi.respond` envia só a ação e a opção de copiar; não há como devolver uma imagem.
- `src/main/ipc.ts`: `registerPreviewHandlers` valida a ação recebida do renderer.
- `src/main/windows/preview.ts`: copia para a área de transferência o PNG original, antes de fechar a janela (exigência do Wayland).
- `src/main/captureFlow.ts`: ao confirmar, chama `save` com a captura temporária.
- `src/main/storage.ts`: `saveCapture()` move o arquivo de `capture.path` para `captures/`.
- `src/main/capture/png.ts`: `readPngSize()` serve para validar a imagem recebida.

### Passos
1. Definir o modelo das marcações (lista de formas em coordenadas da imagem, não da tela) e o histórico de desfazer e refazer, em funções puras (novo) com testes.
2. Desenhar a imagem e as formas em um `canvas` na prévia (novo), convertendo as coordenadas do ponteiro para pixels da imagem.
3. Criar a barra de ferramentas e os atalhos.
4. Ao responder "confirm" com marcações, enviar ao processo principal o PNG achatado.
5. No processo principal, validar que é um PNG com as mesmas dimensões, sobrescrever o arquivo temporário antes de `saveCapture()` e copiar essa mesma imagem.
6. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1 e CA2: selecionar cada ferramenta e arrastar nas quatro direções.
- CA3: arrastar para fora da imagem e clicar sem arrastar.
- CA4: desenhar com cores diferentes.
- CA5: teste unitário do histórico e uso dos botões e atalhos.
- CA6: confirmar com a janela reduzida e conferir as dimensões do PNG.
- CA7: clicar em "Copiar", colar em um editor e comparar com o arquivo.
- CA8: desenhar nos quatro cantos, redimensionar a janela, desenhar de novo e abrir o PNG.
- CA9: confirmar sem desenhar e comparar o arquivo com o temporário original (teste unitário no processo principal).
- CA10: cancelar e refazer a captura com formas desenhadas.
- CA11: conferir `captures/` e `tmp/` em `~/.config/printhelp/`.
- CA12: teste unitário com imagem inválida, de tamanho diferente e erro de gravação.
- CA13: revisar `src/main/capture/types.ts` e abrir um JSON salvo.
- CA14: rodar os três comandos.

## Pontos em aberto
- Quais cores oferecer. Sugestão: vermelho (padrão), amarelo, verde e azul.
- "Cancelar" com marcações feitas deve pedir confirmação? Hoje o Esc fecha a prévia na hora.
- O botão "Refazer" (nova captura) e o refazer de marcação têm nomes parecidos; confirmar os rótulos.
- Os próximos estágios precisam saber, pelo JSON, que a imagem foi anotada?
