# 024 - Perguntar e enviar print pela API própria

**Depende de:** fase-5/023-ativar-encaminhamento-ao-suporte
**Origem:** Ideia descrita na conversa: informar nas Configurações a URL e a porta de uma API sem autenticação, para o chat responder com o comportamento dela, mantendo o Claude como é hoje quando não houver endereço.

## Problema
O assistente só usa o Claude, pelo serviço em `server/`, e não conhece os sistemas da empresa. Existe uma API própria, que responde a partir da base de conhecimento, mas o app não consegue usá-la.

## Objetivo
O usuário informa a URL e a porta da API nas Configurações. A partir daí, a pergunta e o print são respondidos por ela. Sem endereço, tudo funciona como hoje.

## Contrato da API
Sem autenticação. Endereço usado em desenvolvimento: `http://127.0.0.1:8000`. Documentação em `/docs` e esquema em `/openapi.json`.

Requisição:

```json
{ "query": "Como faço para ...?", "imagem_base64": null, "imagem_tipo": null, "modo": null }
```

- `query`: pergunta em português, até 500 caracteres.
- `imagem_base64` e `imagem_tipo`: print opcional, até 5 MB (PNG, JPEG, WebP ou GIF). Vão sempre juntos.
- `modo`: `"parallel"`, `"single"` ou `null` (padrão do servidor). O app envia `null`.
- É obrigatório enviar `query` ou imagem.

Resposta (valores ilustrativos):

```json
{
  "resposta": "Resumo direto em 1 ou 2 frases.",
  "avisos": ["Pré-requisito ou cuidado"],
  "passos": [
    { "titulo": "Abrir a tela", "descricao": "", "caminho": ["Processos", "Múltiplo vínculo"], "momento_start": 252.0 }
  ],
  "bom_saber": [],
  "perguntas_relacionadas": [],
  "momentos": [
    { "video_id": "id_do_video", "titulo": "Título", "youtube_id": "abc123", "start": 252.0, "end": 278.0,
      "quote": "frase dita no vídeo", "rotulo": "o que o momento mostra", "youtube_url": "https://..." }
  ],
  "faq": { "faq_id": "faq_x", "titulo": "...", "pergunta": "...", "passos": ["..."] },
  "faqs_relacionados": [],
  "fora_do_escopo": false,
  "modo": "parallel",
  "intencao": "como_fazer",
  "query_limpa": "...",
  "tentativas": 0,
  "etapas": ["CLASSIFY", "ROUTE", "VALIDATE", "MERGE", "DONE"],
  "latencia_ms": 3000,
  "tokens_entrada": 4000,
  "tokens_saida": 500,
  "chamadas_llm": 2,
  "pergunta_id": 1
}
```

- `fora_do_escopo: true` significa que nada foi encontrado; vem uma frase fixa que oferece abrir um ticket.
- Cada pergunta é independente: a API não recebe o histórico da conversa.
- Erros: 422 (entrada inválida), 413 (imagem grande demais), 502 (falha no agente), 503 (busca indisponível).

O caminho da rota que recebe a pergunta não foi informado: conferir em `/openapi.json`.

## Critérios de aceite

### Configuração
- [ ] CA1: a tela Configurações tem os campos "URL" e "Porta" da API própria, com um botão para salvar; a escolha continua valendo depois de reiniciar o app.
- [ ] CA2: são aceitos HTTPS em qualquer endereço e HTTP somente para o próprio computador (`127.0.0.1`, `localhost`, `[::1]`). Endereço ou porta inválidos são recusados com mensagem, sem alterar o que estava salvo.
- [ ] CA3: apagar a URL e salvar volta ao comportamento atual.
- [ ] CA4: se não for possível salvar, o usuário vê uma mensagem e a tela continua mostrando o valor salvo.

### Sem endereço configurado
- [ ] CA5: a leitura do print e o chat funcionam como hoje, com o Claude pelo serviço, e nada é enviado a outro endereço.

### Com endereço configurado
- [ ] CA6: antes do primeiro envio, a tela avisa que a imagem e o texto serão enviados ao endereço configurado, mostrando-o; sem a confirmação, nada é enviado.
- [ ] CA7: o primeiro pedido envia o print como aparece na tela (com marcações e pixelado, nunca o original) e o texto de "O que você estava tentando fazer?", quando houver.
- [ ] CA8: as perguntas seguintes enviam só o texto. Uma nova captura adicionada à conversa envia a nova imagem.
- [ ] CA9: o Claude e o serviço em `server/` não são chamados, nem para a leitura do print nem para o chat, e o app funciona sem `service.json`.
- [ ] CA10: o painel "O que a IA identificou" não aparece; a captura enviada continua visível.
- [ ] CA11: a tela avisa que cada pergunta é respondida sozinha, sem lembrar as anteriores, e que por isso deve ser completa.
- [ ] CA12: o campo de pergunta aceita até 500 caracteres.
- [ ] CA13: a resposta mostra, nesta ordem e como texto simples, `resposta`, `avisos`, `passos` (título, descrição e caminho no menu) e `bom_saber`. Partes vazias não aparecem. Os campos técnicos não aparecem.
- [ ] CA14: um print maior que 5 MB é reduzido antes do envio, mantendo o pixelado; se ainda não couber, há uma mensagem e nada é enviado.

