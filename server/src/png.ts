import { ServiceError } from './errors.ts'

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
// Largest side the API accepts
const MAX_SIDE = 8000

/** Rejects anything that is not a PNG the model can receive, before paying for a call. */
export function checkPng(data: Buffer): void {
  if (data.length < 24 || !data.subarray(0, 8).equals(SIGNATURE)) {
    throw new ServiceError('invalid_image')
  }
  const width = data.readUInt32BE(16)
  const height = data.readUInt32BE(20)
  if (width === 0 || height === 0) throw new ServiceError('invalid_image')
  if (width > MAX_SIDE || height > MAX_SIDE) throw new ServiceError('image_too_large')
}
