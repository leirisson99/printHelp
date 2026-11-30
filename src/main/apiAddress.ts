import { isAllowedUrl } from './analysis/config'

export interface ApiSettings {
  /** Empty when there is no own API. */
  url: string
  /** Empty to use the port in the URL, or the default of the protocol. */
  port: string
}

export type ParsedAddress = { address: string | null } | { error: string }

/**
 * The address requests go to: null without a URL, or the reason it was refused. HTTPS only;
 * plain HTTP is accepted just for this computer.
 */
export function parseApiAddress({ url, port }: ApiSettings): ParsedAddress {
  if (!url) return { address: null }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return { error: 'Endereço inválido. Exemplo: http://127.0.0.1' }
  }
  if (!isAllowedUrl(url)) {
    return { error: 'Use HTTPS. HTTP só é aceito para este computador (127.0.0.1 ou localhost).' }
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    return { error: 'Informe só o endereço, sem usuário, senha, "?" ou "#".' }
  }
  if (port) {
    const number = Number(port)
    if (!/^\d+$/.test(port) || number < 1 || number > 65535) {
      return { error: 'A porta deve ser um número de 1 a 65535.' }
    }
    if (parsed.port && Number(parsed.port) !== number) {
      return { error: 'A URL já tem outra porta. Deixe apenas uma.' }
    }
    parsed.port = port
  }
  return { address: parsed.href.replace(/\/+$/, '') }
}
