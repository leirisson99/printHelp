import type { ChatMessage } from '../../shared/chat'
import type { Analysis } from '../../shared/preview'

/** Text the client reviews, copies and sends to the human support. Nothing is sent by the app. */
export function supportSummary(analysis: Analysis, messages: ChatMessage[], now: Date): string {
  const error = analysis.erro
    ? [analysis.erro.codigo, analysis.erro.mensagem].filter(Boolean).join(': ')
    : 'Nenhum erro identificado'
  const conversation = messages.length
    ? messages
        .map(({ role, content }) => `${role === 'user' ? 'Cliente' : 'Assistente'}: ${content}`)
        .join('\n\n')
    : 'Sem conversa com o assistente.'

  return [
    'Pedido de suporte - PrintHelp',
    `Data: ${now.toLocaleString('pt-BR')}`,
    '',
    `Tela: ${analysis.tela}`,
    `Erro: ${error}`,
    `Contexto: ${analysis.contexto}`,
    '',
    'Conversa:',
    conversation,
    '',
    'Anexe o print a esta mensagem.'
  ].join('\n')
}
