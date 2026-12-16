import zlib from 'node:zlib';
import { calculatePngLuminance } from './src/png';
import { getComputerTools } from './src/tools/computer_use';

// ============================================================================
// 1. INDEPENDENT REFERENCE IMPLEMENTATION (ORACLE)
// ============================================================================

function refPaethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Encodes raw scanline bytes into filtered scanline bytes according to RFC 2083.
 */
function rfc2083FilterScanline(
  filterType: number,
  currRaw: Uint8Array,
  prevRaw: Uint8Array,
  bpp: number
): Uint8Array {
  const rowBytes = currRaw.length;
  const filtered = new Uint8Array(1 + rowBytes);
  filtered[0] = filterType;

  for (let i = 0; i < rowBytes; i++) {
    const x = currRaw[i];
    const a = i >= bpp ? currRaw[i - bpp] : 0;
    const b = prevRaw[i];
    const c = i >= bpp ? prevRaw[i - bpp] : 0;

    let filtX: number;
    switch (filterType) {
      case 0: // None
        filtX = x;
        break;
      case 1: // Sub: Filt(x) = (x - a) mod 256
        filtX = (x - a) & 0xff;
        break;
      case 2: // Up: Filt(x) = (x - b) mod 256
        filtX = (x - b) & 0xff;
        break;
      case 3: // Average: Filt(x) = (x - floor((a + b) / 2)) mod 256
        filtX = (x - Math.floor((a + b) / 2)) & 0xff;
        break;
      case 4: // Paeth: Filt(x) = (x - Paeth(a, b, c)) mod 256
        filtX = (x - refPaethPredictor(a, b, c)) & 0xff;
        break;
      default:
        throw new Error(`Invalid filter type: ${filterType}`);
    }
    filtered[1 + i] = filtX;
  }
  return filtered;
}

function buildChunk(type: string, data: Buffer): Buffer {
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crc = zlib.crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

interface BuildAdversarialPngOptions {
  width: number;
  height: number;
  colorType: number;
  bitDepth: number;
  rawRows: Uint8Array[];
  filterTypes: number[]; // filter type per row
  palette?: Buffer;
  corruptCrc?: boolean;
}

function buildAdversarialPng({
  width,
  height,
  colorType,
  bitDepth,
  rawRows,
  filterTypes,
  palette,
  corruptCrc = false,
}: BuildAdversarialPngOptions): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(bitDepth, 8);
  ihdrData.writeUInt8(colorType, 9);
  ihdrData.writeUInt8(0, 10); // deflate
  ihdrData.writeUInt8(0, 11); // standard filter
  ihdrData.writeUInt8(0, 12); // non-interlaced

  const chunks: Buffer[] = [sig, buildChunk('IHDR', ihdrData)];

  if (palette) {
    chunks.push(buildChunk('PLTE', palette));
  }

  // Filter rows
  const channels =
    colorType === 0 ? 1 :
    colorType === 2 ? 3 :
    colorType === 3 ? 1 :
    colorType === 4 ? 2 :
    colorType === 6 ? 4 : 1;

  const bpp = Math.max(1, Math.ceil((bitDepth * channels) / 8));
  const rowBytes = Math.ceil((width * channels * bitDepth) / 8);

  const filteredScanlines: Buffer[] = [];
  let prevRow = new Uint8Array(rowBytes);

  for (let y = 0; y < height; y++) {
    const currRow = rawRows[y];
    const filtType = filterTypes[y];
    const filtered = rfc2083FilterScanline(filtType, currRow, prevRow, bpp);
    filteredScanlines.push(Buffer.from(filtered));
    prevRow = currRow;
  }

  const decompressed = Buffer.concat(filteredScanlines);
  const compressed = zlib.deflateSync(decompressed);

  const idatChunk = buildChunk('IDAT', compressed);
  if (corruptCrc) {
    // Invert the last byte of CRC
    idatChunk[idatChunk.length - 1] ^= 0xff;
  }
  chunks.push(idatChunk);
  chunks.push(buildChunk('IEND', Buffer.alloc(0)));

  return Buffer.concat(chunks);
}

