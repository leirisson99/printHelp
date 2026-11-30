# 022 - Novas ferramentas do editor

**Depende de:** layout/019-previa-e-editor
**Origem:** Layout do Claude Design: https://claude.ai/artifact/A6BWyVaT2GtuaqwcVUPF8s (arquivos `project/*.dc.html`)

## Problema
O layout prevê ferramentas que o editor não tem.

## Objetivo
O cliente move marcações, numera passos, escolhe a espessura e vê a lista de marcações.

## Critérios de aceite
- [ ] CA1: é possível selecionar, mover e apagar uma marcação
- [ ] CA2: a ferramenta de passo insere números em sequência
- [ ] CA3: a espessura pode ser ajustada
- [ ] CA4: a lista mostra as marcações e permite selecioná-las
- [ ] CA5: desfazer e refazer cobrem as novas ações
- [ ] CA6: mover um pixelado nunca revela o original no arquivo salvo
- [ ] CA7: `npm run typecheck`, `npm run lint` e `npm run test` passam

## Fora de escopo
- Reeditar capturas já salvas.

## Decisões que valem para o redesenho
- Atalho continua Ctrl+Alt+P; o botão "Copiar" é mantido.
- Barra de título do sistema, não a desenhada.
- Tema claro ou escuro seguindo o sistema.
- Os avisos antes de enviar dados são mantidos, mesmo não aparecendo no desenho.

## Plano técnico

### Contexto no código
- `src/renderer/preview/annotations.ts` e `drawShapes.ts`.
- Desenho: `project/Annotate.dc.html`.

### Passos
1. Ampliar o modelo de marcações e o histórico.
2. Criar as ferramentas.

### Como testar
- CA1 a CA6: testes unitários e manuais.
- CA7: rodar os três comandos.
