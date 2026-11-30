# 019 - Prévia e editor no novo layout

**Depende de:** layout/018-base-visual
**Origem:** Layout do Claude Design: https://claude.ai/artifact/A6BWyVaT2GtuaqwcVUPF8s (arquivos `project/*.dc.html`)

## Problema
A prévia empilha texto e botões; o layout separa barra de ferramentas, imagem, painel lateral e barra de ações.

## Objetivo
A janela de prévia segue o layout, com todas as funções atuais.

## Critérios de aceite
- [ ] CA1: a barra de ferramentas usa ícones, cada um com nome acessível e dica com o atalho
- [ ] CA2: um painel lateral mostra as cores, os detalhes da captura (modo, resolução, data, origem) e o resumo da análise
- [ ] CA3: a barra inferior tem as ações, com "Confirmar" em destaque
- [ ] CA4: a janela continua utilizável no tamanho mínimo
- [ ] CA5: anotar, pixelar, analisar, copiar, refazer, confirmar e cancelar funcionam como antes
- [ ] CA6: `npm run typecheck`, `npm run lint` e `npm run test` passam

## Fora de escopo
- Ferramentas que ainda não existem (card 022).
- Campo para descrever a dúvida.

## Decisões que valem para o redesenho
- Atalho continua Ctrl+Alt+P; o botão "Copiar" é mantido.
- Barra de título do sistema, não a desenhada.
- Tema claro ou escuro seguindo o sistema.
- Os avisos antes de enviar dados são mantidos, mesmo não aparecendo no desenho.

## Plano técnico

### Contexto no código
- `src/renderer/preview/`: componentes da prévia.
- `src/shared/preview.ts`: os dados da captura enviados à janela não incluem modo, data nem origem.
- Desenho: `project/Preview.dc.html` e `project/Annotate.dc.html`.

### Passos
1. Enviar à janela os metadados necessários.
2. Reorganizar os componentes.
3. Criar os ícones em SVG.

### Como testar
- CA1 a CA4: conferir no tamanho padrão e no mínimo.
- CA5: repetir o roteiro.
- CA6: rodar os três comandos.

## Pontos em aberto
- Decidido: duas etapas na mesma janela. A primeira confere a captura e seus detalhes; "Confirmar" abre o editor. A cópia marcada na primeira só acontece ao salvar no editor, já com o pixelado.
- Cores das marcações: o desenho usa laranja, azul, amarelo e preto; hoje são vermelho, amarelo, verde e azul.
