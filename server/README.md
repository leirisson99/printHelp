# Serviço de análise

O backend que lê os prints com o Claude Haiku 5.5, via [OpenRouter](https://openrouter.ai), fica nesta pasta (o modelo pode ser trocado por `PRINTHELP_MODEL`).

```bash
cd server
npm install
cp .env.example .env   # preencha OPENROUTER_API_KEY e PRINTHELP_TOKENS
npm start
```

Enviar um print (cada chamada é cobrada na conta do OpenRouter):

```bash
curl -H "Authorization: Bearer SEU_TOKEN" -H "Content-Type: image/png" \
  --data-binary @print.png http://127.0.0.1:8787/v1/analyses
```

Resposta: `analysis` (`tela`, `erro` com `mensagem` e `codigo` ou `null`, `contexto`), `model` e `usage`. Falhas devolvem `error.code` e `error.message`.

O serviço não grava imagens e escuta só em `127.0.0.1`. O print passa pelo OpenRouter até o provedor do modelo; o pedido só aceita provedores sem retenção nem coleta de dados. Antes de expor na rede, coloque HTTPS na frente. O limite de pedidos fica em memória, então vale para uma única instância. Testes: `npm test` e `npm run typecheck` nesta pasta.

## Chat

`POST /v1/chat`, com `Content-Type: application/json`, recebe a análise e a conversa (até 20 mensagens, 2.000 caracteres por mensagem do cliente; a última é sempre do cliente):

```json
{
  "analysis": { "tela": "...", "erro": null, "contexto": "..." },
  "messages": [{ "role": "user", "content": "O que esse erro quer dizer?" }]
}
```

Resposta: `reply` (`resposta` e `precisaSuporte`), `model` e `usage`. O serviço não guarda a conversa: o app envia o histórico a cada pergunta. No app, **Pedir ajuda** analisa o print e abre o chat na mesma janela, com a captura ao lado. O botão **Falar com o suporte** gera um resumo para copiar; nada é enviado automaticamente. A conversa fica só na memória e termina quando a prévia fecha.

## Ligar o app ao serviço

O botão **Pedir ajuda** do editor lê `~/.config/printhelp/service.json` (no Windows, `%APPDATA%\printhelp\service.json`):

```json
{ "url": "http://127.0.0.1:8787", "token": "uma das credenciais de PRINTHELP_TOKENS" }
```

As variáveis `PRINTHELP_SERVICE_URL` e `PRINTHELP_SERVICE_TOKEN` têm prioridade sobre o arquivo. Fora do próprio computador, o endereço precisa ser HTTPS. Sem nenhum dos três destinos, o botão fica desabilitado.
