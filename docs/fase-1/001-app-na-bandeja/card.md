# 001 - App em segundo plano na bandeja

**Depende de:** nenhum
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
O projeto é apenas o template do `electron-vite`: abre uma janela de demonstração e encerra quando ela é fechada. O PrintHelp precisa ficar disponível em segundo plano para o cliente capturar a tela a qualquer momento. O template também contraria as regras de segurança do projeto e traz atualização automática, que faria chamadas de rede.

## Objetivo
O app roda em segundo plano na bandeja do sistema, com uma única instância, sobre uma base segura e testável para os próximos cards.

## Critérios de aceite
- [ ] CA1: ao iniciar, o ícone do PrintHelp aparece na bandeja. A janela principal abre, exceto quando o app é iniciado com `--capture` (alterado pelo card layout/021).
- [ ] CA2: o menu da bandeja tem a opção "Sair", que encerra o processo.
- [ ] CA3: fechar qualquer janela do app não encerra o processo.
- [ ] CA4: abrir o app com ele já em execução não cria um segundo processo nem um segundo ícone; a segunda instância encerra sozinha.
- [ ] CA5: toda janela criada pelo app usa `contextIsolation: true`, `nodeIntegration: false` e `sandbox: true`.
- [ ] CA6: o app não faz verificação de atualização nem outra chamada de rede própria.
- [ ] CA7: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Qualquer captura de tela.
- Configuração dos instaladores.
- Iniciar o app junto com o sistema.

## Plano técnico

### Contexto no código
- `src/main/index.ts`: cria a janela de demonstração com `sandbox: false`, tem o IPC de teste `ping` e encerra o app em `window-all-closed`.
- `src/preload/index.ts` e `src/preload/index.d.ts`: expõem `electronAPI` inteiro e um objeto `api` vazio.
- `src/renderer/src/App.tsx` e `src/renderer/src/components/Versions.tsx`: tela de demonstração do template.
- `package.json`: depende de `electron-updater`; não tem Vitest nem script `test`.
- `dev-app-update.yml`: configuração de atualização automática do template.
- `resources/icon.png`: ícone disponível para a bandeja.

### Passos
1. Criar `src/main/tray.ts` (novo) com o `Tray` e o menu.
2. Ajustar `src/main/index.ts`: `app.requestSingleInstanceLock()`, tratar `second-instance`, não encerrar em `window-all-closed`, não abrir janela no início e remover o `ping`.
3. Reduzir o preload a uma API própria via `contextBridge`, sem expor `electronAPI`. Com `sandbox: true`, o preload não pode carregar módulos do `node_modules` em tempo de execução.
4. Remover a tela de demonstração do renderer.
5. Remover `electron-updater` e `dev-app-update.yml`.
6. Adicionar o Vitest e o script `test`, com ao menos um teste unitário.
7. Registrar o roteiro manual em `docs/manual-tests.md` (novo).

### Como testar
- CA1: `npm run dev`; conferir que só aparece o ícone na bandeja.
- CA2: escolher "Sair" no menu e conferir que o processo terminou.
- CA3: abrir e fechar uma janela (por exemplo, uma janela temporária de teste); o ícone permanece.
- CA4: com o app aberto, iniciar outra instância; continua existindo um só ícone e o segundo processo termina.
- CA5: revisar as opções de `webPreferences` no código.
- CA6: conferir que não há importação de `electron-updater` nem URL de atualização usada em tempo de execução.
- CA7: rodar os três comandos; todos terminam sem erro.

## Pontos em aberto
- No GNOME, o ícone da bandeja depende de suporte a AppIndicator. O Ubuntu traz a extensão, mas é preciso confirmar na máquina de desenvolvimento.
