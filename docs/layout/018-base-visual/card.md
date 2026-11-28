# 018 - Base visual do layout

**Depende de:** nenhum
**Origem:** Layout do Claude Design: https://claude.ai/artifact/A6BWyVaT2GtuaqwcVUPF8s (arquivos `project/*.dc.html`)

## Problema
As janelas usam o visual padrão do navegador, diferente do layout definido para o produto.

## Objetivo
A prévia e o chat usam as cores, fontes e estilos de botões e campos do layout, em tema claro e escuro.

## Critérios de aceite
- [ ] CA1: as cores de fundo, superfície, borda, texto e destaque são as do layout, nos temas claro e escuro
- [ ] CA2: o tema segue o do sistema
- [ ] CA3: as fontes Inter e JetBrains Mono vêm dentro do app, sem acesso à internet
- [ ] CA4: há três estilos de botão (principal, secundário e discreto), com foco visível pelo teclado e aparência de desabilitado
- [ ] CA5: a prévia e o chat continuam com o mesmo comportamento
- [ ] CA6: `npm run typecheck`, `npm run lint` e `npm run test` passam

## Fora de escopo
- Reorganizar as telas (cards 019 e 020).
- Barra de título própria.

## Decisões que valem para o redesenho
- Atalho continua Ctrl+Alt+P; o botão "Copiar" é mantido.
- Barra de título do sistema, não a desenhada.
- Tema claro ou escuro seguindo o sistema.
- Os avisos antes de enviar dados são mantidos, mesmo não aparecendo no desenho.

## Plano técnico

### Contexto no código
- `src/renderer/preview/preview.css` e `src/renderer/chat/chat.css`: estilos atuais.
- `src/renderer/preview/index.html` e `chat/index.html`: a política de segurança só permite recursos locais.

### Passos
1. Criar o tema compartilhado em `src/renderer/shared/` (novo).
2. Incluir as fontes como pacote do projeto.
3. Aplicar o tema às duas janelas.

### Como testar
- CA1 e CA2: alternar o tema do sistema com as janelas abertas.
- CA3: abrir sem internet e conferir o pacote gerado.
- CA4: navegar com Tab.
- CA5: repetir o roteiro das fases 2, 3 e 5.
- CA6: rodar os três comandos.
