export type ErrorCode =
  | 'unauthorized'
  | 'not_found'
  | 'invalid_image'
  | 'image_too_large'
  | 'invalid_request'
  | 'request_too_large'
  | 'rate_limited'
  | 'refused'
  | 'invalid_model_response'
  | 'model_busy'
  | 'model_timeout'
  | 'model_error'
  | 'internal_error'

const ERRORS: Record<ErrorCode, { status: number; message: string }> = {
  unauthorized: { status: 401, message: 'Credencial ausente ou inválida.' },
  not_found: { status: 404, message: 'Endereço não encontrado.' },
  invalid_image: { status: 415, message: 'Envie uma imagem PNG válida.' },
  image_too_large: { status: 413, message: 'A imagem passa do tamanho permitido.' },
  invalid_request: { status: 400, message: 'Pedido em formato inválido.' },
  request_too_large: { status: 413, message: 'O pedido passa do tamanho permitido.' },
  rate_limited: { status: 429, message: 'Muitos pedidos. Aguarde um momento.' },
  refused: { status: 422, message: 'O modelo não pôde atender este pedido.' },
  invalid_model_response: { status: 502, message: 'A resposta veio em um formato inválido.' },
  model_busy: { status: 503, message: 'O serviço está ocupado. Tente novamente.' },
  model_timeout: { status: 504, message: 'A resposta demorou demais.' },
  model_error: { status: 502, message: 'Falha ao consultar o modelo.' },
  internal_error: { status: 500, message: 'Erro interno.' }
}

/** A failure with a status and a message that are safe to send to the client. */
export class ServiceError extends Error {
  readonly code: ErrorCode
  readonly status: number

  constructor(code: ErrorCode, options?: { cause?: unknown }) {
    super(ERRORS[code].message, options)
    this.code = code
    this.status = ERRORS[code].status
  }
}
