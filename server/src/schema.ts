import { z } from 'zod'

/** What the service returns for a screenshot. Field names are in pt-BR, like the values. */
export const analysisSchema = z.strictObject({
  tela: z.string().describe('Qual sistema, programa ou tela aparece na imagem'),
  erro: z
    .strictObject({
      mensagem: z
        .string()
        .describe('Somente o texto da mensagem de erro, como aparece, sem comentários'),
      codigo: z.string().nullable().describe('Código do erro visível, ou null')
    })
    .nullable()
    .describe('null quando nada visível impede ou atrapalha o que a pessoa está fazendo'),
  contexto: z.string().describe('O que a pessoa parecia estar fazendo, com base no que é visível')
})

export type Analysis = z.infer<typeof analysisSchema>
