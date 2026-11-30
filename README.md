# PrintHelp

Assistente de suporte com IA, em fase de prova de conceito. A pessoa captura a tela com a dúvida ou o erro, marca o problema, esconde o que é sigiloso e pede ajuda. O nome é provisório.

![Tela inicial com o botão de captura e as capturas recentes](docs/imagens/inicio.png)

## Como funciona

**1. Capture e marque.** Seta, formas, texto, passos numerados e pixelado para dados sigilosos.

![Editor com o erro destacado e o CPF pixelado](docs/imagens/editor.png)

**2. Peça ajuda.** A imagem é enviada como aparece na tela, e a conversa abre na mesma janela.

![Chat com a captura ao lado e a resposta em passos](docs/imagens/chat.png)

_Imagens com um sistema e dados fictícios._

Também há um chat de texto na aba **Ajuda**. Nada sai do computador até você clicar em **Pedir ajuda** ou enviar uma mensagem. O envio é imediato, sem tela de confirmação, e a imagem enviada fica salva.

## Sistemas

| Sistema          | Situação                         | Pacotes           |
| ---------------- | -------------------------------- | ----------------- |
| Ubuntu (Wayland) | Em uso no desenvolvimento        | `.deb`, AppImage  |
| Linux (X11)      | Sem captura de área              | `.deb`, AppImage  |
| Windows          | Sem captura de área; não testado | Instalador `.exe` |
| macOS            | Não suportado                    | Nenhum            |

## Gerar e rodar

Requer Git e [Node.js](https://nodejs.org/) 22.12 ou mais recente. Gere cada pacote no próprio sistema.

```bash
git clone https://github.com/leirisson99/printHelp.git
cd printHelp
npm install      # repita sempre que o package.json mudar
```

### Linux

```bash
npm run setup:linux-dev   # Ubuntu Wayland, uma vez: habilita o atalho global
npm run dev               # desenvolvimento
npm run dist:linux        # gera os pacotes em dist/
```

```bash
# .deb (use --reinstall se a mesma versão já estiver instalada)
sudo apt install ./dist/printhelp_1.0.0_amd64.deb

# ou AppImage
sudo apt install libfuse2t64
./dist/printhelp-1.0.0.AppImage
```

- Antes de testar o app instalado, rode `npm run setup:linux-dev -- --remove` e feche o app de desenvolvimento.
- Atalho global: **Ctrl+Alt+P**. Se não funcionar, crie um atalho personalizado no GNOME com `printhelp --capture=area` (no AppImage, use o caminho do arquivo).
- Rodando pelo terminal do VS Code instalado por snap, caixas de diálogo podem derrubar o app. Use o terminal do sistema.

### Windows

```powershell
npm run dev        # desenvolvimento
npm run dist:win   # gera dist\printhelp-1.0.0-setup.exe
```

- Se o npm bloquear o script do `get-windows`, rode `npm install-scripts approve get-windows` e `npm install`.
- O instalador não é assinado: no aviso do SmartScreen, clique em **Mais informações → Executar assim mesmo**.

## De onde vêm as respostas

O app não traz chave de API. Vale o primeiro destino configurado:

1. **API própria:** URL e porta nas Configurações.
2. **Chave do OpenRouter:** nas Configurações. Para teste e uso pessoal, nunca com a chave da empresa no computador de um cliente.
3. **Serviço da empresa:** veja [server/README.md](server/README.md).

## Para desenvolver

| Comando                              | O que faz                  |
| ------------------------------------ | -------------------------- |
| `npm run test`                       | Testes unitários           |
| `npm run lint`                       | ESLint                     |
| `npm run typecheck`                  | Verificação de tipos       |
| `npm run build` e depois `npm start` | Compila e roda o resultado |

Capturas e configurações ficam em `~/.config/printhelp/` (Windows: `%APPDATA%\printhelp\`). Testes manuais em [docs/manual-tests.md](docs/manual-tests.md); cards em [docs/](docs/).
