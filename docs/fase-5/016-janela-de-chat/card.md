# 016 - Chat ao lado da imagem

**Depende de:** fase-5/015-servico-de-chat, fase-3/013-analisar-na-previa
**Origem:** CLAUDE.md (Etapa 5: Chat do cliente + escalar para o suporte humano)

## Problema
Depois da análise, o cliente só vê o resumo. Se continuar com dúvida, não tem onde perguntar.

## Objetivo
A partir de um print analisado, o cliente abre uma conversa e tira dúvidas.

## Critérios de aceite
- [ ] CA1: quando há uma análise atual na prévia, aparece o botão "Tirar dúvida"; sem análise, ou com ela desatualizada, não.
- [ ] CA2: o botão abre o chat na própria janela, com a captura ao lado (layout do card layout/020).
- [ ] CA3: a janela avisa que as respostas são geradas por IA, podem estar erradas e ainda não consultam os manuais da empresa.
- [ ] CA4: a janela avisa que o texto digitado é enviado para fora do computador, antes do primeiro envio.
- [ ] CA5: Enter envia, Shift+Enter quebra a linha, mensagem vazia não é enviada e não há segundo envio enquanto se espera a resposta.
- [ ] CA6: as mensagens aparecem em ordem, como texto simples, e a janela rola até a mais recente.
- [ ] CA7: falha ou falta de conexão mostram mensagem em português, mantêm o que foi digitado e permitem tentar de novo.
- [ ] CA8: ao atingir o limite de mensagens, o cliente é avisado e o campo é desabilitado.
- [ ] CA9: fechar a barra lateral e reabrir mantém a conversa; digitar nela não fecha a prévia nem desfaz marcações.
- [ ] CA10: a conversa termina quando a prévia fecha; nada dela é gravado no computador.
- [ ] CA11: com uma conversa em andamento, "Confirmar", "Copiar", "Cancelar" e "Refazer" perguntam antes.
- [ ] CA12: a imagem não é enviada pelo chat. Uma nova captura pode ser adicionada à conversa: o cliente pode pixelar antes, é avisado do envio, o app a analisa e só o texto da leitura entra no chat. Ela não é salva no histórico.
- [ ] CA13: o chat segue as regras de segurança do app e não faz chamadas de rede; o envio parte do processo principal.
- [ ] CA14: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Abrir o chat sem um print analisado.
- Histórico de conversas.
- Contato com o suporte humano (card 017).

## Plano técnico

### Contexto no código
- `src/renderer/preview/useAnalysis.ts` e `AnalysisPanel.tsx`: estado e exibição da análise, inclusive a marca de desatualizada.
- `src/main/analysis/session.ts`: guarda a última análise e o hash da imagem.
- `src/main/analysis/client.ts` e `config.ts`: chamada ao serviço e sua configuração.
- `src/main/windows/preview.ts` e `webPreferences.ts`: como criar uma janela segura.
- `src/main/ipc.ts`, `src/preload/index.ts`, `src/shared/preview.ts`: canais tipados.

### Passos
1. Criar o cliente de chat no processo principal (novo), com tempo limite e cancelamento.
2. Criar a barra lateral do chat em `src/renderer/preview/` (novo) e os canais.
3. Adicionar o botão no painel da análise.
4. Manter a conversa só na memória do processo principal.
5. Testar com serviço simulado e atualizar `docs/manual-tests.md` e o `README.md`.

### Como testar
- CA1 e CA2: analisar, desenhar em seguida e observar o botão.
- CA3 e CA4: abrir o chat.
- CA5 e CA6: enviar mensagens curtas, longas e com várias linhas.
- CA7: parar o serviço e enviar.
- CA8: teste unitário do limite.
- CA9 a CA11: fechar e reabrir a barra, usar Esc nela e tentar fechar a prévia com conversa.
- CA12 e CA13: revisar o que o serviço de teste recebe e o código.
- CA14: rodar os três comandos.

## Pontos em aberto
- Texto dos avisos, a validar com quem cuida de privacidade.
