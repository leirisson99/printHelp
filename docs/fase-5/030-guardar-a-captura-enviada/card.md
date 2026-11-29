# 030 - Guardar a captura enviada no "Pedir ajuda"

**Depende de:** fase-5/029-texto-da-resposta-aos-poucos
**Origem:** Relato de que as capturas recentes não atualizavam.

## Problema
A captura só é salva com "Confirmar" ou "Copiar". Quem pede ajuda e fecha a janela perde a imagem, e ela não aparece em "Recentes".

## Objetivo
O que foi enviado para pedir ajuda fica nas capturas.

## Critérios de aceite
- [ ] CA1: ao enviar no "Pedir ajuda", a imagem é salva como foi enviada (com marcações e pixelado, nunca o original) e aparece em "Recentes".
- [ ] CA2: fechar, cancelar ou refazer depois do envio não apaga a captura salva.
- [ ] CA3: confirmar depois substitui a imagem pela final, sem duplicar.
- [ ] CA4: sem pedir ajuda, captura não confirmada continua sendo descartada.
- [ ] CA5: falha ao salvar a cópia é registrada no log e não impede o pedido de ajuda.
- [ ] CA6: a conversa continua sem ser gravada.

## Fora de escopo
- Salvar as capturas anexadas durante a conversa.
- Salvar a análise de capturas não confirmadas.
- Excluir capturas pela tela inicial.

## Plano técnico

### Contexto no código
- `src/main/storage.ts`: `saveCapture`, `discardCapture`.
- `src/main/windows/preview.ts`: recebe o envio do "Pedir ajuda".
- `src/main/index.ts`: atualiza a tela inicial e a bandeja.

### Passos
1. Salvar uma cópia sem mover o arquivo temporário.
2. Chamar essa função no envio e atualizar a tela inicial.

### Como testar
- CA1 a CA4: teste unitário do armazenamento e uso do app.
- CA5 e CA6: conferir o log e a pasta das capturas.