// Compute reference BT.601 luminance directly from ground truth raw pixels
function computeReferenceLuminance(
  width: number,
  height: number,
  colorType: number,
  bitDepth: number,
  rawRows: Uint8Array[],
  palette?: Buffer
): number {
  let totalLuminance = 0;

  for (let y = 0; y < height; y++) {
    const row = rawRows[y];

    if (bitDepth === 8) {
      if (colorType === 2) {
        for (let x = 0; x < width; x++) {
          const px = x * 3;
          totalLuminance += 0.299 * row[px] + 0.587 * row[px + 1] + 0.114 * row[px + 2];
        }
      } else if (colorType === 6) {
        for (let x = 0; x < width; x++) {
          const px = x * 4;
          totalLuminance += 0.299 * row[px] + 0.587 * row[px + 1] + 0.114 * row[px + 2];
        }
      } else if (colorType === 0) {
        for (let x = 0; x < width; x++) {
          totalLuminance += row[x];
        }
      } else if (colorType === 4) {
        for (let x = 0; x < width; x++) {
          totalLuminance += row[x * 2];
        }
      } else if (colorType === 3) {
        const plt = palette!;
        for (let x = 0; x < width; x++) {
          const idx = row[x];
          const pOff = idx * 3;
          totalLuminance += 0.299 * plt[pOff] + 0.587 * plt[pOff + 1] + 0.114 * plt[pOff + 2];
        }
      }
    } else if (bitDepth === 16) {
      if (colorType === 2) {
        for (let x = 0; x < width; x++) {
          const px = x * 6;
          const r = ((row[px] << 8) | row[px + 1]) / 257;
          const g = ((row[px + 2] << 8) | row[px + 3]) / 257;
          const b = ((row[px + 4] << 8) | row[px + 5]) / 257;
          totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
        }
      } else if (colorType === 6) {
        for (let x = 0; x < width; x++) {
          const px = x * 8;
          const r = ((row[px] << 8) | row[px + 1]) / 257;
          const g = ((row[px + 2] << 8) | row[px + 3]) / 257;
          const b = ((row[px + 4] << 8) | row[px + 5]) / 257;
          totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
        }
      } else if (colorType === 0) {
        for (let x = 0; x < width; x++) {
          const px = x * 2;
          totalLuminance += ((row[px] << 8) | row[px + 1]) / 257;
        }
      } else if (colorType === 4) {
        for (let x = 0; x < width; x++) {
          const px = x * 4;
          totalLuminance += ((row[px] << 8) | row[px + 1]) / 257;
        }
      }
    } else {
      // Sub-byte depths (1, 2, 4)
      const ppb = 8 / bitDepth;
      const mask = (1 << bitDepth) - 1;
      const maxVal = mask;

      if (colorType === 0) {
        for (let x = 0; x < width; x++) {
          const byteIdx = Math.floor(x / ppb);
          const bitOff = (ppb - 1 - (x % ppb)) * bitDepth;
          const val = (row[byteIdx] >> bitOff) & mask;
          totalLuminance += (val / maxVal) * 255;
        }
      } else if (colorType === 3) {
        const plt = palette!;
        for (let x = 0; x < width; x++) {
          const byteIdx = Math.floor(x / ppb);
          const bitOff = (ppb - 1 - (x % ppb)) * bitDepth;
          const idx = (row[byteIdx] >> bitOff) & mask;
          const pOff = idx * 3;
          totalLuminance += 0.299 * plt[pOff] + 0.587 * plt[pOff + 1] + 0.114 * plt[pOff + 2];
        }
      }
    }
  }

  return totalLuminance / (width * height);
}

// ============================================================================
// ADVERSARIAL TEST SUITE
// ============================================================================

