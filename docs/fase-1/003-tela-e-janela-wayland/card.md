# 003 - Capturar tela inteira e janela no Wayland

**Depende de:** 002-captura-de-area-wayland
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
No Ubuntu Wayland só existe a captura de área. Falta capturar a tela inteira ou uma janela.

## Objetivo
O cliente pode capturar área, janela ou tela inteira pela bandeja, com o mesmo fluxo de prévia e salvamento.

## Critérios de aceite
- [ ] CA1: o menu da bandeja tem "Capturar tela inteira", que captura sem pedir seleção de região.
- [ ] CA2: no Wayland, a janela é capturada pelo item "Capturar área ou janela", escolhendo-a na interface do GNOME; não há item separado de janela, pois abriria a mesma interface.
- [ ] CA3: os dois modos passam pela prévia ("Confirmar", "Refazer", "Cancelar", "Copiar") e só gravam em `captures/` com "Confirmar" ou "Copiar".
- [ ] CA4: "Refazer" repete o mesmo modo da captura atual.
- [ ] CA5: o JSON traz `mode: 'screen'` na tela inteira e `mode: 'area'` em "Capturar área ou janela", com `windowTitle` e `processName` iguais a `null`.
- [ ] CA6: se o usuário cancelar a interface do GNOME ou negar a permissão, nenhum arquivo é criado e o app continua rodando.
- [ ] CA7: nenhuma janela do PrintHelp aparece na captura.
- [ ] CA8: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Detectar automaticamente a janela ativa no Wayland (indisponível).
- Windows e X11.

## Plano técnico

### Contexto no código
- `src/main/capture/PortalProvider.ts` (criado no card 002): hoje implementa só a captura de área.
- `src/main/tray.ts` (criado no card 001): menu da bandeja.
- `src/main/windows/preview.ts` (criado no card 002): fluxo de prévia a reaproveitar.

### Passos
1. Implementar `captureScreen()` com `interactive: false`.
2. Implementar `captureWindow()` com `interactive: true`.
3. Ajustar os itens do menu conforme o ambiente e garantir que o modo acompanhe o "Refazer".
4. Cobrir com testes unitários as opções enviadas ao portal por cada modo.
5. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1: clicar em "Capturar tela inteira"; a prévia mostra a tela toda.
- CA2: clicar em "Capturar área ou janela" e escolher uma janela na interface do GNOME.
- CA3: para cada modo, conferir `captures/` antes e depois de confirmar e depois de cancelar.
- CA4: em cada modo, usar "Refazer".
- CA5: abrir os JSONs salvos.
- CA6: cancelar a interface do GNOME e, se aparecer, negar o pedido de permissão.
- CA7: capturar a tela inteira logo após usar "Refazer".
- CA8: rodar os três comandos.

## Pontos em aberto
- O portal não informa o que foi escolhido na interface do GNOME: uma janela capturada por ela fica registrada como `area`. `captureWindow()` continua no provider, abrindo a mesma interface, para uso por `--capture=window`.
- Com dois monitores, confirmar se a captura de tela inteira pelo portal junta os dois em uma só imagem e se isso é aceitável.
