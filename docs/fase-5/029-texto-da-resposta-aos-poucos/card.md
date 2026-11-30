# 029 - Resumo da resposta aparecendo aos poucos

**Depende de:** fase-5/028-etapas-enquanto-a-api-responde
**Origem:** Segunda entrega da resposta em stream.

## Problema
Com as etapas, o cliente sabe que a resposta está sendo preparada, mas só lê algo quando tudo fica pronto.

## Objetivo
O resumo da resposta aparece enquanto o modelo escreve.

## Critérios de aceite
- [ ] CA1: `POST /ask/stream` envia o resumo escrito até o momento, antes de o modelo terminar; o `/ask` não muda.
- [ ] CA2: a resposta final continua vindo completa e validada, e substitui o texto parcial.
- [ ] CA3: os chats (aba "Ajuda" e captura) mostram o texto sem os asteriscos de negrito, em ritmo de digitação; depois dele, passos, vídeos e demais partes entram um a um. O painel do primeiro envio mostra só a etapa.
- [ ] CA4: se houver erro depois de um texto parcial, ele some, a mensagem aparece e a pergunta continua no campo.
- [ ] CA5: o texto parcial de uma pergunta não aparece na seguinte.
- [ ] CA6: o chat com o Claude não muda.
- [ ] CA7: os testes da API e, no app, `typecheck`, `lint`, `test` e `build` passam.
- [ ] CA8: respostas já vistas não são digitadas de novo, quem pede menos animação no sistema vê tudo de uma vez, e rolar para cima interrompe o acompanhamento.

## Fora de escopo
- Passos, avisos, FAQ e vídeos aos poucos: dependem de validações feitas no final.
- Texto parcial ao anexar uma nova captura (só as etapas).

## Plano técnico

### Contexto no código
- API: `orquestrador/juntar.py` gera a saída estruturada; o provedor OpenAI do Strands só entrega os argumentos no fim.
- API: `agents/model.py` cria o modelo; o provedor aceita um cliente injetado.
- App: `src/main/chat/apiClient.ts` lê o stream.

### Passos
1. Na API, observar os pedaços da saída estruturada com um cliente injetado, extrair o campo `texto` do JSON parcial e enviar como evento.
2. No app, mostrar o texto parcial até a resposta chegar.

### Como testar
- CA1 e CA2: `tests/test_orquestrador_stream.py` e `tests/test_api.py`.
- CA3 a CA5: testes com `fetch` falso e uso com a API.
- CA6 e CA7: rodar as duas suítes.

## Pontos em aberto
- O resumo tem uma ou duas frases: o ganho de espera é pequeno. Em uma medição, ele começou aos 1,2 s e a resposta ficou pronta aos 2,3 s (só a etapa final).
