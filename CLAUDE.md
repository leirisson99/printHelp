# CLAUDE.md

## Projeto

**PrintHelp** (nome provisório): POC interna de um assistente de suporte com IA para os clientes da empresa.
O cliente tira um print do sistema em que está com dúvida ou erro, e a IA lê a tela e responde com base na base de conhecimento da empresa (FAQs, manuais, erros conhecidos).

App desktop em **Electron**, com alvo **Windows** e **Linux (Ubuntu, Wayland)**.

## Etapas

1. **Captura de tela** (pendente: Windows/X11)
2. Anotação (setas, retângulos, círculos, texto, desfoque de dados sensíveis)
3. Leitura da imagem por LLM com visão (tela, erro, contexto) (pendente: medir qualidade, card 012)
4. Base de conhecimento + RAG (adiada para depois do chat)
5. **Chat do cliente + escalar para o suporte humano** ← ETAPA ATUAL (cards em `docs/fase-5/`)
6. Lado interno: gerar tutoriais passo a passo em PDF
7. Painel de métricas

> Implemente apenas a etapa atual. Não adiante código das próximas etapas, mas mantenha as interfaces prontas para serem consumidas por elas.

## Etapa 5: Chat

- Ainda não há base de conhecimento: o assistente **não pode inventar** menus, botões ou passos do sistema do cliente. Quando não souber, diz isso.
- A opção "Encaminhar para o suporte" (Configurações, desligada por padrão, salva em `settings.json`) define o que ele faz depois: ligada, indica o suporte e a janela oferece o resumo; desligada, não oferece o suporte e avisa que, para falar com um atendente, é preciso ligar a opção.
- O chat recebe a análise do print, nunca a imagem. A conversa não é gravada, nem no serviço nem no app.
- Mesmas regras de privacidade da Etapa 3 (só pelo serviço, provedores sem retenção).

- Com a API própria, os trechos de vídeo da resposta aparecem no chat com o player do YouTube (`youtube-nocookie.com`), sem tocar sozinhos. É o único conteúdo externo da janela: o YouTube recebe dados assim que o player aparece, e o app se identifica no `Referer` desse pedido (sem isso, erro 153).

- A aba "Ajuda" da janela principal tem um chat só de texto, sem print: o serviço recebe o pedido sem `analysis`. A conversa vale enquanto o app está aberto.

## Etapa 3: Leitura por LLM

- A chamada ao modelo (Claude Haiku 5.5, via **OpenRouter**) é feita pelo serviço em `server/`. O app não traz nenhuma chave de API embutida.
- **Exceção, chave do próprio usuário:** com uma chave do OpenRouter salva nas Configurações (e sem API própria), o app chama o modelo direto, reaproveitando os pedidos de `server/src` (mesmo modelo, `zdr` e `data_collection: deny`). A ordem é API própria → chave → serviço. A chave é guardada cifrada pelo cofre do sistema (`safeStorage`; sem cofre, não é salva), nunca vai para o renderer nem para o log. Ela serve para teste e uso pessoal: não distribuir a chave da empresa a clientes.
- **Exceção, API própria:** com URL e porta preenchidos nas Configurações, o app chama direto `POST /ask/stream` dessa API (ou `POST /ask`, se a rota de etapas não existir) (sem autenticação; HTTPS, ou HTTP só neste computador) para o print e o chat, e não chama o serviço. Se ela falhar, não há reserva. As garantias de provedor sem retenção abaixo não se aplicam a esse caminho,. A API não recebe histórico.
- O pedido exige provedores sem retenção nem coleta de dados (`zdr`, `data_collection: deny`).
- A imagem só sai do computador quando o cliente clica em "Pedir ajuda" (ou envia uma captura na conversa). Não há tela de confirmação: o envio é imediato e abre o chat. O chat também não pede confirmação. Isso substitui a regra "sem chamadas de rede" da Etapa 1 apenas para esse envio.
- É enviada a imagem final (com pixelado), nunca o original.
- A captura enviada no "Pedir ajuda" é salva em `captures/` como foi enviada, mesmo que a janela seja fechada sem confirmar. Sem pedir ajuda, captura não confirmada continua sendo descartada.
- `server/` tem dependências próprias: `npm test`, `npm run typecheck` e `npm start` rodam dentro da pasta. O lint é o da raiz.

