# PrintHelp

POC de um assistente de suporte com IA: o cliente captura a tela com a dúvida ou o erro. Esta primeira etapa cobre apenas a captura. O nome é provisório.

## O que já funciona

- Ícone na bandeja, com o app em segundo plano e instância única.
- Captura de área e de tela inteira no Ubuntu (Wayland).
- Prévia com **Copiar**, **Cancelar**, **Refazer** e **Confirmar**.
- Atalho global **Ctrl+Alt+P** e argumento `--capture`.

A captura de tela e de janela no Windows/X11 está implementada, mas ainda não foi testada. A captura de área nesses sistemas ainda não existe.

Os arquivos ficam em `~/.config/printhelp/captures/`: um PNG e um JSON por captura. Quando o print foi analisado, há também um `<id>.analysis.json`. Nada sai do computador, a não ser quando o cliente clica em **Analisar** e confirma o envio.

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

## Serviço de análise

O backend que lê os prints com o Claude Haiku 5.5, via [OpenRouter](https://openrouter.ai), fica em `server/` (o modelo pode ser trocado por `PRINTHELP_MODEL`).

```bash
cd server
npm install
cp .env.example .env   # preencha OPENROUTER_API_KEY e PRINTHELP_TOKENS
npm start
```

Enviar um print (cada chamada é cobrada na conta do OpenRouter):

```bash
curl -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: image/png" \
  --data-binary @print.png http://127.0.0.1:8787/v1/analyses
```

Resposta: `analysis` (`tela`, `erro` com `mensagem` e `codigo` ou `null`, `contexto`), `model` e `usage`. Falhas devolvem `error.code` e `error.message`.

O serviço não grava imagens e escuta só em `127.0.0.1`. O print passa pelo OpenRouter até o provedor do modelo; o pedido só aceita provedores sem retenção nem coleta de dados. Antes de expor na rede, coloque HTTPS na frente. O limite de pedidos fica em memória, então vale para uma única instância. Testes: `npm test` e `npm run typecheck` dentro de `server/`.

### Ligar o app ao serviço

O botão **Analisar** da prévia lê `~/.config/printhelp/service.json`:

```json
{ "url": "http://127.0.0.1:8787", "token": "uma das credenciais de PRINTHELP_TOKENS" }
```

As variáveis `PRINTHELP_SERVICE_URL` e `PRINTHELP_SERVICE_TOKEN` têm prioridade sobre o arquivo. Fora do próprio computador, o endereço precisa ser HTTPS. Sem configuração, o botão fica desabilitado.

## Comandos do app

| Comando | O que faz |
|---|---|
| `npm run test` | Testes unitários |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos |
| `npm run dist:linux` | Gera AppImage e `.deb` em `dist/` |
| `npm run dist:win` | Gera o instalador NSIS (rodar no Windows) |

Os testes manuais estão em [docs/manual-tests.md](docs/manual-tests.md), e os cards da etapa em [docs/fase-1/](docs/fase-1/).
