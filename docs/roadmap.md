# PrintHelp - Plano das próximas fases

Situação em 28/11/2026. Este documento diz o que falta, em que ordem sugerimos fazer e o que precisa ser decidido antes. Os cards detalhados de cada fase são escritos quando ela for começar, para refletir as decisões tomadas até lá. A numeração continua do último card existente (022).

## Onde estamos

O cliente captura a tela no Ubuntu, confere, anota, esconde dados, pede ajuda e conversa com um assistente. O assistente **ainda não conhece os sistemas da empresa**: explica o que vê e encaminha para o suporte.

| Fase | Situação |
|---|---|
| 1. Captura de tela | Funciona no Ubuntu (Wayland). Windows incompleto |
| 2. Anotação | Pronta |
| 3. Leitura da tela por IA | Pronta. Qualidade não medida |
| 4. Base de conhecimento | Não começada |
| 5. Chat e suporte | Chat pronto. O suporte é um resumo que o cliente copia |
| 6. Tutoriais em PDF | Não começada |
| 7. Painel de métricas | Não começada |

O app só funciona em ambiente de teste: o serviço roda na própria máquina e há uma credencial única.

## Ordem sugerida

| Ordem | Entrega | Por que nesta posição |
|---|---|---|
| 0 | Fechar o que está aberto | Evita construir sobre algo não conferido |
| 1 | Fase 4: base de conhecimento | É o que faz o produto responder de verdade |
| 2 | Suporte humano integrado | Fecha o caminho quando a IA não resolve |
| 3 | Windows | Necessário se os clientes usam Windows |
| 4 | Preparar para clientes | Obrigatório antes de qualquer uso real |
| 5 | Fase 7: métricas | Só faz sentido com uso real |
| 6 | Fase 6: tutoriais em PDF | Uso interno; não bloqueia o cliente |

Se a maioria dos clientes usa Windows, o item 3 deve passar à frente do 1.

## 0. Fechar o que está aberto

- Percorrer os testes manuais ainda em branco em `docs/manual-tests.md`.
- Card 012 (existente): medir a qualidade da leitura com telas reais, sem dados de clientes. **Fazer antes da fase 4**: se a leitura errar a tela ou o código do erro, a busca na base também erra.
- Atualizar o `CLAUDE.md`, que ainda descreve pontos já mudados (itens da bandeja, atalho, cópia para a área de transferência).
- Levar o trabalho para a `main` por pull request; hoje está na branch `feat/analise`.

## 1. Fase 4: base de conhecimento

**Resultado:** o assistente responde com base nos FAQs, manuais e erros conhecidos da empresa, citando a fonte, e diz que não sabe quando a base não cobre o caso.

| Card | Entrega | Depende de |
|---|---|---|
| 023 | Colocar documentos na base: formato definido, importação e atualização, com um conjunto inicial pequeno | decisões abaixo |
| 024 | Buscar na base a partir da tela e do código de erro identificados | 023 |
| 025 | Resposta do chat usando os trechos encontrados, com a fonte visível, e "não sei" quando nada se aplica | 024 |
| 026 | Medir as respostas com um conjunto de perguntas e respostas esperadas | 025 |
| 027 | Atualizar a base sem programador | 023 |

**Abordagem sugerida:** a base fica no serviço (`server/`), nunca no app. Começar com busca por código de erro e por palavras, sem *embeddings* (busca por significado), e acrescentá-los só se a medição do card 026 mostrar perguntas não encontradas. Isso evita um fornecedor a mais no começo.

**Decidir antes:**
- Onde estão os FAQs, manuais e erros conhecidos hoje, e em que formato?
- Quantos documentos são e com que frequência mudam?
- Quem mantém o conteúdo e aprova o que o cliente pode ver?
- Há conteúdo que só alguns clientes podem ver?
- Os documentos podem ser enviados ao provedor do modelo?

## 2. Suporte humano integrado

