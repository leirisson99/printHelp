# 010 - Escrever texto no print

**Depende de:** fase-2/008-marcar-com-formas
**Origem:** CLAUDE.md (Etapa 2: Anotação)

## Problema
Formas apontam onde olhar, mas não explicam a dúvida. O cliente precisa descrever o problema sobre a própria imagem.

## Objetivo
O cliente escreve textos curtos sobre o print, na posição que escolher, antes de confirmar.

## Critérios de aceite
- [ ] CA1: a barra de ferramentas da prévia tem "Texto".
- [ ] CA2: clicando na imagem, abre um campo de digitação naquele ponto, na cor selecionada.
- [ ] CA3: Enter ou clique fora confirma o texto; Shift+Enter quebra a linha.
- [ ] CA4: enquanto o campo está aberto, Esc descarta só o texto, sem fechar a prévia.
- [ ] CA5: enquanto o campo está aberto, Ctrl+Z desfaz a digitação, não as marcações.
- [ ] CA6: texto vazio ou só com espaços não cria marcação.
- [ ] CA7: o texto aceita acentos e `ç`, inclusive digitados com tecla morta.
- [ ] CA8: texto perto da borda direita ou inferior continua inteiro dentro da imagem.
- [ ] CA9: o texto é legível sobre fundo claro e escuro e mantém tamanho proporcional à imagem, não à janela.
- [ ] CA10: "Confirmar" e "Copiar" incluem o texto digitado, na posição vista na prévia, mesmo com o campo ainda aberto.
- [ ] CA11: "Desfazer" e "Refazer marcação" funcionam com textos, na mesma ordem das outras marcações.
- [ ] CA12: `npm run typecheck`, `npm run lint` e `npm run test` passam.

## Fora de escopo
- Editar ou mover um texto já confirmado.
- Escolha de fonte, tamanho, negrito ou alinhamento.

## Plano técnico

### Contexto no código
- `src/renderer/preview/Preview.tsx`: o ouvinte de `keydown` cancela a prévia com Esc; precisa ignorar a tecla enquanto o campo de texto está aberto.
- `src/renderer/preview/preview.css`: estilos da janela.
- `src/renderer/preview/index.html`: a política de segurança só permite recursos locais, então não usar fontes externas.
- Barra de ferramentas, canvas, cores e histórico de marcações são criados no card 008.

### Passos
1. Incluir o texto no modelo de marcações e no histórico, com testes.
2. Criar o campo de digitação posicionado sobre o canvas (novo).
3. Desenhar o texto no canvas com fonte do sistema, contorno de contraste e tamanho relativo à imagem.
4. Ajustar a posição para o texto não sair da imagem.
5. Atualizar `docs/manual-tests.md`.

### Como testar
- CA1 e CA2: selecionar "Texto" e clicar na imagem.
- CA3 a CA6: percorrer Enter, Shift+Enter, clique fora, Esc, Ctrl+Z e texto em branco.
- CA7: digitar "ação, você, até".
- CA8: escrever um texto longo junto às bordas.
- CA9: escrever sobre áreas claras e escuras, com a janela pequena e grande.
- CA10: confirmar com o campo aberto e abrir o PNG.
- CA11: usar desfazer e refazer.
- CA12: rodar os três comandos.

## Pontos em aberto
- Tamanho do texto em relação à imagem, a validar no teste manual.
- Precisa de um limite de caracteres?
