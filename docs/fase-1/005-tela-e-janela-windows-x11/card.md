# 005 - Capturar tela inteira e janela no Windows/X11

**Depende de:** 003-tela-e-janela-wayland
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
A captura só funciona no Ubuntu Wayland. Clientes em Windows, o outro alvo do produto, não conseguem capturar.

## Objetivo
No Windows (e no Linux X11), o cliente captura a tela inteira ou a janela ativa, com o mesmo fluxo de prévia e salvamento.

## Critérios de aceite
- [ ] CA1: no Windows e no X11 é usado o provider `desktop-capturer`; no Wayland continua o `portal`.
- [ ] CA2: "Capturar tela inteira" gera uma imagem na resolução física do monitor, inclusive em escala de 150%.
- [ ] CA3: "Capturar janela" captura a janela que estava ativa antes do pedido.
- [ ] CA4: o JSON traz `platform`, `sessionType`, `provider`, `scaleFactor`, `displayId` e, no modo janela, `windowTitle` e `processName`.
- [ ] CA5: sem janela ativa identificável, o usuário recebe uma mensagem em português, nada é gravado e o app continua rodando.
- [ ] CA6: nenhuma janela do PrintHelp aparece na captura.
- [ ] CA7: prévia, "Refazer", cópia opcional e gravação somente ao confirmar funcionam como no Wayland.
- [ ] CA8: o app continua iniciando no Windows sem carregar `dbus-next`.
- [ ] CA9: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Seleção de área no Windows e no X11.

## Plano técnico

### Contexto no código
- `src/main/capture/types.ts` e `src/main/capture/index.ts` (criados no card 002): interface e seleção do provider.
- `package.json`: ainda não tem `get-windows`.
- `electron-builder.yml`: usa `npmRebuild: false`, o que importa para módulos com binário nativo.

### Passos
1. Criar `src/main/capture/DesktopCapturerProvider.ts` (novo).
2. Tela: `desktopCapturer.getSources({ types: ['screen'], thumbnailSize })` com `display.size × display.scaleFactor`.
3. Janela: identificar a janela ativa com `get-windows` e obter a imagem correspondente; a forma de casar a janela com a fonte do `desktopCapturer` precisa ser verificada.
4. Esconder as janelas do próprio app antes de capturar.
5. Atualizar a seleção do provider, com testes unitários.
6. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1: teste unitário da seleção para `win32`, `linux` + `x11` e `linux` + `wayland`.
- CA2: no Windows em 100% e 150%, comparar as dimensões do PNG com a resolução do monitor.
- CA3: deixar uma janela em foco e pedir a captura pela bandeja.
- CA4: abrir o JSON salvo.
- CA5: teste unitário com `get-windows` sem resultado.
- CA6: capturar a tela inteira usando "Refazer".
- CA7: percorrer confirmar, cancelar, refazer e copiar.
- CA8: executar o app no Windows.
- CA9: rodar os três comandos.

## Pontos em aberto
- Clicar na bandeja tira o foco da janela que se quer capturar; é preciso validar como recuperar a janela ativa anterior.
- Em tela inteira com vários monitores, qual capturar: o do cursor, o principal ou todos?
- X11 não pode ser testado na máquina de desenvolvimento (só Wayland); definir onde será validado.
