# 025 - Vídeos, FAQ e perguntas relacionadas na resposta

**Depende de:** fase-5/024-chat-pela-api-propria
**Origem:** Ideia descrita na conversa: o chat usar o comportamento de uma API própria, que devolve vídeos, FAQ e perguntas relacionadas.

## Problema
Quando o chat usa a API própria (endereço configurado nas Configurações), a conversa mostra o texto, os avisos, os passos e o "bom saber". Os trechos de vídeo, o FAQ e as perguntas relacionadas que a API devolve são descartados.

## Objetivo
O usuário vê o FAQ, abre o vídeo no momento certo e segue para uma pergunta relacionada.

## Dados da API
Campos usados da resposta:

```json
{
  "passos": [{ "titulo": "...", "descricao": "", "caminho": ["..."], "momento_start": 252.0 }],
  "momentos": [
    { "video_id": "id_do_video", "titulo": "Título", "youtube_id": "abc123", "start": 252.0, "end": 278.0,
      "quote": "frase dita no vídeo", "rotulo": "o que o momento mostra", "youtube_url": "https://..." }
  ],
  "faq": { "faq_id": "faq_x", "titulo": "...", "pergunta": "...", "passos": ["..."] },
  "faqs_relacionados": [],
  "perguntas_relacionadas": []
}
```

## Critérios de aceite
- [ ] CA1: abaixo do texto da resposta aparece cada item de `momentos`, com título, rótulo, a frase do vídeo e o instante inicial em minutos e segundos (252 vira `4:12`).
- [ ] CA2: clicar em um momento abre `youtube_url` no navegador do sistema; o app não toca vídeo nem navega para fora.
- [ ] CA3: só são abertos endereços HTTPS do YouTube (`youtube.com`, `www.youtube.com`, `youtu.be`). Qualquer outro aparece sem link e não é aberto.
- [ ] CA4: quando há `faq`, ele aparece com título, pergunta e passos.
- [ ] CA5: os itens de `faqs_relacionados` são listados.
- [ ] CA6: clicar em uma pergunta relacionada coloca o texto no campo, sem enviar; textos acima de 500 caracteres são cortados no limite.
- [ ] CA7: partes ausentes ou vazias não aparecem, e um item em formato inesperado é ignorado sem impedir o restante da resposta.
- [ ] CA8: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Tocar o vídeo dentro do app ou mostrar miniaturas (exigiria carregar conteúdo externo).
- Incluir vídeos e FAQ no resumo para o suporte.
- Mudanças no chat com o Claude.

## Plano técnico

### Contexto no código
- `src/renderer/preview/HelpView.tsx`: onde a conversa é mostrada.
- `src/shared/chat.ts`: `ChatMessage`, que o card anterior estende para a resposta da API.
- `src/main/windows/preview.ts`: `setWindowOpenHandler` recusa novas janelas e `will-navigate` é bloqueado; abrir um link exige um canal próprio.
- `src/main/ipc.ts` e `src/preload/index.ts`: IPC tipado; o main valida o que vem do renderer.
- `src/main/windows/home.ts`: já usa `shell`, do Electron.
- `src/renderer/preview/index.html`: a política de conteúdo só permite imagens locais.

### Passos
1. Conferir em `/openapi.json` o formato de `faqs_relacionados` e `perguntas_relacionadas`.
2. Validar e levar os campos até a mensagem da conversa, no cliente da API própria.
3. Criar o canal para abrir links, com a lista de domínios conferida no main e testes.
4. Mostrar momentos, FAQ e perguntas relacionadas em `HelpView`.
5. Atualizar `docs/manual-tests.md`.

### Como testar
Os testes manuais precisam da API rodando.

- CA1 e CA2: fazer uma pergunta que devolva vídeo e clicar nele.
- CA3: teste unitário com `http://`, outro domínio, `youtube.com.exemplo.com` e `file://`.
- CA4 a CA6: perguntar algo que devolva FAQ e perguntas relacionadas.
- CA7: teste unitário com campos ausentes e itens inválidos.
- CA8: rodar os três comandos.

## Pontos em aberto
- O formato dos itens de `faqs_relacionados` e `perguntas_relacionadas` não foi informado (o exemplo traz listas vazias).
- O `momento_start` de um passo deve virar um link para o vídeo? Não há indicação de qual vídeo quando há mais de um momento.
