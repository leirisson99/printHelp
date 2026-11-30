import { describe, expect, it } from 'vitest'
import { parseApiAddress } from './apiAddress'

describe('parseApiAddress', () => {
  it.each([
    ['', '', null],
    ['', '8000', null],
    ['http://127.0.0.1', '8000', 'http://127.0.0.1:8000'],
    ['http://127.0.0.1:8000/', '', 'http://127.0.0.1:8000'],
    ['http://localhost:8000', '8000', 'http://localhost:8000'],
    ['https://exemplo.com/base/', '', 'https://exemplo.com/base'],
    ['https://exemplo.com', '443', 'https://exemplo.com']
  ])('accepts %s with port %s', (url, port, address) => {
    expect(parseApiAddress({ url, port })).toEqual({ address })
  })

  it.each([
    ['127.0.0.1', '8000'],
    ['http://192.168.0.10', '8000'],
    ['ftp://127.0.0.1', ''],
    ['http://127.0.0.1', '99999'],
    ['http://127.0.0.1', '0'],
    ['http://127.0.0.1', '8e3'],
    ['http://127.0.0.1:9000', '8000'],
    ['https://a:b@exemplo.com', ''],
    ['https://exemplo.com?x=1', '']
  ])('refuses %s with port %s', (url, port) => {
    expect(parseApiAddress({ url, port })).toHaveProperty('error')
  })
})
