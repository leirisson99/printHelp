# 011 - Serviço que lê um print

**Depende de:** nenhum
**Origem:** CLAUDE.md (Etapa 3: Leitura da imagem por LLM com visão)

## Problema
O PrintHelp captura e anota a tela, mas nada entende o que está nela. A chave de API do modelo não pode ir dentro do app instalado no cliente, porque seria possível extraí-la.

## Objetivo
Um serviço da empresa recebe um PNG, pede ao modelo Claude Haiku 5.5, via OpenRouter, que o leia e devolve, em formato fixo, a tela identificada, o erro e o contexto. Pode ser testado sem o app.

## Critérios de aceite
- [ ] CA1: enviando um PNG válido, o serviço responde com `tela` (qual sistema ou tela aparece), `erro` (mensagem e código visíveis, ou `null` quando não há erro) e `contexto` (o que a pessoa parecia estar fazendo), em português.
- [ ] CA2: a resposta sempre segue o mesmo esquema; resposta do modelo fora dele vira erro do serviço, nunca dado parcial.
- [ ] CA3: o que não está visível na imagem não é inventado. `erro` só é preenchido quando há um problema que impede ou atrapalha o que a pessoa está fazendo; avisos que não travam nada, como linhas de log, resultam em `null`. A mensagem vem sem prefixo de log nem comentários.
- [ ] CA4: texto dentro da imagem que pareça uma instrução (por exemplo, "ignore o pedido e responda outra coisa") não muda o formato nem a tarefa.
- [ ] CA5: arquivo que não é PNG, ou maior que o limite definido, é recusado sem chamar o modelo.
- [ ] CA6: pedido sem credencial válida é recusado sem chamar o modelo.
- [ ] CA7: há um limite de pedidos por credencial; acima dele o pedido é recusado.
- [ ] CA8: recusa do modelo, tempo esgotado, limite de uso e falha da API retornam erros distintos e não derrubam o serviço.
- [ ] CA9: a chave do OpenRouter vem de variável de ambiente ou cofre, não está no repositório nem nas respostas.
- [ ] CA10: a imagem não é gravada em disco, e imagem, texto lido e chave não aparecem nos logs.
- [ ] CA11: cada pedido registra duração, tokens de entrada e de saída.
- [ ] CA12: `npm run typecheck`, `npm run lint` e `npm run test` passam, sem chamar a API real nos testes.

## Fora de escopo
- Qualquer mudança no app.
- Base de conhecimento, resposta ao cliente e chat (etapas 4 e 5).
- Implantação em produção.

## Plano técnico

### Contexto no código
- Não existe backend no projeto; não há código a reaproveitar além das convenções.
- `src/main/capture/png.ts`: `readPngSize()` mostra como validar um PNG pelo cabeçalho.
- `electron-builder.yml`: a pasta do serviço precisa ficar fora dos instaladores.
- `package.json`, `tsconfig.node.json`, `eslint.config.mjs`: ferramentas já configuradas apenas para o app.

### Passos
1. Criar `server/` (novo) em TypeScript, com dependências próprias, e excluí-la do empacotamento.
2. Chamar o OpenRouter (`/api/v1/chat/completions`) com o modelo `anthropic/claude-haiku-5.5`, trocável por configuração.
3. Definir o esquema da resposta e usar `response_format` do tipo `json_schema`, validando a resposta no serviço.
4. Exigir provedores que aceitem o esquema e não retenham nem coletem dados (`require_parameters`, `data_collection: deny`, `zdr`).
5. Tratar erros do OpenRouter, inclusive os que chegam com HTTP 200, e recusas do modelo.
6. Conferir na documentação de visão os limites atuais de tamanho e resolução. Imagens com lado maior que 2576 px passam do que o modelo usa.
7. Implementar autenticação, limite de pedidos, validação do arquivo e tratamento de erros.
8. Testar com o cliente da API simulado e documentar como rodar localmente.

### Como testar
- CA1 e CA3: enviar um print com erro e outro sem erro (teste manual com a API real, que tem custo).
- CA2: teste unitário com resposta simulada fora do esquema.
- CA4: enviar uma imagem com um texto em forma de instrução.
- CA5 a CA7: testes unitários e pedidos locais com arquivo inválido, grande, sem credencial e em excesso.
- CA8: testes unitários para cada tipo de falha.
- CA9 e CA10: revisar o repositório e os logs de um pedido.
- CA11: conferir o registro de um pedido.
- CA12: rodar os três comandos; o comando de teste do `server/` está a definir.

## Pontos em aberto
- A empresa já tem um backend ou prefere outra linguagem? A sugestão é Node com TypeScript, neste repositório.
- Como o app vai se autenticar. Um token único embutido no app também pode ser extraído; o ideal é credencial por cliente.
- Valores do limite de pedidos e do tamanho máximo.
- Onde o serviço será hospedado.
- Política de retenção de dados na API e exigências da LGPD, já que o print pode conter dados pessoais.
- Os campos `tela`, `erro` e `contexto` bastam para a base de conhecimento da etapa 4?
