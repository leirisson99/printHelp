# 031 - Enviar sem tela de confirmação

**Depende de:** fase-5/030-guardar-a-captura-enviada
**Origem:** Pedido para remover os alertas do chat e da captura e ir direto ao chat.

## Problema
"Pedir ajuda" e o primeiro texto do chat exigem uma confirmação antes do envio.

## Objetivo
Um clique envia e leva ao chat.

## Critérios de aceite
- [ ] CA1: "Pedir ajuda" envia a imagem como está na tela e abre o chat na hora, com a espera, as etapas e um botão para cancelar.
- [ ] CA2: erro ou cancelamento no primeiro envio volta ao editor, com a mensagem de erro quando houver.
- [ ] CA3: os dois chats não pedem confirmação antes do primeiro texto.
- [ ] CA4: o destino do envio aparece ao passar o mouse sobre "Pedir ajuda".

Substitui os avisos exigidos nos cards 013 (envio da imagem), 016 (chat), 024 (CA6) e 027 (CA3).

## Fora de escopo
- A pergunta "Descartar a conversa?" ao fechar a janela.
- O aviso de que respostas de IA podem estar erradas.

## Plano técnico

### Contexto no código
- `src/renderer/preview/Preview.tsx`, `useAnalysis.ts`, `AnalysisPanel.tsx`, `HelpView.tsx`.
- `src/renderer/main/HelpChat.tsx`.

### Passos
1. Remover a etapa de confirmação e enviar no clique.
2. Mostrar a espera no chat.

### Como testar
- CA1 a CA4: pedir ajuda, cancelar, parar a API e usar os dois chats.

## Pontos em aberto
- Sem o aviso, o cliente não é lembrado de conferir senhas e dados pessoais antes de enviar. Avaliar antes de usar com clientes.
