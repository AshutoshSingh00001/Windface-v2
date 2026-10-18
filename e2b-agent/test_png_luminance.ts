import zlib from 'node:zlib';
import { calculatePngLuminance } from './src/png';
import { getComputerTools } from './src/tools/computer_use';

// Helper to create valid PNG chunks with CRC32
function createChunk(type: string, data: Buffer): Buffer {
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crc = zlib.crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

export function buildTestPng({
  width,
  height,
  colorType = 2,
  bitDepth = 8,
  interlaceMethod = 0,
  scanlines,
  palette,
  splitIdat = false
}: {
  width: number;
  height: number;
  colorType?: number;
  bitDepth?: number;
  interlaceMethod?: number;
  scanlines: Buffer[];
  palette?: Buffer;
  splitIdat?: boolean;
}): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(bitDepth, 8);
  ihdrData.writeUInt8(colorType, 9);
  ihdrData.writeUInt8(0, 10); // compression method 0
  ihdrData.writeUInt8(0, 11); // filter method 0
  ihdrData.writeUInt8(interlaceMethod, 12); // interlace method (0=none, 1=Adam7)
  const ihdrChunk = createChunk('IHDR', ihdrData);

  const chunks: Buffer[] = [sig, ihdrChunk];

  if (palette) {
    chunks.push(createChunk('PLTE', palette));
  }

  const raw = Buffer.concat(scanlines);
  const compressed = zlib.deflateSync(raw);

  if (splitIdat && compressed.length > 2) {
    const mid = Math.floor(compressed.length / 2);
    chunks.push(createChunk('IDAT', compressed.subarray(0, mid)));
    chunks.push(createChunk('IDAT', compressed.subarray(mid)));
  } else {
    chunks.push(createChunk('IDAT', compressed));
  }

  chunks.push(createChunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(chunks);
}

export async function runPngLuminanceTests(customAssert?: (cond: boolean, msg: string) => void) {
  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, message: string) => {
    if (customAssert) {
      customAssert(condition, message);
    } else {
      if (condition) {
        console.log(`  ✅ ${message}`);
        passed++;
      } else {
        console.error(`  ❌ FAIL: ${message}`);
        failed++;
      }
    }
  };

  console.log('\n--- Testing PNG Luminance Pre-Flight Guard (RFC 2083 & BT.601) ---');

  // 1. Signature & Truncation Edge Cases
  assert(calculatePngLuminance(Buffer.alloc(0)) === null, 'Empty buffer returns null');
  assert(calculatePngLuminance(Buffer.from([1, 2, 3, 4])) === null, 'Mock 4-byte buffer returns null');
  assert(calculatePngLuminance(Buffer.from('not a png image file')) === null, 'Non-PNG text returns null');
  assert(calculatePngLuminance(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0])) === null, 'JPEG header returns null');

  // Corrupted PNG with invalid signature
  const badSigPng = Buffer.from([0x89, 0x51, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert(calculatePngLuminance(badSigPng) === null, 'Bad signature returns null');

  // Interlaced PNG (Adam7) returns null as unsupported
  const interlacedPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    interlaceMethod: 1,
    scanlines: [Buffer.from([0, 100, 100, 100, 100, 100, 100])]
  });
  assert(calculatePngLuminance(interlacedPng) === null, 'Interlaced Adam7 PNG returns null');

  // 2. Filter 0 (None) Unfiltering
  // 2x2 RGB: Row 0 has (100, 150, 200) and (100, 150, 200)
  //          Row 1 has (50, 60, 70) and (80, 90, 100)
  // Expected BT.601:
  // Px0: 0.299*100 + 0.587*150 + 0.114*200 = 140.75
  // Px1: 140.75
  // Px2: 0.299*50 + 0.587*60 + 0.114*70 = 14.95 + 35.22 + 7.98 = 58.15
  // Px3: 0.299*80 + 0.587*90 + 0.114*100 = 23.92 + 52.83 + 11.4 = 88.15
  // Average = (140.75 + 140.75 + 58.15 + 88.15) / 4 = 106.95
  const nonePng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 100, 150, 200, 100, 150, 200]),
      Buffer.from([0, 50, 60, 70, 80, 90, 100])
    ]
  });
  const noneLum = calculatePngLuminance(nonePng);
  assert(noneLum !== null && Math.abs(noneLum - 106.95) < 0.001, 'Filter 0 (None) unfilters correctly');

  // 3. Filter 1 (Sub) Unfiltering
  // Row: filter=1, Px0 raw=(100, 110, 120), Px1 raw=(20, 20, 20)
  // Reconstructed Px1 = (100+20, 110+20, 120+20) = (120, 130, 140)
  // Px0 lum = 108.15, Px1 lum = 128.15, avg = 118.15
  const subPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2,
    bitDepth: 8,
    scanlines: [Buffer.from([1, 100, 110, 120, 20, 20, 20])]
  });
  const subLum = calculatePngLuminance(subPng);
  assert(subLum !== null && Math.abs(subLum - 118.15) < 0.001, 'Filter 1 (Sub) unfilters correctly');

  // 4. Filter 2 (Up) Unfiltering
  // Row 0: filter=0, raw = (50, 50, 50, 50, 50, 50)
  // Row 1: filter=2, raw = (40, 40, 40, 40, 40, 40) -> recon = 50 + 40 = 90
  // Avg = (50*2 + 90*2) / 4 = 70.0
  const upPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 50, 50, 50, 50, 50, 50]),
      Buffer.from([2, 40, 40, 40, 40, 40, 40])
    ]
  });
  const upLum = calculatePngLuminance(upPng);
  assert(upLum !== null && Math.abs(upLum - 70.0) < 0.001, 'Filter 2 (Up) unfilters correctly');

  // 5. Filter 3 (Average) Unfiltering
  // Row 0: filter=0, raw = (100, 100, 100, 100, 100, 100)
  // Row 1: filter=3, Px0 raw=(100, 100, 100), Px1 raw=(50, 50, 50)
  // Px0: a=0, b=100 -> recon = 100 + floor(100/2) = 150
  // Px1: a=150, b=100 -> recon = 50 + floor((150+100)/2) = 50 + 125 = 175
  // Avg = (100 + 100 + 150 + 175) / 4 = 131.25
  const avgPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 100, 100, 100, 100, 100, 100]),
      Buffer.from([3, 100, 100, 100, 50, 50, 50])
    ]
  });
  const avgLum = calculatePngLuminance(avgPng);
  assert(avgLum !== null && Math.abs(avgLum - 131.25) < 0.001, 'Filter 3 (Average) unfilters correctly');

  // 6. Filter 4 (Paeth) Unfiltering
  // Row 0: filter=0, raw = (80, 80, 80, 120, 120, 120)
  // Row 1: filter=4, Px0 raw=(80, 80, 80) -> predictor=b=80 -> recon=160
  //                  Px1 raw=(40, 40, 40) -> a=160, b=120, c=80 -> predictor=a=160 -> recon=200
  // Avg = (80 + 120 + 160 + 200) / 4 = 140.0
  const paethPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 80, 80, 80, 120, 120, 120]),
      Buffer.from([4, 80, 80, 80, 40, 40, 40])
    ]
  });
  const paethLum = calculatePngLuminance(paethPng);
  assert(paethLum !== null && Math.abs(paethLum - 140.0) < 0.001, 'Filter 4 (Paeth) unfilters correctly');

  // 7. Color Type Support
  // 7.1 Grayscale (colorType 0, bitDepth 8)
  const grayPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 0,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 40, 80])]
  });
  assert(calculatePngLuminance(grayPng) === 60.0, 'Color type 0 (Grayscale 8-bit) calculates correct luminance');

  // 7.2 Grayscale 16-bit (colorType 0, bitDepth 16)
  // Samples: (25700) -> 25700/257 = 100.0
  const sample16 = 25700;
  const gray16Buf = Buffer.alloc(3);
  gray16Buf[0] = 0; // Filter 0
  gray16Buf.writeUInt16BE(sample16, 1);
  const gray16Png = buildTestPng({
    width: 1,
    height: 1,
    colorType: 0,
    bitDepth: 16,
    scanlines: [gray16Buf]
  });
  assert(calculatePngLuminance(gray16Png) === 100.0, 'Color type 0 (Grayscale 16-bit) calculates correct luminance');

  // 7.3 Grayscale + Alpha (colorType 4, bitDepth 8)
  const grayAlphaPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 4,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 75, 255, 125, 0])]
  });
  assert(calculatePngLuminance(grayAlphaPng) === 100.0, 'Color type 4 (Grayscale+Alpha) calculates correct luminance');

  // 7.4 RGBA (colorType 6, bitDepth 8)
  const rgbaPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 6,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 150, 150, 150, 128])]
  });
  const rgbaLum = calculatePngLuminance(rgbaPng);
  assert(rgbaLum !== null && Math.abs(rgbaLum - 150.0) < 0.001, 'Color type 6 (RGBA) calculates correct luminance');

  // 7.5 Indexed (colorType 3, bitDepth 8 with PLTE)
  const palette = Buffer.from([
    10, 20, 30,     // color 0: lum = 18.15
    200, 200, 200   // color 1: lum = 200.0
  ]);
  const indexedPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 3,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 0, 1])],
    palette
  });
  const indexedLum = calculatePngLuminance(indexedPng);
  const expectedIndexed = (18.15 + 200.0) / 2;
  assert(indexedLum !== null && Math.abs(indexedLum - expectedIndexed) < 0.001, 'Color type 3 (Indexed PLTE) calculates correct luminance');

  // 8. Multi-chunk IDAT handling
  const splitPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 100, 100, 100, 100, 100, 100]),
      Buffer.from([0, 100, 100, 100, 100, 100, 100])
    ],
    splitIdat: true
  });
  assert(calculatePngLuminance(splitPng) === 100.0, 'Multi-chunk IDAT decompression succeeds');

  // 9. Luminance Threshold Gating (< 5.0 rejected, >= 5.0 passes)
  // 9.1 Pitch-black image (all 0)
  const blackPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 0, 0, 0, 0, 0, 0]),
      Buffer.from([0, 0, 0, 0, 0, 0, 0])
    ]
  });
  const blackLum = calculatePngLuminance(blackPng);
  assert(blackLum !== null && blackLum === 0.0, 'Pitch-black PNG calculates luminance = 0.0');
  assert(blackLum !== null && blackLum < 5.0, 'Pitch-black PNG is rejected (< 5.0)');

  // 9.2 Underexposed image (average luminance = 3.0)
  const underexposedPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 0,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 3])]
  });
  const underLum = calculatePngLuminance(underexposedPng);
  assert(underLum !== null && underLum < 5.0, 'Underexposed image (< 5.0) rejected');

  // 9.3 Illuminated image (average luminance = 180.0)
  const litPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 0,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 180])]
  });
  const litLum = calculatePngLuminance(litPng);
  assert(litLum !== null && litLum >= 5.0, 'Illuminated image (>= 5.0) passes guard');

  // 10. Integration in send_sandbox_image
  // 10.1 Pitch-black PNG triggers diagnostic alert and blocks delivery
  let delivered = false;
  const mockDesktopBlack = {
    files: {
      read: async () => blackPng
    }
  };
  const toolsBlack = getComputerTools(mockDesktopBlack as any, async () => {
    delivered = true;
  });
  const blackResult = await toolsBlack.send_sandbox_image.execute({ filePath: '/home/user/black.png' });
  assert(!delivered, 'Delivery callback NOT invoked on pitch-black PNG');
  assert(blackResult.includes('rejected by luminance pre-flight guard'), 'Rejection alert returned for pitch-black PNG');
  assert(blackResult.includes('World Environment Lighting'), 'Diagnostic alert contains World Environment fix');
  assert(blackResult.includes('Camera Orientation'), 'Diagnostic alert contains Camera Orientation fix');
  assert(blackResult.includes('Lighting Wattage'), 'Diagnostic alert contains Lighting Wattage fix');

  // 10.2 Illuminated PNG passes guard and invokes delivery callback
  let deliveredLitBuf: Buffer | null = null;
  const mockDesktopLit = {
    files: {
      read: async () => litPng
    }
  };
  const toolsLit = getComputerTools(mockDesktopLit as any, async (buf: Buffer) => {
    deliveredLitBuf = buf;
  });
  const litResult = await toolsLit.send_sandbox_image.execute({ filePath: '/home/user/lit.png' });
  assert(deliveredLitBuf !== null && deliveredLitBuf.length > 0, 'Delivery callback invoked for illuminated PNG');
  assert(litResult.includes('Successfully delivered image'), 'Success message returned for illuminated PNG');

  // 10.3 Non-PNG mock buffer passes through without guard rejection
  let deliveredMock = false;
  const mockDesktopNonPng = {
    files: {
      read: async () => new Uint8Array([1, 2, 3, 4])
    }
  };
  const toolsMock = getComputerTools(mockDesktopNonPng as any, async () => {
    deliveredMock = true;
  });
  const mockResult = await toolsMock.send_sandbox_image.execute({ filePath: '/home/user/mock.png' });
  assert(deliveredMock, 'Non-PNG mock buffer is delivered to callback without rejection');
  assert(mockResult.includes('Successfully delivered image'), 'Non-PNG mock buffer returns success message');

  return { passed, failed };
}

// Run standalone if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runPngLuminanceTests().then(({ passed, failed }) => {
    console.log(`\nResults: ${passed} passed, ${failed} failed`);
    if (failed > 0) {
      process.exit(1);
    }
  });
}
