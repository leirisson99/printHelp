# PrintHelp

POC de um assistente de suporte com IA: o cliente captura a tela com a dúvida ou o erro. Esta primeira etapa cobre apenas a captura. O nome é provisório.

## O que já funciona

- Ícone na bandeja, com o app em segundo plano e instância única.
- Captura de área e de tela inteira no Ubuntu (Wayland).
- Prévia com **Copiar**, **Cancelar**, **Refazer** e **Confirmar**.
- Atalho global **Ctrl+Alt+P** e argumento `--capture`.

A captura de tela e de janela no Windows/X11 está implementada, mas ainda não foi testada. A captura de área nesses sistemas ainda não existe.

Os arquivos ficam em `~/.config/printhelp/captures/`: um PNG e um JSON por captura. Nada é enviado pela rede.

## Instalar no Ubuntu

```bash
sudo apt install ./dist/printhelp_1.0.0_amd64.deb
```

Ou use o AppImage, que precisa da biblioteca FUSE 2:

```bash
sudo apt install libfuse2t64
./dist/printhelp-1.0.0.AppImage
```

Abra o PrintHelp pelo menu de aplicativos. Ele não abre janela: use o ícone na bandeja. Se o GNOME pedir confirmação do atalho, aceite.

### Atalho personalizado no GNOME

Se o atalho global não funcionar, crie um em **Configurações → Teclado → Ver e personalizar atalhos → Atalhos personalizados**, com o comando:

```bash
printhelp --capture=area
```

Valores aceitos: `area`, `screen` e `window`. No AppImage não existe o comando `printhelp`: use o caminho completo do arquivo.

## Desenvolvimento

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run setup:linux-dev   # só no Ubuntu Wayland, uma vez: habilita o atalho global
npm run dev
```

`npm run setup:linux-dev` cria `~/.local/share/applications/printhelp.desktop`, que tem prioridade sobre o do app instalado. Antes de testar o app instalado, remova-o:

```bash
npm run setup:linux-dev -- --remove
```

O app de desenvolvimento e o instalado compartilham a instância única: feche um antes de abrir o outro.

| Comando | O que faz |
|---|---|
| `npm run test` | Testes unitários |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos |
| `npm run dist:linux` | Gera AppImage e `.deb` em `dist/` |
| `npm run dist:win` | Gera o instalador NSIS (rodar no Windows) |

Os testes manuais estão em [docs/manual-tests.md](docs/manual-tests.md), e os cards da etapa em [docs/fase-1/](docs/fase-1/).
