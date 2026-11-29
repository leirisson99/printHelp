# 028 - Mostrar as etapas enquanto a API responde

**Depende de:** fase-5/027-chat-na-aba-ajuda
**Origem:** Ideia descrita na conversa: receber a resposta do backend em stream. Esta é a primeira de duas entregas.

## Problema
A API própria só devolve a resposta completa. Durante a espera, o chat mostra apenas "Respondendo…".

## Objetivo
O cliente vê em que etapa a resposta está.

## Critérios de aceite
- [ ] CA1: a API tem `POST /ask/stream`, com a mesma entrada do `/ask`, que envia uma linha JSON por etapa e, no fim, a resposta completa; o `/ask` não muda.
- [ ] CA2: falha durante o processamento chega como evento de erro, sem detalhes internos; imagem inválida ou grande demais continua respondendo 422 ou 413.
- [ ] CA3: com a API própria, os chats (aba "Ajuda", primeiro envio da captura e captura anexada) mostram a etapa atual em português.
- [ ] CA4: se a rota não existir (404 ou 405), o app usa o `/ask`.
- [ ] CA5: erro no meio, resposta incompleta ou formato inválido mostram mensagem, mantêm o texto no campo e não reenviam sozinhos.
- [ ] CA6: os limites de tempo (60 s), tamanho e redirecionamento continuam valendo.
- [ ] CA7: o chat com o Claude não muda.
- [ ] CA8: os testes da API (`uv run pytest`) e, no app, `typecheck`, `lint`, `test` e `build` passam.

## Fora de escopo
- O texto da resposta aparecendo aos poucos (segunda entrega).
- Streaming no chat com o Claude, pelo `server/`.
- Cancelar o processamento na API quando o app desiste.

## Plano técnico

### Contexto no código
- API (`pocs/1_time_jump/backend`): `api/routes.py` (`/ask`), `orquestrador/fluxo.py` (`run`) e `orquestrador/estado.py` (`ir_para`).
- `src/main/chat/apiClient.ts`: `requestAsk`.
- `src/main/windows/preview.ts` e `helpChat.ts`: criam o chat da API.

### Passos
1. Na API, avisar cada mudança de etapa e criar a rota em NDJSON.
2. No app, ler o stream, com a alternativa pelo `/ask`.
3. Levar a etapa até a janela que está esperando.

### Como testar
- CA1 e CA2: testes em `tests/test_api.py`.
- CA3 a CA6: testes com `fetch` falso e uso com a API rodando.
- CA7 e CA8: rodar as duas suítes.
