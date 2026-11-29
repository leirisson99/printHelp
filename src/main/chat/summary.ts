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

function apiMessage({ role, content, attachment, avisos, passos, bomSaber }: ChatMessage): string {
  const who = role === 'user' ? 'Cliente' : 'Assistente'
  return [
    `${who}: ${attachment ? '(nova captura enviada)' : content}`,
    ...(avisos ?? []).map((aviso) => `Aviso: ${aviso}`),
    ...(passos ?? []).map(({ titulo, descricao, caminho }, index) =>
      [`${index + 1}. ${titulo}`, descricao, caminho.join(' > ')].filter(Boolean).join(' - ')
    ),
    ...(bomSaber ?? []).map((item) => `Bom saber: ${item}`)
  ].join('\n')
}

/** The summary when there is no reading of the screen: own API or conversation without a print. */
export function apiSummary(messages: ChatMessage[], now: Date, withPrint = true): string {
  return [
    'Pedido de suporte - PrintHelp',
    `Data: ${now.toLocaleString('pt-BR')}`,
    '',
    'Conversa:',
    messages.map(apiMessage).join('\n\n'),
    ...(withPrint ? ['', 'Anexe o print a esta mensagem.'] : [])
  ].join('\n')
}
