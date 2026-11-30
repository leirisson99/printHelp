# 004 - Capturar por atalho ou linha de comando

**Depende de:** 002-captura-de-area-wayland, 003-tela-e-janela-wayland
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
A captura só começa pelo menu da bandeja, o que é lento e pode fechar menus ou mensagens que o cliente queria fotografar. No Wayland, o atalho global pode ser recusado, então é preciso um caminho alternativo.

## Objetivo
O cliente dispara a captura por atalho de teclado ou pelo argumento `--capture`, que pode ser associado a um atalho personalizado do GNOME.

## Critérios de aceite
- [ ] CA1: com o atalho registrado, Ctrl+Alt+P inicia a captura de área.
- [ ] CA2: se o registro do atalho falhar ou for negado, o log informa claramente a falha e o app continua funcionando pela bandeja e pelo `--capture`.
- [ ] CA3: com o app em execução, `--capture=area`, `--capture=screen` e `--capture=window` iniciam o modo correspondente na instância existente, e a segunda instância encerra.
- [ ] CA4: `--capture` sem valor inicia a captura de área.
- [ ] CA5: com o app fechado, abrir com `--capture` inicia o app na bandeja e já dispara a captura.
- [ ] CA6: um valor desconhecido (por exemplo, `--capture=abc`) não dispara captura e é registrado no log.
- [ ] CA7: o atalho é liberado quando o app é encerrado.
- [ ] CA8: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Tela para o usuário trocar o atalho.
- Criar automaticamente o atalho personalizado no GNOME.

## Plano técnico

### Contexto no código
- `src/main/index.ts`: já deve ter `requestSingleInstanceLock()` e o evento `second-instance` (card 001).
- `src/main/capture/index.ts` (criado no card 002): ponto de entrada da captura.

### Passos
1. Criar `src/main/shortcuts.ts` (novo): uma função pura que interpreta o argumento, com testes, e o registro com `globalShortcut.register()`.
2. Tratar o argumento na primeira instância (`process.argv`) e em `second-instance`.
3. Verificar se a versão do Electron instalada exige habilitar o portal de atalhos globais no Wayland.
4. Liberar o atalho em `will-quit`.
5. Documentar em `docs/manual-tests.md` como criar o atalho personalizado (Configurações → Teclado → Atalhos personalizados).

### Como testar
- CA1: aceitar o pedido de confirmação do GNOME e pressionar Ctrl+Alt+P.
- CA2: negar o pedido (ou simular a falha em teste unitário) e conferir o log.
- CA3: em desenvolvimento, iniciar uma segunda instância passando cada argumento; a forma exata do comando com `electron-vite` está a definir.
- CA4: repetir com `--capture` sem valor.
- CA5: fechar o app e iniciar com o argumento.
- CA6: teste unitário da interpretação do argumento e conferência do log.
- CA7: encerrar o app e conferir que o atalho não faz mais nada.
- CA8: rodar os três comandos.

## Pontos em aberto
- O comando `printhelp --capture=area` só existe no app instalado; em desenvolvimento a chamada é diferente.
- Atalhos para janela e tela inteira não foram definidos. O critério da Etapa 1 "Windows: área, janela e tela inteira funcionando pelo atalho" exige decidir se haverá um atalho para cada modo.