async function main() {
  console.log('================================================================');
  console.log('ADVERSARIAL CHALLENGER SUITE: calculatePngLuminance (RFC 2083)');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      if (detail) console.error(`     Detail: ${detail}`);
      failed++;
    }
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 1: SEQUENTIAL FILTER COMBINATIONS ACROSS SCANLINES
  // --------------------------------------------------------------------------
  console.log('--- Test Group 1: Sequential Filter Composition (Multi-Row RFC 2083) ---');
  {
    // A 5x5 RGBA image with diverse pixel values, each row filtered with a DIFFERENT filter:
    // Row 0: Sub (filter 1)
    // Row 1: Up (filter 2)
    // Row 2: Average (filter 3)
    // Row 3: Paeth (filter 4)
    // Row 4: None (filter 0)
    const width = 5;
    const height = 5;
    const colorType = 6; // RGBA
    const bitDepth = 8;
    const rowBytes = width * 4; // 20 bytes/row

    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(rowBytes);
      for (let i = 0; i < rowBytes; i++) {
        // Pseudo-random deterministic values creating wrap-around situations
        row[i] = (y * 53 + i * 37 + 19) & 0xff;
      }
      rawRows.push(row);
    }

    const filterTypes = [1, 2, 3, 4, 0];
    const png = buildAdversarialPng({ width, height, colorType, bitDepth, rawRows, filterTypes });
    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      'Multi-row alternating filters [Sub, Up, Average, Paeth, None] match ground truth oracle',
      `expected=${expected.toFixed(6)}, actual=${actual}`
    );
  }

  {
    // Complex 10-row RGB image with repeated sequential filters: [4, 3, 2, 1, 0, 1, 2, 3, 4, 3]
    const width = 8;
    const height = 10;
    const colorType = 2; // RGB
    const bitDepth = 8;
    const rowBytes = width * 3;

    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(rowBytes);
      for (let i = 0; i < rowBytes; i++) {
        row[i] = (y * 79 + i * 43 + 128) & 0xff;
      }
      rawRows.push(row);
    }

    const filterTypes = [4, 3, 2, 1, 0, 1, 2, 3, 4, 3];
    const png = buildAdversarialPng({ width, height, colorType, bitDepth, rawRows, filterTypes });
    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      '10-row RGB sequence [Paeth -> Average -> Up -> Sub -> None -> Sub -> Up -> Average -> Paeth -> Average]',
      `expected=${expected.toFixed(6)}, actual=${actual}`
    );
  }

  {
    // High Dynamic Range step gradient with extreme wrap-around in modulo 256
    // alternating 0x01 and 0xFE to force negative subtractions & overflow additions
    const width = 4;
    const height = 4;
    const colorType = 2;
    const bitDepth = 8;
    const rowBytes = width * 3;

    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(rowBytes);
      for (let i = 0; i < rowBytes; i++) {
        row[i] = (i % 2 === 0 ? 0x02 : 0xfd);
      }
      rawRows.push(row);
    }

    // Test Paeth specifically with extreme values
    const filterTypes = [4, 4, 4, 4];
    const png = buildAdversarialPng({ width, height, colorType, bitDepth, rawRows, filterTypes });
    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      'Paeth filter with extreme wrap-around values (0x02 <-> 0xFD) matches reference oracle',
      `expected=${expected.toFixed(6)}, actual=${actual}`
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 2: KNOWN LUMINANCE IMAGES (PRIMARY COLORS & CALIBRATION)
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 2: Known Luminance Calibration (BT.601 Primary Colors) ---');
  {
    // Pure Red (#FF0000): Y = 0.299 * 255 = 76.245
    // Test under ALL 5 filter types
    const filterNames = ['None', 'Sub', 'Up', 'Average', 'Paeth'];
    for (let f = 0; f <= 4; f++) {
      const width = 4;
      const height = 4;
      const rawRows: Uint8Array[] = [];
      for (let y = 0; y < height; y++) {
        const row = new Uint8Array(width * 3);
        for (let x = 0; x < width; x++) {
          row[x * 3] = 255; // R
          row[x * 3 + 1] = 0; // G
          row[x * 3 + 2] = 0; // B
        }
        rawRows.push(row);
      }
      const png = buildAdversarialPng({
        width,
        height,
        colorType: 2,
        bitDepth: 8,
        rawRows,
        filterTypes: [f, f, f, f],
      });
      const actual = calculatePngLuminance(png);
      assert(
        actual !== null && Math.abs(actual - 76.245) < 1e-4,
        `Pure Red (#FF0000) under filter ${f} (${filterNames[f]}): expected Y=76.245`,
        `actual=${actual}`
      );
    }
  }

  {
    // Pure Green (#00FF00): Y = 0.587 * 255 = 149.685
    for (let f = 0; f <= 4; f++) {
      const width = 4;
      const height = 4;
      const rawRows: Uint8Array[] = [];
      for (let y = 0; y < height; y++) {
        const row = new Uint8Array(width * 3);
        for (let x = 0; x < width; x++) {
          row[x * 3] = 0; // R
          row[x * 3 + 1] = 255; // G
          row[x * 3 + 2] = 0; // B
        }
        rawRows.push(row);
      }
      const png = buildAdversarialPng({
        width,
        height,
        colorType: 2,
        bitDepth: 8,
        rawRows,
        filterTypes: [f, f, f, f],
      });
      const actual = calculatePngLuminance(png);
      assert(
        actual !== null && Math.abs(actual - 149.685) < 1e-4,
        `Pure Green (#00FF00) under filter ${f}: expected Y=149.685`,
        `actual=${actual}`
      );
    }
  }

  {
    // Pure Blue (#0000FF): Y = 0.114 * 255 = 29.070
    for (let f = 0; f <= 4; f++) {
      const width = 4;
      const height = 4;
      const rawRows: Uint8Array[] = [];
      for (let y = 0; y < height; y++) {
        const row = new Uint8Array(width * 3);
        for (let x = 0; x < width; x++) {
          row[x * 3] = 0; // R
          row[x * 3 + 1] = 0; // G
          row[x * 3 + 2] = 255; // B
        }
        rawRows.push(row);
      }
      const png = buildAdversarialPng({
        width,
        height,
        colorType: 2,
        bitDepth: 8,
        rawRows,
        filterTypes: [f, f, f, f],
      });
      const actual = calculatePngLuminance(png);
      assert(
        actual !== null && Math.abs(actual - 29.070) < 1e-4,
        `Pure Blue (#0000FF) under filter ${f}: expected Y=29.070`,
        `actual=${actual}`
      );
    }
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 3: NEAR-THRESHOLD PRECISION (4.99 vs 5.01)
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 3: Near-Threshold Boundary Precision (4.99 vs 5.01) ---');
  {
    // Construct an exact 100-pixel grayscale image:
    // 99 pixels with value 5, 1 pixel with value 4 -> average = 4.990
    const width = 10;
    const height = 10;
    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(width);
      row.fill(5);
      rawRows.push(row);
    }
    rawRows[0][0] = 4; // one pixel with 4 -> sum = 99*5 + 4 = 499, avg = 4.99

    const png = buildAdversarialPng({
      width,
      height,
      colorType: 0,
      bitDepth: 8,
      rawRows,
      filterTypes: new Array(height).fill(1), // Sub filter
    });

    const lum499 = calculatePngLuminance(png);
    assert(
      lum499 !== null && Math.abs(lum499 - 4.99) < 1e-4,
      `Engine accurately measures luminance 4.99 (actual=${lum499})`
    );
    assert(
      lum499 !== null && lum499 < 5.0,
      'Luminance 4.99 is strictly < 5.0'
    );

    // Test tool behavior on 4.99
    let delivered = false;
    const mockDesktop = {
      files: {
        read: async () => png,
      },
    };
    const tools = getComputerTools(
      mockDesktop as any,
      async () => { delivered = true; }
    );
    const result499 = await tools.send_sandbox_image.execute({ filePath: '/test/dark.png' });
    assert(
      delivered === false,
      'Pre-flight guard blocks Telegram delivery for luminance 4.99'
    );
    assert(
      result499.includes('rejected by luminance pre-flight guard') && result499.includes('4.99/255'),
      'Pre-flight guard returns diagnostic rejection message mentioning 4.99/255'
    );
  }

  {
    // Construct an exact 100-pixel grayscale image:
    // 99 pixels with value 5, 1 pixel with value 6 -> average = 5.010
    const width = 10;
    const height = 10;
    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(width);
      row.fill(5);
      rawRows.push(row);
    }
    rawRows[0][0] = 6; // sum = 99*5 + 6 = 501, avg = 5.01

    const png = buildAdversarialPng({
      width,
      height,
      colorType: 0,
      bitDepth: 8,
      rawRows,
      filterTypes: new Array(height).fill(2), // Up filter
    });

    const lum501 = calculatePngLuminance(png);
    assert(
      lum501 !== null && Math.abs(lum501 - 5.01) < 1e-4,
      `Engine accurately measures luminance 5.01 (actual=${lum501})`
    );
    assert(
      lum501 !== null && lum501 >= 5.0,
      'Luminance 5.01 is strictly >= 5.0'
    );

    let delivered = false;
    const mockDesktop = {
      files: {
        read: async () => png,
      },
    };
    const tools = getComputerTools(
      mockDesktop as any,
      async () => { delivered = true; }
    );
    const result501 = await tools.send_sandbox_image.execute({ filePath: '/test/lit.png' });
    assert(
      delivered === true,
      'Pre-flight guard permits Telegram delivery for luminance 5.01'
    );
    assert(
      result501.includes('Successfully delivered image'),
      'Pre-flight guard returns success message for luminance 5.01'
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 4: SUB-BYTE DEPTHS AND NON-BYTE-ALIGNED DIMENSIONS
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 4: Sub-Byte Depths & Non-Byte-Aligned Dimensions ---');
  {
    // 1-bit Grayscale, 7x3 pixels (7 is NOT a multiple of 8, tests scanline padding byte handling)
    const width = 7;
    const height = 3;
    const colorType = 0;
    const bitDepth = 1;
    // rowBytes = ceil(7 * 1 / 8) = 1 byte per row.
    // 7 pixels packed into bits 7..1 of byte 0. Bit 0 is padding.
    const rawRows: Uint8Array[] = [
      new Uint8Array([0b10101010]), // pixels: 1, 0, 1, 0, 1, 0, 1 (4 ones, 3 zeros)
      new Uint8Array([0b11111110]), // pixels: 1, 1, 1, 1, 1, 1, 1 (7 ones)
      new Uint8Array([0b00000000]), // pixels: 0, 0, 0, 0, 0, 0, 0 (0 ones)
    ];
    // Total pixels: 21. Total ones: 4 + 7 + 0 = 11.
    // Expected luminance: (11 * 255) / 21 = 133.5714...
    const png = buildAdversarialPng({
      width,
      height,
      colorType,
      bitDepth,
      rawRows,
      filterTypes: [1, 2, 3], // Sub, Up, Average
    });

    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      `1-bit Grayscale (7x3 non-aligned, multi-filter): expected=${expected.toFixed(4)}, actual=${actual}`,
      `padding bit is ignored properly`
    );
  }

  {
    // 2-bit Grayscale, 5x2 pixels (5 is NOT a multiple of 4 pixels/byte)
    const width = 5;
    const height = 2;
    const colorType = 0;
    const bitDepth = 2;
    // rowBytes = ceil(5 * 2 / 8) = ceil(1.25) = 2 bytes per row.
    // Byte 0: pixels 0..3 (bits 7-6, 5-4, 3-2, 1-0)
    // Byte 1: pixel 4 (bits 7-6), bits 5-0 are padding
    const rawRows: Uint8Array[] = [
      new Uint8Array([0b11100100, 0b11000000]), // vals: 3, 2, 1, 0, 3 -> sum: 9/3*255
      new Uint8Array([0b01101100, 0b01000000]), // vals: 1, 2, 3, 0, 1 -> sum: 7/3*255
    ];
    const png = buildAdversarialPng({
      width,
      height,
      colorType,
      bitDepth,
      rawRows,
      filterTypes: [0, 4], // None, Paeth
    });

    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      `2-bit Grayscale (5x2 non-aligned, None + Paeth): expected=${expected.toFixed(4)}, actual=${actual}`
    );
  }

  {
    // 4-bit Indexed Color, 3x2 pixels with Palette
    const width = 3;
    const height = 2;
    const colorType = 3;
    const bitDepth = 4;
    // rowBytes = ceil(3 * 4 / 8) = 2 bytes.
    // Palette with 4 entries
    const palette = Buffer.from([
      255, 0, 0,    // index 0: Red (76.245)
      0, 255, 0,    // index 1: Green (149.685)
      0, 0, 255,    // index 2: Blue (29.070)
      255, 255, 255 // index 3: White (255.0)
    ]);
    const rawRows: Uint8Array[] = [
      new Uint8Array([0x01, 0x20]), // row 0: idx 0, idx 1, idx 2 (bit 3..0 pad)
      new Uint8Array([0x32, 0x10]), // row 1: idx 3, idx 2, idx 1 (bit 3..0 pad)
    ];
    const png = buildAdversarialPng({
      width,
      height,
      colorType,
      bitDepth,
      rawRows,
      filterTypes: [1, 2],
      palette,
    });

    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows, palette);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      `4-bit Indexed (3x2 non-aligned with palette): expected=${expected.toFixed(4)}, actual=${actual}`
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 5: 16-BIT BIT DEPTH WITH DIVERSE CHANNELS
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 5: 16-Bit Bit Depths (RGB, RGBA, Grayscale, Alpha) ---');
  {
    // 16-bit RGB (48-bit per pixel)
    const width = 3;
    const height = 2;
    const colorType = 2;
    const bitDepth = 16;
    const rowBytes = width * 6; // 18 bytes
    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(rowBytes);
      for (let i = 0; i < rowBytes; i += 2) {
        // High byte and low byte
        row[i] = (y * 30 + i * 10 + 50) & 0xff;
        row[i + 1] = (row[i] + 7) & 0xff;
      }
      rawRows.push(row);
    }
    const png = buildAdversarialPng({
      width,
      height,
      colorType,
      bitDepth,
      rawRows,
      filterTypes: [3, 4], // Average then Paeth
    });
    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      `16-bit RGB under Average & Paeth filters matches reference oracle`,
      `expected=${expected.toFixed(4)}, actual=${actual}`
    );
  }

  {
    // 16-bit RGBA (64-bit per pixel)
    const width = 2;
    const height = 2;
    const colorType = 6;
    const bitDepth = 16;
    const rowBytes = width * 8; // 16 bytes
    const rawRows: Uint8Array[] = [];
    for (let y = 0; y < height; y++) {
      const row = new Uint8Array(rowBytes);
      for (let i = 0; i < rowBytes; i += 2) {
        row[i] = 0x80;
        row[i + 1] = 0x00;
      }
      rawRows.push(row);
    }
    const png = buildAdversarialPng({
      width,
      height,
      colorType,
      bitDepth,
      rawRows,
      filterTypes: [1, 2], // Sub then Up
    });
    const expected = computeReferenceLuminance(width, height, colorType, bitDepth, rawRows);
    const actual = calculatePngLuminance(png);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      `16-bit RGBA under Sub & Up filters matches reference oracle`,
      `expected=${expected.toFixed(4)}, actual=${actual}`
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 6: CRC ANOMALIES & PERMISSIVENESS
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 6: CRC Handling & Resiliency ---');
  {
    // A valid PNG where chunk CRC is intentionally corrupted
    const width = 2;
    const height = 2;
    const rawRows = [new Uint8Array([100, 100, 100, 100, 100, 100]), new Uint8Array([100, 100, 100, 100, 100, 100])];
    const pngBadCrc = buildAdversarialPng({
      width,
      height,
      colorType: 2,
      bitDepth: 8,
      rawRows,
      filterTypes: [0, 0],
      corruptCrc: true,
    });
    const result = calculatePngLuminance(pngBadCrc);
    assert(
      result !== null && Math.abs(result - 100.0) < 1e-4,
      'calculatePngLuminance processes image without throwing even if chunk CRC is non-standard',
      `result=${result}`
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 7: ADVERSARIAL FUZZING & CRASH RESISTANCE
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 7: Fuzzing & Crash Resistance ---');
  {
    // 1,000 completely random byte buffers
    let fuzzCrashed = false;
    let nonNullOnRandom = 0;
    for (let i = 0; i < 1000; i++) {
      const len = Math.floor(Math.random() * 2048);
      const buf = Buffer.alloc(len);
      for (let j = 0; j < len; j++) {
        buf[j] = Math.floor(Math.random() * 256);
      }
      try {
        const res = calculatePngLuminance(buf);
        if (res !== null) {
          nonNullOnRandom++;
        }
      } catch (err) {
        fuzzCrashed = true;
        console.error(`Crash on fuzz iteration ${i}:`, err);
        break;
      }
    }
    assert(
      !fuzzCrashed,
      '1,000 random byte noise buffers executed without throwing any exceptions or crashing'
    );
    assert(
      nonNullOnRandom === 0,
      `All 1,000 random byte buffers safely rejected (nonNull=${nonNullOnRandom})`
    );
  }

  {
    // Truncated buffers at every possible byte offset of a valid PNG
    const validPng = buildAdversarialPng({
      width: 4,
      height: 4,
      colorType: 2,
      bitDepth: 8,
      rawRows: [
        new Uint8Array(12).fill(100),
        new Uint8Array(12).fill(100),
        new Uint8Array(12).fill(100),
        new Uint8Array(12).fill(100),
      ],
      filterTypes: [0, 1, 2, 3],
    });

    let truncationCrashed = false;
    for (let cut = 0; cut < validPng.length; cut++) {
      const truncated = validPng.subarray(0, cut);
      try {
        const res = calculatePngLuminance(truncated);
        if (cut < validPng.length - 12 && res !== null) {
          // Severely truncated file shouldn't return a valid luminance
          truncationCrashed = true;
        }
      } catch (err) {
        truncationCrashed = true;
        console.error(`Crash on truncation cut ${cut}/${validPng.length}:`, err);
        break;
      }
    }
    assert(
      !truncationCrashed,
      `All ${validPng.length} prefix truncations handled safely without crashes`
    );
  }

  {
    // Valid PNG signature + valid IHDR + corrupted IDAT payload (invalid zlib stream)
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(10, 0);
    ihdrData.writeUInt32BE(10, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(2, 9);
    const ihdr = buildChunk('IHDR', ihdrData);
    const corruptIdat = buildChunk('IDAT', Buffer.from([0x78, 0x9c, 0xff, 0xff, 0x00, 0x12, 0x34]));
    const iend = buildChunk('IEND', Buffer.alloc(0));
    const corruptZlibPng = Buffer.concat([sig, ihdr, corruptIdat, iend]);

    let threw = false;
    let res: any = null;
    try {
      res = calculatePngLuminance(corruptZlibPng);
    } catch {
      threw = true;
    }
    assert(
      !threw && res === null,
      'Corrupted zlib IDAT stream returns null safely without throwing'
    );
  }

  {
    // Valid PNG with unknown filter type (e.g. filterType = 5 or 255)
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(2, 0);
    ihdrData.writeUInt32BE(1, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(0, 9); // Grayscale 8-bit, 2 pixels -> rowBytes = 2
    const ihdr = buildChunk('IHDR', ihdrData);
    // Scanline with invalid filter byte = 5
    const scanline = Buffer.from([5, 128, 128]);
    const idat = buildChunk('IDAT', zlib.deflateSync(scanline));
    const iend = buildChunk('IEND', Buffer.alloc(0));
    const badFilterPng = Buffer.concat([sig, ihdr, idat, iend]);

    const res = calculatePngLuminance(badFilterPng);
    assert(
      res === null,
      'Scanline with invalid filter type (5) safely returns null'
    );
  }

  {
    // Zero width and zero height
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(0, 0); // width = 0
    ihdrData.writeUInt32BE(10, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(2, 9);
    const ihdr = buildChunk('IHDR', ihdrData);
    const zeroWidthPng = Buffer.concat([sig, ihdr]);

    assert(
      calculatePngLuminance(zeroWidthPng) === null,
      'PNG with zero width returns null'
    );
  }

  {
    // Gigantic dimensions (width = 0xFFFFFFFF, height = 0xFFFFFFFF)
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(0xffffffff, 0);
    ihdrData.writeUInt32BE(0xffffffff, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(2, 9);
    const ihdr = buildChunk('IHDR', ihdrData);
    const idat = buildChunk('IDAT', zlib.deflateSync(Buffer.from([0, 1, 2, 3])));
    const iend = buildChunk('IEND', Buffer.alloc(0));
    const hugePng = Buffer.concat([sig, ihdr, idat, iend]);

    let threw = false;
    let res: any = null;
    try {
      res = calculatePngLuminance(hugePng);
    } catch {
      threw = true;
    }
    assert(
      !threw && res === null,
      'PNG with massive dimensions (0xFFFFFFFF) does not OOM or crash, safely returns null'
    );
  }

  {
    // Duplicate IHDR chunk
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(2, 0);
    ihdrData.writeUInt32BE(2, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(2, 9);
    const ihdr = buildChunk('IHDR', ihdrData);
    const dupIhdrPng = Buffer.concat([sig, ihdr, ihdr]);

    assert(
      calculatePngLuminance(dupIhdrPng) === null,
      'Duplicate IHDR chunk returns null'
    );
  }

  {
    // Indexed PNG (colorType 3) missing PLTE chunk
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(2, 0);
    ihdrData.writeUInt32BE(2, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(3, 9); // colorType 3
    const ihdr = buildChunk('IHDR', ihdrData);
    const idat = buildChunk('IDAT', zlib.deflateSync(Buffer.from([0, 1, 2, 0, 1, 2])));
    const noPltePng = Buffer.concat([sig, ihdr, idat]);

    assert(
      calculatePngLuminance(noPltePng) === null,
      'Color type 3 (Indexed) without PLTE returns null'
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 8: PAETH PREDICTOR TIE-BREAKING & EXTREME VALUES
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 8: Paeth Tie-Breaking & Extreme Triplet Matrix ---');
  {
    // Test specific (a, b, c) triplets with Paeth filter (filter type 4):
    // In RFC 2083:
    // Case 1: pa == pb < pc -> must return a
    // e.g. a=10, b=10, c=20 -> p=0, pa=10, pb=10, pc=20 -> returns a (10)
    // Case 2: pa == pc < pb -> must return a
    // e.g. a=10, b=20, c=10 -> p=20, pa=10, pb=0, pc=10 -> wait: pb=0 < pa, returns b.
    // Let's test a=10, b=30, c=20 -> p=20. pa=|20-10|=10, pb=|20-30|=10, pc=|20-20|=0 -> pc smallest, returns c (20).
    // Let's test a=20, b=20, c=20 -> p=20. pa=0, pb=0, pc=0 -> pa==pb==pc -> returns a (20).
    // Let's test negative p: a=0, b=0, c=255 -> p=-255. pa=255, pb=255, pc=510 -> pa==pb < pc -> returns a (0).
    // Let's test overflow p: a=255, b=255, c=0 -> p=510. pa=255, pb=255, pc=510 -> pa==pb < pc -> returns a (255).
    // We construct 2x2 Grayscale images where pixel (1,1) has a=curr(0,1), b=prev(1,0), c=prev(0,0).
    const paethTriplets = [
      { a: 10, b: 10, c: 20, desc: 'pa == pb < pc (returns a)' },
      { a: 20, b: 20, c: 20, desc: 'pa == pb == pc (returns a)' },
      { a: 0, b: 0, c: 255, desc: 'p = -255 negative underflow' },
      { a: 255, b: 255, c: 0, desc: 'p = 510 positive overflow' },
      { a: 10, b: 30, c: 20, desc: 'pc < pa == pb (returns c)' },
      { a: 30, b: 10, c: 20, desc: 'pc < pa == pb (returns c)' },
      { a: 50, b: 100, c: 75, desc: 'arbitrary gradient triplet' },
      { a: 128, b: 128, c: 128, desc: 'mid-gray identical triplet' },
    ];

    for (const t of paethTriplets) {
      // Row 0: [c, b] (filter 0 = None)
      // Row 1: [a, target] (filter 4 = Paeth)
      // In row 1:
      // pixel 0 has i=0: a=0, b=c, c=0.
      // pixel 1 has i=1: a=curr[0]=a, b=prev[1]=b, c=prev[0]=c!
      const width = 2;
      const height = 2;
      const rawRows = [
        new Uint8Array([t.c, t.b]),
        new Uint8Array([t.a, 150]), // target raw pixel is 150
      ];
      const png = buildAdversarialPng({
        width,
        height,
        colorType: 0,
        bitDepth: 8,
        rawRows,
        filterTypes: [0, 4], // Row 0 None, Row 1 Paeth
      });
      const expected = computeReferenceLuminance(width, height, 0, 8, rawRows);
      const actual = calculatePngLuminance(png);

      assert(
        actual !== null && Math.abs(actual - expected) < 1e-4,
        `Paeth triplet (${t.a}, ${t.b}, ${t.c}) [${t.desc}] reconstructed exactly`,
        `expected=${expected.toFixed(4)}, actual=${actual}`
      );
    }
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 9: INTERLEAVED ANCILLARY CHUNKS & SPLIT IDATs
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 9: Interleaved Ancillary Chunks & Fragmented IDATs ---');
  {
    // Build a PNG with multiple IDAT chunks interspersed with tEXt, gAMA, pHYs, sRGB chunks
    const width = 4;
    const height = 4;
    const rawRows = [
      new Uint8Array(12).fill(120),
      new Uint8Array(12).fill(140),
      new Uint8Array(12).fill(160),
      new Uint8Array(12).fill(180),
    ];
    const filterTypes = [1, 2, 3, 4];

    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);
    ihdrData.writeUInt32BE(height, 4);
    ihdrData.writeUInt8(8, 8);
    ihdrData.writeUInt8(2, 9);
    const ihdr = buildChunk('IHDR', ihdrData);

    // Ancillary chunk: gAMA
    const gamaData = Buffer.alloc(4);
    gamaData.writeUInt32BE(45455, 0); // gamma 1/2.2
    const gama = buildChunk('gAMA', gamaData);

    // Ancillary chunk: pHYs
    const physData = Buffer.alloc(9);
    physData.writeUInt32BE(2835, 0);
    physData.writeUInt32BE(2835, 4);
    physData.writeUInt8(1, 8);
    const phys = buildChunk('pHYs', physData);

    // Filter rows
    const filteredScanlines: Buffer[] = [];
    let prev = new Uint8Array(12);
    for (let y = 0; y < height; y++) {
      filteredScanlines.push(Buffer.from(rfc2083FilterScanline(filterTypes[y], rawRows[y], prev, 3)));
      prev = rawRows[y];
    }
    const compressed = zlib.deflateSync(Buffer.concat(filteredScanlines));

    // Fragment compressed data across 4 tiny IDAT chunks with comments between them
    const p1 = Math.floor(compressed.length / 4);
    const p2 = Math.floor(compressed.length / 2);
    const p3 = Math.floor((3 * compressed.length) / 4);

    const idat1 = buildChunk('IDAT', compressed.subarray(0, p1));
    const text1 = buildChunk('tEXt', Buffer.from('Software\0E2B Agent Challenger'));
    const idat2 = buildChunk('IDAT', compressed.subarray(p1, p2));
    const srgb = buildChunk('sRGB', Buffer.from([0]));
    const idat3 = buildChunk('IDAT', compressed.subarray(p2, p3));
    const text2 = buildChunk('tEXt', Buffer.from('Comment\0RFC 2083 Hardening'));
    const idat4 = buildChunk('IDAT', compressed.subarray(p3));
    const iend = buildChunk('IEND', Buffer.alloc(0));

    const chunkInterleavedPng = Buffer.concat([
      sig,
      ihdr,
      gama,
      phys,
      idat1,
      text1,
      idat2,
      srgb,
      idat3,
      text2,
      idat4,
      iend,
    ]);

    const expected = computeReferenceLuminance(width, height, 2, 8, rawRows);
    const actual = calculatePngLuminance(chunkInterleavedPng);

    assert(
      actual !== null && Math.abs(actual - expected) < 1e-4,
      'Interleaved ancillary chunks (gAMA, pHYs, sRGB, tEXt) between 4 split IDAT chunks parse seamlessly',
      `expected=${expected.toFixed(4)}, actual=${actual}`
    );
  }

  // --------------------------------------------------------------------------
  // TEST GROUP 10: EXACT DISCRETE VALUE ACCUMULATION
  // --------------------------------------------------------------------------
  console.log('\n--- Test Group 10: Single-Pixel Deterministic Color Mapping ---');
  {
    // Test 1x1 image for each primary and secondary color
    const colors = [
      { r: 255, g: 0, b: 0, exp: 76.245, name: 'Red' },
      { r: 0, g: 255, b: 0, exp: 149.685, name: 'Green' },
      { r: 0, g: 0, b: 255, exp: 29.070, name: 'Blue' },
      { r: 255, g: 255, b: 0, exp: 225.930, name: 'Yellow' },
      { r: 0, g: 255, b: 255, exp: 178.755, name: 'Cyan' },
      { r: 255, g: 0, b: 255, exp: 105.315, name: 'Magenta' },
      { r: 255, g: 255, b: 255, exp: 255.000, name: 'White' },
      { r: 0, g: 0, b: 0, exp: 0.000, name: 'Black' },
      { r: 100, g: 150, b: 200, exp: 140.750, name: 'Custom (100, 150, 200)' },
    ];

    for (const c of colors) {
      const rawRows = [new Uint8Array([c.r, c.g, c.b])];
      const png = buildAdversarialPng({
        width: 1,
        height: 1,
        colorType: 2,
        bitDepth: 8,
        rawRows,
        filterTypes: [0],
      });
      const actual = calculatePngLuminance(png);
      assert(
        actual !== null && Math.abs(actual - c.exp) < 1e-4,
        `1x1 ${c.name} produces exact BT.601 luminance: expected=${c.exp.toFixed(3)}, actual=${actual}`,
        `difference=${Math.abs((actual || 0) - c.exp)}`
      );
    }
  }

  // --------------------------------------------------------------------------
  // SUMMARY
  // --------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`Adversarial Verification Complete: ${passed} passed, ${failed} failed`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unhandled fatal error in adversarial harness:', err);
  process.exit(1);
});