## Etapa 1: Captura de tela

### Escopo
- Modos: **área selecionada** (principal), **janela ativa**, **tela inteira** (sem botão na interface nem item na bandeja; só por `--capture=screen`)
- Gatilhos: atalho global, menu da bandeja (Tray) e argumento de CLI `--capture[=area|screen|window]`
- App roda em segundo plano na bandeja, com instância única (`app.requestSingleInstanceLock()`)
- Janela de pré-visualização: Confirmar / Refazer / Cancelar
- Saída: PNG + JSON de metadados salvos em `app.getPath('userData')/captures/`
- Cópia opcional para a área de transferência (`clipboard.writeImage`)

### Fora do escopo
Anotação, desfoque, envio ao backend, LLM, RAG, chat, PDF.

### Contrato de saída (não quebrar, as próximas etapas dependem dele)
```ts
interface CaptureResult {
  id: string;              // uuid
  path: string;            // caminho absoluto do PNG
  metadata: CaptureMetadata;
}

interface CaptureMetadata {
  capturedAt: string;      // ISO 8601
  mode: 'area' | 'screen' | 'window';
  platform: 'win32' | 'linux';
  sessionType: 'windows' | 'x11' | 'wayland';
  provider: 'desktop-capturer' | 'portal';
  width: number;
  height: number;
  scaleFactor: number | null;
  displayId: string | null;
  windowTitle: string | null;   // null no Wayland
  processName: string | null;   // null no Wayland
}
```

## Arquitetura de captura

A captura fica atrás de uma interface. **Nunca** chame `desktopCapturer` ou D-Bus fora dos providers.

```ts
interface CaptureProvider {
  readonly name: 'desktop-capturer' | 'portal';
  isAvailable(): Promise<boolean>;
  captureArea(): Promise<CaptureResult | null>;   // null = usuário cancelou
  captureScreen(): Promise<CaptureResult | null>;
  captureWindow(): Promise<CaptureResult | null>;
}
```

| Ambiente | Provider | Seleção de área | Janela ativa |
|---|---|---|---|
| Windows | `DesktopCapturerProvider` | overlay próprio | `get-windows` |
| Linux X11 | `DesktopCapturerProvider` | overlay próprio | `get-windows` |
| Linux Wayland | `PortalProvider` | ferramenta nativa do GNOME (portal interativo) | indisponível (`null`) |

Seleção do provider em `capture/index.ts`:
- `process.platform === 'win32'` → `DesktopCapturerProvider`
- `linux` + `XDG_SESSION_TYPE === 'wayland'` → `PortalProvider`
- `linux` + `x11` → `DesktopCapturerProvider`

### DesktopCapturerProvider (Windows / X11)
- `desktopCapturer.getSources({ types: ['screen'], thumbnailSize })` com `thumbnailSize = display.size × display.scaleFactor`
- **Área:** captura a tela ANTES, abre um overlay (janela transparente, sem borda, `alwaysOnTop`, um por monitor) mostrando a imagem congelada, o usuário seleciona e o recorte é feito com `nativeImage.crop()`
- **Coordenadas do recorte SEMPRE multiplicadas por `scaleFactor`** (bug clássico em escala de 125% e 150%)
- Esconder as janelas do próprio app antes de capturar

### PortalProvider (Wayland)
- D-Bus via `dbus-next`, sem dependência de binários externos (`gnome-screenshot`, `grim` etc.)
- Serviço `org.freedesktop.portal.Desktop`, objeto `/org/freedesktop/portal/desktop`, interface `org.freedesktop.portal.Screenshot`
- Método `Screenshot(parent_window: s, options: a{sv})`, com options `{ handle_token, interactive: true }` para área (seleção nativa do GNOME) ou `interactive: false` para tela inteira
- Escutar o sinal `Response(u response, a{sv} results)` em `org.freedesktop.portal.Request`
  - `response === 0` → sucesso, PNG em `results.uri` (`file://...`)
  - `1` → cancelado (retornar `null`); `2` → erro
- Tela inteira: se o modo direto for recusado (o GNOME só pede a permissão a um app em foco, e a janela já foi escondida), cair no modo interativo
- Copiar o arquivo do portal para `captures/` (não depender do local original)
- `captureWindow()` no Wayland: usar o modo interativo (o usuário escolhe pela UI do GNOME)

## Ambiente de desenvolvimento

