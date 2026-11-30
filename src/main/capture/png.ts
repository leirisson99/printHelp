const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

/** Reads the pixel size from the PNG header (IHDR is always the first chunk). */
export function readPngSize(png: Buffer): { width: number; height: number } {
  if (png.length < 24 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('File is not a valid PNG')
  }
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
}
