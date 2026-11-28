# 014 - Guardar a análise junto da captura

**Depende de:** fase-3/013-analisar-na-previa
**Origem:** CLAUDE.md (Etapa 3: Leitura da imagem por LLM com visão)

## Problema
O resultado da análise se perde quando a prévia fecha. A etapa seguinte (base de conhecimento) precisa recuperá-lo junto com a captura.

## Objetivo
Ao confirmar um print analisado, o resultado é salvo ao lado do PNG e pode ser lido pelo identificador da captura.

## Critérios de aceite
- [ ] CA1: "Confirmar" ou "Copiar" depois de uma análise salva um JSON de análise ao lado do PNG, com o mesmo identificador.
- [ ] CA2: o arquivo registra o resultado, o modelo usado e o momento da análise.
- [ ] CA3: só é salva a análise feita sobre a mesma imagem que está sendo gravada; se as marcações mudaram, nada de análise é salvo.
- [ ] CA4: sem análise, o comportamento é o atual, sem arquivo extra.
- [ ] CA5: "Cancelar", "Refazer" e fechar a prévia não deixam arquivo de análise.
- [ ] CA6: falha ao gravar a análise não impede salvar a captura e é informada ao cliente.
- [ ] CA7: a análise pode ser lida pelo identificador; captura sem análise devolve `null`.
- [ ] CA8: `listCaptures()` e `getCapture()` continuam devolvendo o mesmo de antes, e `CaptureResult` e `CaptureMetadata` não mudam.
- [ ] CA9: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Tela de histórico de capturas e análises.
- Envio do resultado à base de conhecimento.

## Plano técnico

### Contexto no código
- `src/main/storage.ts`: `saveCapture()` grava `<id>.png` e `<id>.json`. `listCaptures()` trata todo arquivo terminado em `.json` como uma captura, então um `<id>.analysis.json` precisa ser ignorado explicitamente.
- `src/main/captureFlow.ts`: decide quando salvar e descartar.
- `src/main/annotatedImage.ts`: substitui o arquivo temporário pela imagem anotada antes de salvar.
- `src/main/capture/types.ts`: contrato que não deve mudar.

### Passos
1. Guardar no processo principal o resultado e a impressão digital (hash) da imagem enviada.
2. Ao confirmar, comparar com a imagem final.
3. Criar as funções de gravar e ler a análise no armazenamento (novo), com testes.
4. Ajustar `listCaptures()` para ignorar os arquivos de análise.
5. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1 e CA2: analisar, confirmar e abrir os arquivos em `captures/`.
- CA3: analisar, desenhar e confirmar.
- CA4 e CA5: confirmar sem analisar; analisar e cancelar, refazer e fechar.
- CA6: teste unitário com falha de gravação.
- CA7 e CA8: testes unitários do armazenamento com e sem análise.
- CA9: rodar os três comandos.

## Pontos em aberto
- Por quanto tempo as capturas e análises ficam no computador do cliente.
