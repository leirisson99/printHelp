# 007 - Gerar instaladores para Linux e Windows

**Depende de:** 004-atalho-e-argumento-cli, 006-captura-de-area-windows-x11
**Origem:** CLAUDE.md (Etapa 1: Captura de tela)

## Problema
O app só roda em ambiente de desenvolvimento. A configuração de empacotamento é a do template, com alvos e URLs de exemplo que não servem ao projeto.

## Objetivo
Gerar instaladores para Ubuntu e Windows e validar neles todos os critérios da Etapa 1.

## Critérios de aceite
- [ ] CA1: `npm run dist:linux` gera um AppImage e um `.deb`, sem pacote snap.
- [ ] CA2: `npm run dist:win` gera um instalador NSIS.
- [ ] CA3: instalado pelo `.deb`, o comando `printhelp --capture=area` funciona, com o app aberto ou fechado.
- [ ] CA4: no app instalado em Ubuntu Wayland e no Windows, o ícone aparece na bandeja e a captura funciona.
- [ ] CA5: os pacotes não têm URL de atualização de exemplo.
- [ ] CA6: `docs/manual-tests.md` cobre todos os critérios de aceite da Etapa 1 do `CLAUDE.md`, com o resultado registrado para Ubuntu Wayland e Windows.
- [ ] CA7: o `README.md` descreve o PrintHelp, os comandos e como criar o atalho personalizado no GNOME.
- [ ] CA8: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Assinatura de código, publicação e atualização automática.
- macOS.

## Plano técnico

### Contexto no código
- `electron-builder.yml`: inclui o alvo `snap`, seção `mac`, `publish` com URL de exemplo, `appId: com.electron.app` e `maintainer: electronjs.org`.
- `package.json`: tem `build:win`, `build:linux` e `build:mac`, mas não `dist:linux` nem `dist:win`; `author` e `homepage` são os do template. Os scripts de Linux e macOS não rodam o `typecheck`.
- `src/main/index.ts`: define `setAppUserModelId('com.electron')`.
- `README.md`: texto do template.

### Passos
1. Limpar o `electron-builder.yml` e definir os alvos.
2. Criar os scripts `dist:linux` e `dist:win`.
3. Alinhar `appId` no empacotamento e no processo principal.
4. Garantir que o `.deb` disponibilize o executável `printhelp` no PATH.
5. Conferir se `dbus-next` e `get-windows` funcionam no app empacotado.
6. Gerar o instalador Windows em uma máquina ou VM Windows.
7. Completar `docs/manual-tests.md` e o `README.md`.

### Como testar
- CA1: rodar o comando e conferir a pasta `dist/`.
- CA2: rodar o comando no Windows.
- CA3: instalar o `.deb` e executar o comando nos dois estados.
- CA4: instalar e percorrer o roteiro manual em cada sistema.
- CA5: inspecionar a configuração e o pacote gerado.
- CA6: comparar o roteiro com a lista de critérios do `CLAUDE.md`.
- CA7: seguir o README em um ambiente limpo.
- CA8: rodar os três comandos.

## Pontos em aberto
- Nome definitivo do produto (PrintHelp é provisório), `appId`, autor e e-mail do mantenedor do `.deb`.
- No AppImage não existe comando `printhelp` no PATH; o atalho do GNOME teria de apontar para o caminho do arquivo.
- O `electron-builder.yml` baixa o Electron de um espelho (`npmmirror.com`) definido pelo template; confirmar se deve ser removido.
- O atalho global no Wayland só funciona se o pacote instalar `printhelp.desktop`, com o mesmo nome do app id. Conferir isso no `.deb` e no AppImage (que não instala o arquivo sozinho).