- Máquina de dev: **Ubuntu 26.04 LTS, sessão Wayland** (sem sessão Xorg no GNOME, então não conte com X11 para testar)
- O Windows é testado separadamente, em uma máquina ou VM
- Electron **atualizado** (≥ 38.2 para Wayland nativo; versões recentes corrigiram `globalShortcut` no GNOME Wayland via portal)

### Atalho global no Wayland
- Tentar `globalShortcut.register()` (via portal, e o GNOME pede confirmação ao usuário)
- **Fallback obrigatório:** instância única + `--capture`. Assim o usuário pode criar um atalho personalizado no GNOME (Configurações → Teclado → Atalhos personalizados) apontando para `printhelp --capture=area`. A segunda instância repassa o argumento via evento `second-instance` e encerra.
- Logar claramente se o registro do atalho falhar

## Stack

- Electron + TypeScript (strict) + React no renderer
- Build: `electron-vite`; empacotamento: `electron-builder` (Windows: NSIS; Linux: AppImage + .deb)
- `dbus-next` (apenas Linux, carregar de forma condicional)
- `get-windows` (Windows/X11)
- Testes: Vitest (unitários); testes manuais de captura documentados em `docs/manual-tests.md`

## Estrutura

```
src/
  main/
    index.ts                 # bootstrap, single instance, ciclo de vida
    tray.ts                  # bandeja e menu
    shortcuts.ts             # atalho global + fallback por CLI
    capture/
      types.ts               # CaptureProvider, CaptureResult, CaptureMetadata
      index.ts               # seleção do provider
      DesktopCapturerProvider.ts
      PortalProvider.ts
      crop.ts                # recorte com scaleFactor
    windows/
      overlay.ts             # seleção de área (Windows/X11)
      preview.ts             # pré-visualização
    storage.ts               # saveCapture(), listCaptures(), getCapture(id)
    ipc.ts                   # handlers IPC tipados
  preload/
    index.ts                 # contextBridge, expõe só a API necessária
  renderer/
    overlay/
    preview/
docs/
  manual-tests.md
```

## Comandos

```bash
npm install
npm run dev          # electron-vite dev
npm run build
npm run test         # vitest
npm run lint
npm run typecheck
npm run dist:linux   # AppImage + .deb
npm run dist:win     # NSIS
```

## Regras de código

- Segurança do Electron: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. O renderer só fala com o main via `contextBridge` + IPC tipado.
- Nenhuma lógica de captura no renderer; o renderer só exibe e seleciona.
- Funções do main que dependem de SO ficam atrás de `process.platform` ou dentro do provider, nunca espalhadas.
- Importar `dbus-next` só no Linux (import dinâmico) para não quebrar o build ou a execução no Windows.
- Erros tratados e logados; cancelamento pelo usuário NÃO é erro (retornar `null`).
- Nada de imagem ou metadado sai da máquina nesta etapa (sem chamadas de rede).
- Código e comentários em inglês; documentação e mensagens de UI em português (pt-BR).
- Commits pequenos, no padrão Conventional Commits (`feat(capture): ...`).

## Critérios de aceite da Etapa 1

- [ ] Ubuntu Wayland: captura de área via portal funcionando pelo menu da bandeja
- [ ] Ubuntu Wayland: captura disparada por atalho (global ou fallback `--capture`)
- [ ] Ubuntu Wayland: cancelar a seleção não gera erro nem arquivo
- [ ] Windows: área, janela e tela inteira funcionando pelo atalho
- [ ] Windows: recorte correto em escala 100% e 150% e com 2 monitores
- [ ] O app não aparece no próprio print
- [ ] Do atalho até a pré-visualização em menos de 1 s (Windows/X11)
- [ ] PNG + JSON salvos e recuperáveis via `storage.getCapture(id)`, seguindo o contrato `CaptureResult`
- [ ] `typecheck`, `lint` e `test` passando

## Ordem sugerida de implementação

1. Scaffold (electron-vite + TS + React), Tray, single instance, `storage.ts`
2. `types.ts` + `PortalProvider` (testável na máquina de dev)
3. Pré-visualização + fluxo completo no Wayland
4. Atalho global + fallback `--capture`
5. `DesktopCapturerProvider` + overlay + `crop.ts` (testar no Windows)
6. `docs/manual-tests.md` e empacotamento