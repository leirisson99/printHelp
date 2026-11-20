# 006 - Capturar área no Windows/X11

**Depende de:** 005-tela-e-janela-windows-x11
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
No Windows e no X11 não há seleção de área, que é o modo principal. Não existe ferramenta do sistema integrada como no GNOME, e a escala de tela costuma causar recortes deslocados.

## Objetivo
O cliente arrasta sobre a tela congelada para escolher a região, e o recorte sai exatamente onde foi desenhado.

## Critérios de aceite
- [ ] CA1: ao pedir a captura de área, cada monitor mostra uma imagem congelada da própria tela, sem borda e por cima das outras janelas.
- [ ] CA2: o usuário arrasta para selecionar e vê o retângulo durante o arraste, em qualquer direção.
- [ ] CA3: o recorte corresponde à área desenhada em escala de 100%, 125% e 150%.
- [ ] CA4: o recorte é correto nos dois monitores, inclusive com escalas diferentes.
- [ ] CA5: Esc fecha todos os overlays sem criar arquivo e sem mostrar erro.
- [ ] CA6: um clique sem arrasto (área vazia) não gera captura.
- [ ] CA7: após a seleção, todos os overlays fecham e abre a prévia; o JSON traz `mode: 'area'`, dimensões do recorte, `scaleFactor` e `displayId`.
- [ ] CA8: nenhuma janela do PrintHelp aparece na imagem.
- [ ] CA9: do atalho até a seleção estar disponível e do fim da seleção até a prévia, o app responde em menos de 1 s.
- [ ] CA10: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Seleção que atravessa dois monitores.
- Anotação ou desfoque no overlay.

## Plano técnico

### Contexto no código
- `src/main/capture/DesktopCapturerProvider.ts` (criado no card 005): falta `captureArea()`.
- `src/preload/index.ts`: API exposta ao overlay.
- `electron.vite.config.ts`: precisa da nova entrada do renderer.

### Passos
1. Criar `src/main/capture/crop.ts` (novo): converte o retângulo para pixels físicos multiplicando por `scaleFactor`, com testes unitários de arredondamento e limites.
2. Capturar as telas antes de abrir os overlays.
3. Criar `src/main/windows/overlay.ts` e `src/renderer/overlay/` (novos): uma janela por monitor, com `sandbox: true`; o renderer apenas exibe e devolve as coordenadas.
4. Recortar com `nativeImage.crop()` no processo principal.
5. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1: pedir a captura com um e com dois monitores.
- CA2: arrastar nas quatro direções.
- CA3: teste unitário de `crop.ts` e teste manual no Windows com um alvo de bordas bem definidas em cada escala.
- CA4: repetir em cada monitor com escalas diferentes.
- CA5: pressionar Esc em cada monitor e conferir `captures/`.
- CA6: clicar sem arrastar.
- CA7: confirmar a prévia e abrir o JSON.
- CA8: inspecionar a imagem salva.
- CA9: registrar no log os tempos de cada etapa no Windows.
- CA10: rodar os três comandos.

## Pontos em aberto
- O `CLAUDE.md` mede "do atalho até a pré-visualização em menos de 1 s". Como há o tempo de seleção do usuário no meio, confirmar se a medição do CA9 é a esperada.
- No clique sem arrasto, o overlay deve continuar aberto (sugestão) ou cancelar?
