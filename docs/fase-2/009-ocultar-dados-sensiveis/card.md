# 009 - Esconder dados sensíveis no print

**Depende de:** fase-2/008-marcar-com-formas
**Origem:** CLAUDE.md (Etapa 2: Anotação)

## Problema
O print costuma mostrar dados que o cliente não deve compartilhar, como senhas, documentos, valores ou nomes. Hoje a captura é salva e copiada exatamente como aparece na tela.

## Objetivo
O cliente marca regiões para pixelar fortemente antes de confirmar. O conteúdo escondido não chega ao arquivo salvo nem à área de transferência.

## Critérios de aceite
- [ ] CA1: a barra de ferramentas da prévia tem "Pixelar".
- [ ] CA2: arrastando sobre a imagem, a região é pixelada na própria prévia, em qualquer direção; um clique sem arrasto não cria região.
- [ ] CA3: texto de tamanho comum e títulos grandes ficam ilegíveis na região pixelada, inclusive em capturas de tela com alta resolução.
- [ ] CA4: uma região muito pequena (poucos pixels) também fica ilegível.
- [ ] CA5: o PNG salvo e a imagem copiada têm os pixels da região substituídos, sem camada separada que permita remover o efeito.
- [ ] CA6: o pixelado cobre também formas já desenhadas na região; marcações feitas depois ficam por cima.
- [ ] CA7: "Desfazer" e "Refazer marcação" funcionam com o pixelado, na mesma ordem das outras marcações.
- [ ] CA8: depois de "Confirmar" ou "Copiar", não resta no computador nenhum arquivo do app com a imagem sem o pixelado.
- [ ] CA9: se a imagem com o pixelado não puder ser gerada ou gravada, nada é salvo nem copiado e o cliente recebe mensagem em português.
- [ ] CA10: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Tarja preta.
- Detectar dados sensíveis automaticamente.
- Apagar capturas já salvas.

## Plano técnico

### Contexto no código
- `src/renderer/preview/Preview.tsx`: janela onde o cliente anota.
- `src/main/windows/preview.ts`: lê o PNG temporário e copia para a área de transferência.
- `src/main/storage.ts`: o original fica em `tmp/` até a confirmação; `clearTemporaryCaptures()` apaga essa pasta ao iniciar e ao encerrar o app.
- `src/main/capture/PortalProvider.ts`: apaga o arquivo entregue pelo portal depois de copiá-lo; se isso falhar, apenas registra um aviso.
- Barra de ferramentas, canvas e histórico de marcações são criados no card 008.

### Passos
1. Escrever a pixelização como função pura sobre os pixels da imagem (novo), com testes.
2. Calcular o tamanho do bloco a partir da imagem e da região, com um mínimo.
3. Incluir o pixelado no modelo de marcações e no histórico.
4. Garantir que a imagem final seja achatada antes de salvar e de copiar, sem caminho alternativo que use o original.
5. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1 e CA2: selecionar "Pixelar", arrastar em várias direções e clicar sem arrastar.
- CA3: pixelar textos pequenos e grandes em uma captura de tela inteira e tentar lê-los no arquivo salvo.
- CA4: pixelar uma região de poucos pixels sobre texto.
- CA5: teste unitário conferindo que cada bloco tem uma única cor; abrir o PNG salvo com zoom.
- CA6: desenhar uma forma, pixelar por cima e desenhar outra depois.
- CA7: usar desfazer e refazer.
- CA8: conferir `captures/`, `tmp/` e a pasta de imagens do sistema.
- CA9: teste unitário com falha de gravação.
- CA10: rodar os três comandos.

## Pontos em aberto
- Tamanho mínimo do bloco. Sugestão: 24 pixels da imagem, a validar com textos grandes.
- Pixelado pode ser parcialmente revertido em certos casos, como números curtos em fonte conhecida. Se os clientes forem esconder senhas ou documentos, vale reconsiderar a tarja preta.
- Antes da confirmação, o original existe em `tmp/`. Se o app for encerrado à força, ele só é apagado na próxima abertura; isso é aceitável?
