# 021 - Janela principal e bandeja

**Depende de:** layout/018-base-visual
**Origem:** Layout do Claude Design: https://claude.ai/artifact/A6BWyVaT2GtuaqwcVUPF8s (arquivos `project/*.dc.html`)

## Problema
Não há tela para iniciar capturas nem rever as anteriores.

## Objetivo
Uma janela principal permite capturar e ver as capturas recentes.

## Critérios de aceite
- [ ] CA1: a janela abre ao iniciar o app (exceto com `--capture`), pelo item "Abrir PrintHelp" da bandeja e ao abrir o app de novo; fechá-la não encerra o app
- [ ] CA2: tem os botões de captura disponíveis no ambiente
- [ ] CA3: lista as capturas recentes com miniatura, data e modo
- [ ] CA4: sem capturas, mostra uma mensagem orientando a fazer a primeira
- [ ] CA5: a bandeja ganha "Abrir PrintHelp" (a última captura já está no menu)
- [ ] CA6: a janela não aparece nos prints
- [ ] CA7: `npm run typecheck`, `npm run lint` e `npm run test` passam

## Fora de escopo
- Configurações.
- Mudar o visual do menu da bandeja, que é desenhado pelo sistema.

## Decisões que valem para o redesenho
- Atalho continua Ctrl+Alt+P; o botão "Copiar" é mantido.
- Barra de título do sistema, não a desenhada.
- Tema claro ou escuro seguindo o sistema.
- Os avisos antes de enviar dados são mantidos, mesmo não aparecendo no desenho.

## Plano técnico

### Contexto no código
- `src/main/storage.ts`: `listCaptures()`.
- `src/main/tray.ts` e `trayMenu.ts`.
- Desenho: `project/Main.dc.html` e `project/TrayMenu.dc.html`.

### Passos
1. Criar a janela e o renderer (novo).
2. Ligar os itens da bandeja.

### Como testar
- CA1 a CA6: abrir, capturar, fechar e conferir a lista.
- CA7: rodar os três comandos.

## Pontos em aberto
- Clicar em uma captura recente abre a imagem no visualizador do sistema; confirmar se é o esperado.
- "Ajuda" traz o passo a passo de uso e "Configurações" é só de consulta; o desenho não define o conteúdo.