### Suporte (opção "Encaminhar para o suporte")
- [ ] CA15: com a opção ligada e `fora_do_escopo: true`, a frase da API é mostrada e o bloco "Falar com o suporte" fica destacado.
- [ ] CA16: com a opção desligada e `fora_do_escopo: true`, a frase da API é substituída por um aviso de que nada foi encontrado e de que, para falar com um atendente, é preciso ligar "Encaminhar para o suporte" nas Configurações.
- [ ] CA17: o resumo para o suporte traz a data e a conversa, com avisos e passos, sem os campos de tela, erro e contexto.

### Erros e limites
- [ ] CA18: API desligada, demora acima de 60 s, erros 413, 422, 502 e 503, redirecionamento e resposta em formato inválido mostram mensagem em português, mantêm o texto no campo e **não** recorrem ao Claude.
- [ ] CA19: o limite atual de mensagens por conversa continua valendo.
- [ ] CA20: o destino (API própria ou Claude) é definido quando a janela da captura abre. Mudar o endereço vale a partir da próxima captura.
- [ ] CA21: nem a conversa nem a imagem enviada são gravadas pelo app ou escritas no log.
- [ ] CA22: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Vídeos, FAQ, FAQs e perguntas relacionadas (card `fase-5/025-videos-e-faq-na-resposta`).
- Autenticação na API.
- Recorrer ao Claude quando a API configurada falha.
- Alterar a API ou o serviço em `server/`.
- Enviar histórico de conversa à API.
- Escolher o `modo`.
- Salvar análise (`<id>.analysis.json`) para capturas respondidas pela API.
- HTTP para endereços da rede local.

## Plano técnico

### Contexto no código
- `src/main/settings.ts`: preferências em `settings.json`; hoje guarda só `supportEnabled`.
- `src/renderer/main/Home.tsx` e `home.css`: componente `Settings`.
- `src/shared/home.ts`, `src/main/ipc.ts`, `src/preload/index.ts`, `src/main/windows/home.ts`: estado e IPC tipados da tela inicial.
- `src/main/analysis/config.ts`: `isAllowedUrl` já aplica a regra de HTTPS ou HTTP local.
- `src/main/windows/preview.ts`: cria a análise, o chat e os anexos; usa `net.fetch`.
- `src/main/analysis/session.ts` e `src/main/annotatedImage.ts`: escolha da imagem enviada e validação da imagem anotada.
- `src/main/chat/client.ts`, `conversation.ts`, `host.ts`, `attachment.ts`, `summary.ts`: dependem hoje de uma `Analysis` e de respostas em texto.
- `src/shared/chat.ts`: `ChatMessage`, `ChatSnapshot`, `MAX_MESSAGE_CHARS`.
- `src/renderer/preview/Preview.tsx`, `useAnalysis.ts`, `AnalysisPanel.tsx`: fluxo de "Pedir ajuda" e texto do aviso de envio.
- `src/renderer/preview/HelpView.tsx` e `AttachStep.tsx`: conversa, painel lateral e envio de nova captura.

### Passos
1. Guardar o endereço em `settings.ts` e criar os campos nas Configurações.
2. Criar o cliente da API própria (novo, em `src/main/chat/`), com validação da resposta, limite de tempo, `redirect: 'error'` e mensagens por status, e seus testes com `fetch` falso.
3. Escolher o destino ao abrir a janela da captura. A conversa e os anexos precisam funcionar sem `Analysis` quando o destino é a API.
4. Ajustar "Pedir ajuda": aviso com o endereço e envio direto da imagem com o texto, sem a etapa de análise.
5. Estender a mensagem da conversa com avisos, passos e "bom saber", e mostrá-los em `HelpView`.
6. Ajustar o painel lateral, o limite do campo, o tratamento de `fora_do_escopo` e o resumo para o suporte.
7. Atualizar o `CLAUDE.md` (hoje diz que a chamada ao modelo é feita só pelo serviço, com provedores sem retenção) e `docs/manual-tests.md`.

### Como testar
Os testes manuais precisam da API rodando em `http://127.0.0.1:8000`.

- CA1 a CA4: salvar, reiniciar, tentar `http://192.168.0.10` e porta `99999`, apagar a URL; testes unitários para a validação e a falha ao gravar.
- CA5: sem endereço, repetir o fluxo atual; os testes existentes continuam passando.
- CA6 a CA9: pixelar, pedir ajuda, conferir o aviso e, com um `fetch` falso nos testes, o corpo de cada pedido e a ausência de chamadas ao serviço; repetir sem `service.json`.
- CA10 a CA13: conferir a tela com uma resposta completa e outra só com `resposta`.
- CA14: teste unitário com imagem acima do limite.
- CA15 a CA17: perguntar algo fora da base com a opção ligada e desligada; teste unitário do resumo.
- CA18: parar a API e simular cada status em teste unitário.
- CA19 a CA21: chegar ao limite; mudar o endereço com a janela aberta; conferir o log e a pasta do app.
- CA22: rodar os três comandos.

## Pontos em aberto
- **Privacidade:** a regra do projeto exige provedores sem retenção nem coleta de dados. O app não tem como garantir isso para a API própria. Confirmar qual modelo ela usa por trás.
- A frase de `fora_do_escopo` oferece abrir um ticket, mas o app não abre tickets: só gera um resumo para copiar. Ajustar a frase na API ou criar essa função.
- "Se a API falhar, sem Claude" foi deduzido de "o Claude entra quando não houver endereço configurado". Confirmar.
- Sem histórico, uma pergunta como "e depois?" não funciona. Avaliar se a API deve passar a receber o contexto.
- O limite de mensagens existe por causa do serviço atual. Com a API, ele ainda é necessário?
- A API estava desligada quando o card foi escrito; o esquema real não foi conferido.
