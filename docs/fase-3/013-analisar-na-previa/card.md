# 013 - Botão "Analisar" na prévia

**Depende de:** fase-3/011-servico-de-analise, fase-2/009-ocultar-dados-sensiveis
**Origem:** CLAUDE.md (Etapa 3: Leitura da imagem por LLM com visão)

## Problema
O cliente não tem como pedir que o PrintHelp entenda o print. E, quando a imagem passar a sair do computador, ele precisa saber e consentir.

## Objetivo
Na prévia, o cliente clica em "Analisar", é avisado do envio e recebe um resumo com a tela, o erro e o contexto para conferir.

## Critérios de aceite
- [ ] CA1: a prévia tem o botão "Analisar"; nenhum envio acontece sem o cliente clicar nele.
- [ ] CA2: antes de enviar, aparece o aviso de que a imagem sairá do computador, com "Enviar" e "Voltar"; "Voltar" não envia nada.
- [ ] CA3: é enviada a imagem como aparece na prévia, com marcações, texto e pixelado; o original sem pixelado nunca é enviado.
- [ ] CA4: durante a análise há indicação de andamento, o botão não permite um segundo envio e há como cancelar.
- [ ] CA5: o resumo mostra tela, erro (ou "nenhum erro identificado") e contexto como texto simples.
- [ ] CA6: se o cliente mudar as marcações depois da análise, o resumo é marcado como desatualizado.
- [ ] CA7: sem conexão, tempo esgotado, serviço recusando ou resposta inválida mostram mensagem em português e permitem tentar de novo.
- [ ] CA8: "Confirmar" e "Copiar" continuam funcionando sem análise, com falha ou durante ela.
- [ ] CA9: fechar a prévia, "Cancelar" e "Refazer" interrompem a análise e descartam o resultado.
- [ ] CA10: o envio parte do processo principal, por HTTPS (exceto endereço local em desenvolvimento); o renderer continua sem acesso à rede.
- [ ] CA11: sem endereço de serviço configurado, o botão fica desabilitado com explicação.
- [ ] CA12: o app não contém chave de API de modelo.
- [ ] CA13: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Salvar o resultado (card 014).
- Responder à dúvida do cliente ou abrir chat.

## Plano técnico

### Contexto no código
- `src/renderer/preview/Preview.tsx`: botões, marcações e confirmação de descarte.
- `src/renderer/preview/exportImage.ts`: `exportAnnotatedPng()` gera a imagem achatada.
- `src/shared/preview.ts` e `src/preload/index.ts`: API entre renderer e processo principal; hoje não há resposta de volta além dos dados iniciais.
- `src/main/ipc.ts`: handlers restritos à janela da prévia.
- `src/main/windows/preview.ts`: ciclo de vida da janela.
- `src/renderer/preview/index.html`: a política de segurança não permite chamadas de rede a partir da janela.

### Passos
1. Criar o módulo de análise no processo principal (novo), atrás de uma interface, com tempo limite e cancelamento.
2. Adicionar os canais IPC tipados para analisar e cancelar, validando o que vem do renderer.
3. Criar o aviso, o andamento e o painel do resumo (novo).
4. Definir como configurar o endereço do serviço e a credencial.
5. Testar o módulo com serviço simulado.
6. Atualizar `docs/manual-tests.md`, o `README.md` e a regra do `CLAUDE.md` sobre chamadas de rede.

### Como testar
- CA1 e CA2: monitorar o serviço local; nada chega antes de "Enviar".
- CA3: pixelar uma região, analisar e conferir a imagem recebida por um serviço de teste.
- CA4 e CA9: analisar com resposta lenta e cancelar, fechar e refazer.
- CA5 e CA6: analisar e depois desenhar uma forma.
- CA7: teste unitário de cada falha e teste manual sem rede.
- CA8: confirmar e copiar nos três estados.
- CA10 a CA12: revisar o código e o pacote gerado; testar sem endereço configurado.
- CA13: rodar os três comandos.

## Pontos em aberto
- O aviso aparece a cada envio (sugestão) ou só na primeira vez?
- Texto do aviso, a validar com quem cuida de privacidade.
- Como o endereço e a credencial chegam à máquina do cliente.
- Tempo limite da análise. Sugestão: 60 segundos.
