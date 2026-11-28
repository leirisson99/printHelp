# 012 - Medir a qualidade da leitura

**Depende de:** fase-3/011-servico-de-analise
**Origem:** CLAUDE.md (Etapa 3: Leitura da imagem por LLM com visão)

## Problema
Não se sabe se o modelo lê corretamente as telas dos sistemas que os clientes usam, quanto demora nem quanto custa. Sem medir, a escolha do modelo é palpite.

## Objetivo
Rodar um conjunto de prints de exemplo contra o serviço e obter um relatório de acertos, tempo e custo, para confirmar ou trocar o modelo antes de construir a tela no app.

## Critérios de aceite
- [ ] CA1: existe um conjunto de prints de exemplo, cada um com a tela e o erro esperados.
- [ ] CA2: o conjunto inclui tela sem erro, mensagem de erro pequena, tela com muito texto, região pixelada, tela com setas e texto anotados e captura de alta resolução.
- [ ] CA3: um único comando roda o conjunto e gera um relatório com acerto por exemplo, total de acertos, tempo e custo estimado.
- [ ] CA4: o código de erro e a mensagem principal são comparados de forma objetiva; o que depender de julgamento fica marcado para revisão manual.
- [ ] CA5: falha em um exemplo é registrada e não interrompe os demais.
- [ ] CA6: o comando informa quantas chamadas pagas fará e pede confirmação antes de começar.
- [ ] CA7: o modelo pode ser trocado por configuração, e o relatório diz qual foi usado.
- [ ] CA8: nenhum print com dado real de cliente é versionado no repositório.
- [ ] CA9: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Ajuste automático do pedido ao modelo.
- Avaliação de respostas ao cliente (etapas 4 e 5).

## Plano técnico

### Contexto no código
- `server/` (criado no card 011): serviço e esquema da resposta.
- `docs/manual-tests.md`: onde registrar o resultado da primeira medição.

### Passos
1. Reunir prints de exemplo sem dados reais e escrever o esperado de cada um (novo).
2. Criar o script de avaliação (novo), reaproveitando a lógica do serviço.
3. Calcular o custo a partir dos tokens retornados e do preço do modelo. Em novembro de 2026, o Claude Haiku 5.5 no OpenRouter custa US$ 0,10 por milhão de tokens de entrada e US$ 0,50 de saída (pedidos de até 100 mil tokens); conferir antes de usar.
4. Testar a comparação e o cálculo com respostas simuladas.
5. Registrar o resultado e a decisão sobre o modelo.

### Como testar
- CA1 e CA2: revisar o conjunto.
- CA3, CA6 e CA7: rodar o comando (a definir), recusar a confirmação e depois aceitar.
- CA4 e CA5: testes unitários, incluindo um exemplo que falha.
- CA8: revisar os arquivos versionados.
- CA9: rodar os três comandos.

## Pontos em aberto
- Quem fornece os prints dos sistemas reais, e como removê-los de dados sensíveis.
- Qual índice de acerto é suficiente para seguir.
- Custo aceitável por análise. A estimativa inicial é de menos de US$ 0,001 por print Full HD no Haiku 5.5, a confirmar por esta medição.
