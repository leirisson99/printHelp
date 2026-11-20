# 002 - Capturar área no Ubuntu Wayland

**Depende de:** 001-app-na-bandeja
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
O cliente não consegue capturar o trecho da tela onde está a dúvida ou o erro. É o modo principal do PrintHelp.

## Objetivo
No Ubuntu com Wayland, o cliente escolhe "Capturar área ou janela" na bandeja, seleciona a região com a ferramenta do GNOME, confere a prévia e salva a captura.

## Critérios de aceite
- [ ] CA1: o menu da bandeja tem "Capturar área ou janela", que abre a seleção nativa do GNOME.
- [ ] CA2: após a seleção, abre uma prévia com a imagem e os botões "Confirmar", "Refazer" e "Cancelar".
- [ ] CA3: "Confirmar" salva um PNG e um JSON em `app.getPath('userData')/captures/`; antes disso, nada é gravado nessa pasta.
- [ ] CA4: "Cancelar" (ou fechar a prévia) descarta a captura sem deixar arquivo em `captures/` nem arquivo temporário do app.
- [ ] CA5: "Refazer" descarta a captura atual e abre uma nova seleção.
- [ ] CA6: a prévia tem o botão "Copiar", que copia a imagem para a área de transferência, salva a captura e fecha a prévia; "Confirmar" salva sem alterar a área de transferência.
- [ ] CA7: cancelar a seleção do GNOME não mostra erro, não abre prévia e não cria arquivo.
- [ ] CA8: falha do portal (resposta 2 ou portal indisponível) é registrada no log, informada ao usuário em português, e o app continua rodando.
- [ ] CA9: o JSON segue `CaptureMetadata`, com `mode: 'area'`, `platform: 'linux'`, `sessionType: 'wayland'`, `provider: 'portal'`, largura e altura reais do PNG e `scaleFactor`, `displayId`, `windowTitle` e `processName` iguais a `null`.
- [ ] CA10: `getCapture(id)` devolve o `CaptureResult` de uma captura salva, e `listCaptures()` a inclui.
- [ ] CA11: nenhuma janela do PrintHelp aparece na imagem capturada.
- [ ] CA12: nada da imagem ou dos metadados é enviado pela rede.
- [ ] CA13: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Captura de tela inteira e de janela.
- Atalho global e argumento `--capture`.
- Anotação, desfoque e envio ao backend.

## Plano técnico

### Contexto no código
- `src/main/index.ts`: ciclo de vida do app.
- `src/preload/index.ts`: onde expor a API da prévia via `contextBridge`.
- `src/renderer/`: hoje tem uma única entrada (`index.html`); a prévia precisa da sua.
- `electron.vite.config.ts`: configuração das entradas do renderer.
- `src/main/tray.ts` (criado no card 001): onde entra o item de menu.

### Passos
1. `src/main/capture/types.ts` (novo): `CaptureProvider`, `CaptureResult` e `CaptureMetadata`, exatamente como definidos no `CLAUDE.md`.
2. `src/main/storage.ts` (novo): `saveCapture()`, `listCaptures()` e `getCapture(id)`, com testes unitários.
3. `src/main/capture/PortalProvider.ts` (novo): usar `dbus-next` com importação dinâmica, chamar `org.freedesktop.portal.Screenshot.Screenshot` com `interactive: true` e `handle_token`, e tratar o sinal `Response` (0 sucesso, 1 cancelado, 2 erro). Assinar o sinal antes da chamada, para não perder a resposta.
4. `src/main/capture/index.ts` (novo): escolher o provider pela plataforma e por `XDG_SESSION_TYPE`.
5. O provider grava o PNG em uma pasta temporária do app e devolve o `CaptureResult` apontando para ela. Ao confirmar, `saveCapture()` move o arquivo para `captures/`, grava o JSON e devolve o `CaptureResult` com o caminho final.
6. `src/main/windows/preview.ts`, `src/renderer/preview/` e `src/main/ipc.ts` (novos): janela de prévia com IPC tipado.
7. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1: clicar em "Capturar área ou janela"; a interface de captura do GNOME aparece.
- CA2: selecionar uma região; a prévia mostra a imagem e os três botões.
- CA3: conferir `captures/` antes e depois de "Confirmar".
- CA4: cancelar pela prévia e fechando a janela; conferir `captures/` e a pasta temporária.
- CA5: clicar em "Refazer", selecionar outra região e conferir que a prévia mostra a nova.
- CA6: clicar em "Copiar", colar em um editor de imagem e conferir `captures/`; repetir com "Confirmar" e conferir que a área de transferência não mudou.
- CA7: pressionar Esc na seleção do GNOME.
- CA8: teste unitário com o portal simulado devolvendo resposta 2 e falha de conexão.
- CA9: abrir o JSON salvo e comparar com as dimensões do PNG.
- CA10: teste unitário de `storage` (salvar, listar, buscar por id e buscar id inexistente).
- CA11: usar "Refazer" com a prévia aberta e conferir a nova imagem.
- CA12: revisar o código: não há chamada de rede.
- CA13: rodar os três comandos.

## Pontos em aberto
- A seleção interativa do GNOME também permite escolher tela ou janela, e o portal não informa a escolha. A captura seria registrada como `area` mesmo assim.
- O GNOME pode guardar uma cópia própria do print (por exemplo, na pasta de imagens). O app deve apagar o arquivo entregue pelo portal depois de copiá-lo, ou deixá-lo?
- O que fazer se uma nova captura for pedida com a prévia já aberta.
- O `CLAUDE.md` diz para copiar o arquivo do portal para `captures/`. Como a gravação só acontece ao confirmar, este card usa antes uma pasta temporária.
