import zlib from 'node:zlib';

/**
 * Paeth predictor according to RFC 2083 Section 6.6.
 * Computes a simple linear function of the three neighboring bytes (a, b, c),
 * then chooses as predictor whichever neighbor is closest to the value of the function.
 */
function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Validates and calculates ITU-R BT.601 average luminance for a PNG image buffer.
 * Fully compliant with RFC 2083 with ZERO external dependencies (uses native node:zlib).
 *
 * Supported formats:
 * - Color types: 0 (Grayscale), 2 (RGB), 3 (Indexed), 4 (Grayscale+Alpha), 6 (RGBA)
 * - Bit depths: 1, 2, 4, 8, 16
 * - Filter types: 0 (None), 1 (Sub), 2 (Up), 3 (Average), 4 (Paeth)
 *
 * @param buf PNG byte buffer
 * @returns Average luminance in range [0.0, 255.0], or null if buffer is invalid,
 *          non-PNG, truncated, or unsupported (e.g. Adam7 interlaced).
 */
export function calculatePngLuminance(buf: Buffer): number | null {
  try {
    if (!Buffer.isBuffer(buf) || buf.length < 8) {
      return null;
    }

    // 1. Verify PNG 8-byte signature: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
    const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    for (let i = 0; i < 8; i++) {
      if (buf[i] !== PNG_SIGNATURE[i]) {
        return null;
      }
    }

    // 2. Chunk Traversal
    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    let compressionMethod = 0;
    let filterMethod = 0;
    let interlaceMethod = 0;
    let hasIhdr = false;
    let palette: Buffer | null = null;
    const idatChunks: Buffer[] = [];

    while (offset + 8 <= buf.length) {
      const chunkLen = buf.readUInt32BE(offset);
      const chunkType = buf.toString('ascii', offset + 4, offset + 8);
      const dataOffset = offset + 8;
      const nextOffset = dataOffset + chunkLen + 4; // Skip 4-byte CRC

      if (nextOffset > buf.length) {
        return null; // Truncated chunk
      }

      if (chunkType === 'IHDR') {
        if (chunkLen < 13 || hasIhdr) return null;
        width = buf.readUInt32BE(dataOffset);
        height = buf.readUInt32BE(dataOffset + 4);
        bitDepth = buf.readUInt8(dataOffset + 8);
        colorType = buf.readUInt8(dataOffset + 9);
        compressionMethod = buf.readUInt8(dataOffset + 10);
        filterMethod = buf.readUInt8(dataOffset + 11);
        interlaceMethod = buf.readUInt8(dataOffset + 12);
        hasIhdr = true;
      } else if (chunkType === 'PLTE') {
        palette = buf.subarray(dataOffset, dataOffset + chunkLen);
      } else if (chunkType === 'IDAT') {
        idatChunks.push(buf.subarray(dataOffset, dataOffset + chunkLen));
      } else if (chunkType === 'IEND') {
        break;
      }

      offset = nextOffset;
    }

    // 3. IHDR Validation
    if (!hasIhdr || width <= 0 || height <= 0) return null;
    if (compressionMethod !== 0 || filterMethod !== 0) return null;
    if (interlaceMethod !== 0) return null; // Interlacing (Adam7) not supported for luminance guard

    let channels = 0;
    switch (colorType) {
      case 0: // Grayscale (bit depths 1, 2, 4, 8, 16)
        if (![1, 2, 4, 8, 16].includes(bitDepth)) return null;
        channels = 1;
        break;
      case 2: // RGB (bit depths 8, 16)
        if (![8, 16].includes(bitDepth)) return null;
        channels = 3;
        break;
      case 3: // Indexed-color (bit depths 1, 2, 4, 8)
        if (![1, 2, 4, 8].includes(bitDepth)) return null;
        channels = 1;
        break;
      case 4: // Grayscale + Alpha (bit depths 8, 16)
        if (![8, 16].includes(bitDepth)) return null;
        channels = 2;
        break;
      case 6: // RGBA (bit depths 8, 16)
        if (![8, 16].includes(bitDepth)) return null;
        channels = 4;
        break;
      default:
        return null;
    }

    if (colorType === 3 && !palette) {
      return null;
    }

    // 4. Decompress IDAT scanlines
    if (idatChunks.length === 0) return null;
    let uncompressed: Buffer;
    try {
      uncompressed = zlib.inflateSync(Buffer.concat(idatChunks));
    } catch {
      return null;
    }

    // 5. Bytes-per-pixel and rowBytes calculation according to RFC 2083
    const bpp = Math.max(1, Math.ceil((bitDepth * channels) / 8));
    const rowBytes = Math.ceil((width * channels * bitDepth) / 8);

    if (uncompressed.length < height * (1 + rowBytes)) {
      return null;
    }

    // 6. Scanline Defiltering & ITU-R BT.601 Luminance Accumulation
    const prevRow = new Uint8Array(rowBytes);
    const currRow = new Uint8Array(rowBytes);
    let totalLuminance = 0;

    for (let y = 0; y < height; y++) {
      const rowStart = y * (1 + rowBytes);
      const filterType = uncompressed[rowStart];
      const dataStart = rowStart + 1;

      for (let i = 0; i < rowBytes; i++) {
        const filtX = uncompressed[dataStart + i];
        const a = i >= bpp ? currRow[i - bpp] : 0;
        const b = prevRow[i];
        const c = i >= bpp ? prevRow[i - bpp] : 0;

        let reconX: number;
        switch (filterType) {
          case 0: // None
            reconX = filtX;
            break;
          case 1: // Sub
            reconX = (filtX + a) & 0xff;
            break;
          case 2: // Up
            reconX = (filtX + b) & 0xff;
            break;
          case 3: // Average
            reconX = (filtX + Math.floor((a + b) / 2)) & 0xff;
            break;
          case 4: // Paeth
            reconX = (filtX + paethPredictor(a, b, c)) & 0xff;
            break;
          default:
            return null; // Unknown filter type
        }
        currRow[i] = reconX;
      }

      // Calculate pixel luminance for current row
      if (bitDepth === 8) {
        if (colorType === 2) {
          // RGB (24-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 3;
            totalLuminance += 0.299 * currRow[px] + 0.587 * currRow[px + 1] + 0.114 * currRow[px + 2];
          }
        } else if (colorType === 6) {
          // RGBA (32-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 4;
            totalLuminance += 0.299 * currRow[px] + 0.587 * currRow[px + 1] + 0.114 * currRow[px + 2];
          }
        } else if (colorType === 0) {
          // Grayscale (8-bit)
          for (let x = 0; x < width; x++) {
            totalLuminance += currRow[x];
          }
        } else if (colorType === 4) {
          // Grayscale + Alpha (16-bit)
          for (let x = 0; x < width; x++) {
            totalLuminance += currRow[x * 2];
          }
        } else if (colorType === 3) {
          // Indexed-color (8-bit palette indices)
          const plt = palette!;
          for (let x = 0; x < width; x++) {
            const idx = currRow[x];
            const pOff = idx * 3;
            if (pOff + 2 < plt.length) {
              totalLuminance += 0.299 * plt[pOff] + 0.587 * plt[pOff + 1] + 0.114 * plt[pOff + 2];
            }
          }
        }
      } else if (bitDepth === 16) {
        // 16-bit channels: big-endian uint16, normalized by / 257 to [0.0, 255.0]
        if (colorType === 2) {
          // RGB (48-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 6;
            const r = ((currRow[px] << 8) | currRow[px + 1]) / 257;
            const g = ((currRow[px + 2] << 8) | currRow[px + 3]) / 257;
            const b = ((currRow[px + 4] << 8) | currRow[px + 5]) / 257;
            totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
          }
        } else if (colorType === 6) {
          // RGBA (64-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 8;
            const r = ((currRow[px] << 8) | currRow[px + 1]) / 257;
            const g = ((currRow[px + 2] << 8) | currRow[px + 3]) / 257;
            const b = ((currRow[px + 4] << 8) | currRow[px + 5]) / 257;
            totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
          }
        } else if (colorType === 0) {
          // Grayscale (16-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 2;
            totalLuminance += ((currRow[px] << 8) | currRow[px + 1]) / 257;
          }
        } else if (colorType === 4) {
          // Grayscale + Alpha (32-bit)
          for (let x = 0; x < width; x++) {
            const px = x * 4;
            totalLuminance += ((currRow[px] << 8) | currRow[px + 1]) / 257;
          }
        }
      } else {
        // Sub-byte depths: 1, 2, 4 bits (Grayscale or Indexed)
        const pixelsPerByte = 8 / bitDepth;
        const mask = (1 << bitDepth) - 1;
        const maxVal = mask;

        if (colorType === 0) {
          for (let x = 0; x < width; x++) {
            const byteIdx = Math.floor(x / pixelsPerByte);
            const bitOff = (pixelsPerByte - 1 - (x % pixelsPerByte)) * bitDepth;
            const val = (currRow[byteIdx] >> bitOff) & mask;
            totalLuminance += (val / maxVal) * 255;
          }
        } else if (colorType === 3) {
          const plt = palette!;
          for (let x = 0; x < width; x++) {
            const byteIdx = Math.floor(x / pixelsPerByte);
            const bitOff = (pixelsPerByte - 1 - (x % pixelsPerByte)) * bitDepth;
            const idx = (currRow[byteIdx] >> bitOff) & mask;
            const pOff = idx * 3;
            if (pOff + 2 < plt.length) {
              totalLuminance += 0.299 * plt[pOff] + 0.587 * plt[pOff + 1] + 0.114 * plt[pOff + 2];
            }
          }
        }
      }

      prevRow.set(currRow);
    }

    const totalPixels = width * height;
    if (totalPixels <= 0) return null;
    return totalLuminance / totalPixels;
  } catch {
    return null;
  }
}