**Resultado:** o cliente abre o atendimento já com o resumo e o print, sem copiar e anexar à mão.

| Card | Entrega | Depende de |
|---|---|---|
| 028 | Abrir o canal de suporte já com o resumo preenchido | canal definido |
| 029 | Anexar o print (já pixelado) ao pedido, com confirmação do cliente | 028 |

O card 017 (existente) já está atendido no que diz respeito ao resumo para copiar.

**Decidir antes:**
- O cliente fala com o suporte por e-mail, WhatsApp ou sistema de chamados? Qual?
- O que o suporte precisa receber para não perguntar de novo?

## 3. Windows

**Resultado:** o mesmo fluxo funciona nos computadores com Windows.

- Card 005 (existente): testar tela inteira e janela em um Windows.
- Card 006 (existente): captura de área, ainda não implementada. É o modo principal.
- Card 007 (existente): gerar e testar o instalador.
- Conferir no Windows o que foi construído depois: barra de título própria, bandeja, tela inicial, atalho e cópia.

**Decidir antes:**
- Quais versões do Windows e quais escalas de tela os clientes usam?
- Há uma máquina ou VM para os testes?

## 4. Preparar para clientes

**Resultado:** dá para instalar no computador de um cliente com segurança.

| Card | Entrega |
|---|---|
| 030 | Serviço hospedado, com HTTPS, registros e limite de gasto |
| 031 | Credencial por cliente ou usuário, que possa ser revogada. Substitui o token único guardado em arquivo |
| 032 | Configuração do app sem editar arquivos à mão |
| 033 | Privacidade: texto dos avisos, retenção das capturas no computador e exclusão pelo cliente |
| 034 | Identidade do produto: nome, ícone, `appId`, mantenedor e assinatura do instalador no Windows |
| 035 | Atualização do app |
| 036 | Dependências com alerta de segurança, principalmente as do `dbus-next` |

**Decidir antes:**
- Onde hospedar e quem opera o serviço?
- Como o cliente é identificado?
- Quem responde pela LGPD? O print pode conter dados pessoais e passa pelo servidor, pelo OpenRouter e pelo provedor do modelo.
- Qual o gasto mensal aceitável com o modelo?
- Nome definitivo do produto.

## 5. Fase 7: painel de métricas

**Resultado:** a equipe vê quanto o produto é usado, o que resolve e quanto custa.

| Card | Entrega | Depende de |
|---|---|---|
| 037 | Registrar eventos no serviço, sem imagem nem texto das conversas, incluindo "Sim/Não resolveu" | 030 |
| 038 | Painel interno: usos, taxa de resolução, erros mais frequentes, encaminhamentos e custo | 037 |

Hoje a resposta a "Isso resolveu?" não é guardada.

**Decidir antes:**
- Quais perguntas o painel precisa responder?
- Quem pode vê-lo?
- O cliente precisa ser avisado ou consentir com o registro?

## 6. Fase 6: tutoriais em PDF

**Resultado:** a equipe interna transforma capturas anotadas em um passo a passo em PDF.

| Card | Entrega | Depende de |
|---|---|---|
| 039 | Juntar várias capturas em ordem, com um texto por passo, e exportar em PDF | nenhum |
| 040 | Sugestão do texto de cada passo pela IA, revisada por uma pessoa | 039 |
| 041 | Publicar o tutorial na base de conhecimento | 039, 023 |

O editor atual já tem numeração de passos e pixelado, que podem ser reaproveitados.

**Decidir antes:**
- Quem cria os tutoriais, e é no mesmo app ou em uma ferramenta separada?
- Existe um modelo visual da empresa para o PDF?

## Próximo passo

1. Responder às decisões da fase 4 e ao canal de suporte.
2. Confirmar a ordem, em especial a posição do Windows.
3. Reunir telas de exemplo para o card 012.
4. Só então escrever os cards 023 em diante.
