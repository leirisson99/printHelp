# 032 - Usar uma chave do OpenRouter informada nas Configurações

**Depende de:** fase-5/031-enviar-sem-confirmacao
**Origem:** Pedido de um campo para a chave do OpenRouter, como alternativa quando a API própria não está configurada.

## Problema
Sem API própria, o app depende do serviço em `server/` estar rodando e configurado.

## Objetivo
Quem tem uma chave do OpenRouter usa o app sem o serviço.

## Critérios de aceite
- [ ] CA1: as Configurações têm um campo para salvar a chave e um botão para apagá-la; o campo não mostra a chave salva.
- [ ] CA2: a ordem de destino é API própria, depois a chave, depois o serviço.
- [ ] CA3: com a chave, a leitura da captura e os dois chats funcionam sem o serviço, com o mesmo modelo, instruções, opção de suporte e regras de privacidade (`zdr`, sem coleta de dados).
- [ ] CA4: a chave é guardada cifrada pelo cofre do sistema; sem cofre disponível, não é salva e há mensagem.
- [ ] CA5: a chave não vai para o renderer depois de salva, nem para o log, o `settings.json` ou outro destino além do OpenRouter.
- [ ] CA6: chave recusada ou sem crédito mostra mensagem; o app não troca de destino sozinho.
- [ ] CA7: a tela avisa que a chave é pessoal e que o uso é cobrado na conta dela.
- [ ] CA8: na raiz, `typecheck`, `lint`, `test` e `build` passam; em `server/`, `typecheck` e `test` passam.

## Fora de escopo
- Escolher o modelo.
- Resposta em stream com a chave.
- Recorrer à chave quando a API própria falha.

## Plano técnico

### Contexto no código
- `server/src/analyze.ts`, `chat.ts`, `openrouter.ts`: pedidos ao modelo, reaproveitados pelo app.
- `src/main/analysis/client.ts` e `chat/client.ts`: recebem o `fetch`.
- `src/main/settings.ts` e `src/renderer/main/Home.tsx`: Configurações.

### Passos
1. Guardar a chave cifrada.
2. Responder os pedidos do serviço dentro do app quando houver chave.
3. Criar o campo e atualizar o `CLAUDE.md`.

### Como testar
- CA1, CA4 e CA7: salvar, reiniciar, apagar; testes do armazenamento.
- CA2, CA3, CA5 e CA6: testes com a rede falsa e uso com uma chave real.
- CA8: rodar as duas suítes.

## Pontos em aberto
- Uma chave digitada em um computador pode ser extraída por quem o controla. Para clientes, usar o serviço.
