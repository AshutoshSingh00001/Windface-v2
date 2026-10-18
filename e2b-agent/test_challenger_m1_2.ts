import zlib from 'node:zlib';
import { getComputerTools, calculatePngLuminance } from './src/tools/computer_use';

// Helper to build valid PNGs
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

function buildTestPng({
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
  ihdrData.writeUInt8(0, 10);
  ihdrData.writeUInt8(0, 11);
  ihdrData.writeUInt8(interlaceMethod, 12);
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

// Mock desktop helper
function createMockDesktop(fileMap: Record<string, Buffer | Uint8Array | Error>) {
  return {
    files: {
      read: async (filePath: string) => {
        const val = fileMap[filePath];
        if (val instanceof Error) {
          throw val;
        }
        if (val !== undefined) {
          return val;
        }
        throw new Error(`File not found: ${filePath}`);
      }
    }
  };
}

async function runAdversarialChallenges() {
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, name: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`);
      failed++;
    }
  }

  console.log('\n======================================================');
  console.log('CHALLENGER 2 ADVERSARIAL STRESS HARNESS: send_sandbox_image');
  console.log('======================================================');

  // Expected diagnostic alerts elements
  const ALERT_FRAGMENTS = [
    'rejected by luminance pre-flight guard',
    'World Environment Lighting',
    'Camera Orientation',
    'Lighting Wattage',
    'Please fix the Blender script lighting and camera, re-render, and resend.'
  ];

  // ----------------------------------------------------
  // TEST GROUP 1: Pitch-Black PNGs (< 5.0)
  // ----------------------------------------------------
  console.log('\n--- Group 1: Pitch-Black PNG Pre-Flight Rejection (< 5.0) ---');

  // 1.1 Pure black RGB image (Y = 0.0)
  const pureBlackPng = buildTestPng({
    width: 4,
    height: 4,
    colorType: 2,
    scanlines: [
      Buffer.alloc(1 + 4 * 3, 0),
      Buffer.alloc(1 + 4 * 3, 0),
      Buffer.alloc(1 + 4 * 3, 0),
      Buffer.alloc(1 + 4 * 3, 0)
    ]
  });
  let callsGroup1_1 = 0;
  const desktop1_1 = createMockDesktop({ '/tmp/black.png': pureBlackPng });
  const tools1_1 = getComputerTools(desktop1_1 as any, async () => { callsGroup1_1++; });
  const res1_1 = await tools1_1.send_sandbox_image.execute({ filePath: '/tmp/black.png' });

  assert(callsGroup1_1 === 0, 'Pure black PNG: onSendImage is NEVER called');
  assert(ALERT_FRAGMENTS.every(frag => res1_1.includes(frag)), 'Pure black PNG: returns exact actionable diagnostic alert string');
  assert(res1_1.includes('0.00/255 (< 2%)'), 'Pure black PNG: reports exact luminance 0.00/255');

  // 1.2 Underexposed dark RGB image (R=4, G=4, B=4 -> Y = 4.0)
  const darkScanline = Buffer.alloc(1 + 2 * 3);
  darkScanline[0] = 0; // Filter 0
  for (let i = 1; i < darkScanline.length; i++) darkScanline[i] = 4;
  const darkPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2,
    scanlines: [darkScanline]
  });
  let callsGroup1_2 = 0;
  const desktop1_2 = createMockDesktop({ '/tmp/dark.png': darkPng });
  const tools1_2 = getComputerTools(desktop1_2 as any, async () => { callsGroup1_2++; });
  const res1_2 = await tools1_2.send_sandbox_image.execute({ filePath: '/tmp/dark.png' });

  assert(callsGroup1_2 === 0, 'Underexposed (Y=4.0): onSendImage is NEVER called');
  assert(res1_2.includes('4.00/255 (< 2%)'), 'Underexposed: reports exact luminance 4.00/255');
  assert(ALERT_FRAGMENTS.every(frag => res1_2.includes(frag)), 'Underexposed: returns full diagnostic alert');

  // 1.3 Boundary near 5.0: Y = 4.99 (Grayscale 100 pixels: 99 pixels with 5, 1 pixel with 4)
  const boundary499Scanline = Buffer.alloc(1 + 100);
  boundary499Scanline[0] = 0;
  boundary499Scanline.fill(5, 1);
  boundary499Scanline[1] = 4; // One pixel of 4 -> (99*5 + 4)/100 = 4.99
  const boundary499Png = buildTestPng({
    width: 100,
    height: 1,
    colorType: 0,
    scanlines: [boundary499Scanline]
  });
  let callsGroup1_3 = 0;
  const desktop1_3 = createMockDesktop({ '/tmp/boundary499.png': boundary499Png });
  const tools1_3 = getComputerTools(desktop1_3 as any, async () => { callsGroup1_3++; });
  const res1_3 = await tools1_3.send_sandbox_image.execute({ filePath: '/tmp/boundary499.png' });

  assert(callsGroup1_3 === 0, 'Boundary 4.99 (< 5.0): onSendImage is NEVER called');
  assert(res1_3.includes('4.99/255 (< 2%)'), 'Boundary 4.99: reports exact luminance 4.99/255');
  assert(res1_3.includes('rejected by luminance pre-flight guard'), 'Boundary 4.99: rejected');

  // ----------------------------------------------------
  // TEST GROUP 2: Lit PNGs (>= 5.0)
  // ----------------------------------------------------
  console.log('\n--- Group 2: Lit PNG Pre-Flight Approval (>= 5.0) ---');

  // 2.1 Boundary at exactly 5.00 (Grayscale 100 pixels with 5 -> Y = 5.00)
  const boundary500Scanline = Buffer.alloc(1 + 100);
  boundary500Scanline[0] = 0;
  boundary500Scanline.fill(5, 1);
  const boundary500Png = buildTestPng({
    width: 100,
    height: 1,
    colorType: 0,
    scanlines: [boundary500Scanline]
  });
  let callsGroup2_1 = 0;
  let deliveredBuf2_1: Buffer | null = null;
  const desktop2_1 = createMockDesktop({ '/tmp/boundary500.png': boundary500Png });
  const tools2_1 = getComputerTools(desktop2_1 as any, async (buf: Buffer) => {
    callsGroup2_1++;
    deliveredBuf2_1 = buf;
  });
  const res2_1 = await tools2_1.send_sandbox_image.execute({ filePath: '/tmp/boundary500.png' });

  assert(callsGroup2_1 === 1, 'Boundary 5.00 (>= 5.0): onSendImage IS called exactly once');
  assert(deliveredBuf2_1 !== null && (deliveredBuf2_1 as Buffer).equals(boundary500Png), 'Boundary 5.00: delivered buffer matches original');
  assert(res2_1.includes('Successfully delivered image "/tmp/boundary500.png"'), 'Boundary 5.00: returns success string');

  // 2.2 Boundary at 5.01 (99 pixels of 5, 1 pixel of 6 -> Y = 5.01)
  const boundary501Scanline = Buffer.alloc(1 + 100);
  boundary501Scanline[0] = 0;
  boundary501Scanline.fill(5, 1);
  boundary501Scanline[1] = 6;
  const boundary501Png = buildTestPng({
    width: 100,
    height: 1,
    colorType: 0,
    scanlines: [boundary501Scanline]
  });
  let callsGroup2_2 = 0;
  const desktop2_2 = createMockDesktop({ '/tmp/boundary501.png': boundary501Png });
  const tools2_2 = getComputerTools(desktop2_2 as any, async () => { callsGroup2_2++; });
  const res2_2 = await tools2_2.send_sandbox_image.execute({ filePath: '/tmp/boundary501.png' });

  assert(callsGroup2_2 === 1, 'Boundary 5.01 (>= 5.0): onSendImage IS called');
  assert(res2_2.includes('Successfully delivered image'), 'Boundary 5.01: returns success string');

  // 2.3 Well-illuminated RGBA PNG (ColorType 6, Y ~ 128)
  const litRgbaScanline = Buffer.alloc(1 + 2 * 4);
  litRgbaScanline[0] = 0;
  // Pixel 0: R=100, G=150, B=200, A=255
  litRgbaScanline[1] = 100; litRgbaScanline[2] = 150; litRgbaScanline[3] = 200; litRgbaScanline[4] = 255;
  // Pixel 1: R=120, G=180, B=210, A=255
  litRgbaScanline[5] = 120; litRgbaScanline[6] = 180; litRgbaScanline[7] = 210; litRgbaScanline[8] = 255;
  const litRgbaPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 6,
    scanlines: [litRgbaScanline]
  });
  let callsGroup2_3 = 0;
  const desktop2_3 = createMockDesktop({ '/tmp/lit_rgba.png': litRgbaPng });
  const tools2_3 = getComputerTools(desktop2_3 as any, async () => { callsGroup2_3++; });
  const res2_3 = await tools2_3.send_sandbox_image.execute({ filePath: '/tmp/lit_rgba.png', caption: 'Render of 3D Scene' });

  assert(callsGroup2_3 === 1, 'Lit RGBA PNG: onSendImage IS called');
  assert(res2_3.includes('Successfully delivered image "/tmp/lit_rgba.png"'), 'Lit RGBA PNG: returns success string');

  // 2.4 Pure white image (Y = 255.0)
  const whiteScanline = Buffer.alloc(1 + 2 * 3, 255);
  whiteScanline[0] = 0;
  const whitePng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2,
    scanlines: [whiteScanline]
  });
  let callsGroup2_4 = 0;
  const desktop2_4 = createMockDesktop({ '/tmp/white.png': whitePng });
  const tools2_4 = getComputerTools(desktop2_4 as any, async () => { callsGroup2_4++; });
  const res2_4 = await tools2_4.send_sandbox_image.execute({ filePath: '/tmp/white.png' });

  assert(callsGroup2_4 === 1, 'Pure white PNG (Y=255): onSendImage IS called');
  assert(res2_4.includes('Successfully delivered image'), 'Pure white PNG: returns success string');

  // ----------------------------------------------------
  // TEST GROUP 3: Mock Non-PNG Files & Buffers
  // ----------------------------------------------------
  console.log('\n--- Group 3: Mock Non-PNG Buffers Pass-Through ---');

  // 3.1 Mock [1, 2, 3] buffer explicitly specified in dispatch instructions
  const mock123 = Buffer.from([1, 2, 3]);
  let callsGroup3_1 = 0;
  let deliveredBuf3_1: Buffer | null = null;
  const desktop3_1 = createMockDesktop({ '/tmp/mock123.bin': mock123 });
  const tools3_1 = getComputerTools(desktop3_1 as any, async (buf: Buffer) => {
    callsGroup3_1++;
    deliveredBuf3_1 = buf;
  });
  const res3_1 = await tools3_1.send_sandbox_image.execute({ filePath: '/tmp/mock123.bin' });

  assert(callsGroup3_1 === 1, 'Mock [1, 2, 3] buffer: onSendImage IS called without error');
  assert(deliveredBuf3_1 !== null && (deliveredBuf3_1 as Buffer).equals(mock123), 'Mock [1, 2, 3] buffer: delivers exact buffer contents');
  assert(res3_1.includes('Successfully delivered image "/tmp/mock123.bin" (3 bytes)'), 'Mock [1, 2, 3] buffer: returns success string');

  // 3.2 Uint8Array instance (from sandbox files.read in certain SDK versions)
  const uint8Mock = new Uint8Array([10, 20, 30, 40]);
  let callsGroup3_2 = 0;
  const desktop3_2 = createMockDesktop({ '/tmp/uint8.jpg': uint8Mock });
  const tools3_2 = getComputerTools(desktop3_2 as any, async () => { callsGroup3_2++; });
  const res3_2 = await tools3_2.send_sandbox_image.execute({ filePath: '/tmp/uint8.jpg' });

  assert(callsGroup3_2 === 1, 'Uint8Array mock buffer: onSendImage IS called');
  assert(res3_2.includes('Successfully delivered image "/tmp/uint8.jpg" (4 bytes)'), 'Uint8Array mock buffer: returns success');

  // 3.3 JPEG file simulation
  const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
  let callsGroup3_3 = 0;
  const desktop3_3 = createMockDesktop({ '/tmp/photo.jpg': jpegHeader });
  const tools3_3 = getComputerTools(desktop3_3 as any, async () => { callsGroup3_3++; });
  const res3_3 = await tools3_3.send_sandbox_image.execute({ filePath: '/tmp/photo.jpg' });

  assert(callsGroup3_3 === 1, 'JPEG buffer: onSendImage IS called (bypasses luminance check)');
  assert(res3_3.includes('Successfully delivered image "/tmp/photo.jpg"'), 'JPEG buffer: returns success');

  // 3.4 Text file passed to send_sandbox_image
  const textBuffer = Buffer.from('This is a text log, not an image');
  let callsGroup3_4 = 0;
  const desktop3_4 = createMockDesktop({ '/tmp/log.txt': textBuffer });
  const tools3_4 = getComputerTools(desktop3_4 as any, async () => { callsGroup3_4++; });
  const res3_4 = await tools3_4.send_sandbox_image.execute({ filePath: '/tmp/log.txt' });

  assert(callsGroup3_4 === 1, 'Non-PNG text buffer: onSendImage IS called without error');
  assert(res3_4.includes('Successfully delivered image'), 'Non-PNG text buffer: returns success string');

  // ----------------------------------------------------
  // TEST GROUP 4: Empty & Zero-Byte Files
  // ----------------------------------------------------
  console.log('\n--- Group 4: Empty / Zero-Byte File Handling ---');

  // 4.1 Empty Buffer (0 bytes)
  const emptyBuf = Buffer.alloc(0);
  let callsGroup4_1 = 0;
  const desktop4_1 = createMockDesktop({ '/tmp/empty.png': emptyBuf });
  const tools4_1 = getComputerTools(desktop4_1 as any, async () => { callsGroup4_1++; });
  const res4_1 = await tools4_1.send_sandbox_image.execute({ filePath: '/tmp/empty.png' });

  assert(callsGroup4_1 === 0, 'Empty 0-byte file: onSendImage is NEVER called');
  assert(res4_1.includes('Error: Image file "/tmp/empty.png" is empty (0 bytes)'), 'Empty 0-byte file: returns clean descriptive error');
  assert(!res4_1.includes('rejected by luminance pre-flight guard'), 'Empty 0-byte file: does not confuse with luminance guard');

  // 4.2 Empty Uint8Array (0 bytes)
  const emptyUint8 = new Uint8Array(0);
  let callsGroup4_2 = 0;
  const desktop4_2 = createMockDesktop({ '/tmp/empty.jpg': emptyUint8 });
  const tools4_2 = getComputerTools(desktop4_2 as any, async () => { callsGroup4_2++; });
  const res4_2 = await tools4_2.send_sandbox_image.execute({ filePath: '/tmp/empty.jpg' });

  assert(callsGroup4_2 === 0, 'Empty Uint8Array: onSendImage is NEVER called');
  assert(res4_2.includes('Error: Image file "/tmp/empty.jpg" is empty (0 bytes)'), 'Empty Uint8Array: returns clean descriptive error');

  // ----------------------------------------------------
  // TEST GROUP 5: Error Handling & Resilience
  // ----------------------------------------------------
  console.log('\n--- Group 5: Error Handling & Callback Failures ---');

  // 5.1 Sandbox file read throws ENOENT
  const desktop5_1 = createMockDesktop({
    '/tmp/missing.png': new Error('ENOENT: no such file or directory, open \'/tmp/missing.png\'')
  });
  let callsGroup5_1 = 0;
  const tools5_1 = getComputerTools(desktop5_1 as any, async () => { callsGroup5_1++; });
  const res5_1 = await tools5_1.send_sandbox_image.execute({ filePath: '/tmp/missing.png' });

  assert(callsGroup5_1 === 0, 'File read error: onSendImage is NOT called');
  assert(res5_1.includes('Failed to send image "/tmp/missing.png": ENOENT'), 'File read error: returns formatted failure message without crashing');

  // 5.2 onSendImage throws error (e.g. Telegram 400 or network drop)
  const desktop5_2 = createMockDesktop({ '/tmp/lit.png': whitePng });
  const tools5_2 = getComputerTools(desktop5_2 as any, async () => {
    throw new Error('ETELEGRAM: 400 Bad Request: PHOTO_INVALID_DIMENSIONS');
  });
  const res5_2 = await tools5_2.send_sandbox_image.execute({ filePath: '/tmp/lit.png' });

  assert(res5_2.includes('Failed to send image "/tmp/lit.png": ETELEGRAM: 400 Bad Request'), 'Delivery callback error: caught cleanly and returned');

  // 5.3 Missing onSendImage callback with Lit image
  const desktop5_3 = createMockDesktop({ '/tmp/lit.png': whitePng });
  const tools5_3 = getComputerTools(desktop5_3 as any, undefined);
  const res5_3 = await tools5_3.send_sandbox_image.execute({ filePath: '/tmp/lit.png' });

  assert(res5_3.includes('Error: Read image "/tmp/lit.png"'), 'Missing callback on lit image: returns informative callback error');

  // 5.4 Missing onSendImage callback with Pitch-Black image
  // The luminance check MUST trigger FIRST before checking for onSendImage callback
  const desktop5_4 = createMockDesktop({ '/tmp/black.png': pureBlackPng });
  const tools5_4 = getComputerTools(desktop5_4 as any, undefined);
  const res5_4 = await tools5_4.send_sandbox_image.execute({ filePath: '/tmp/black.png' });

  assert(res5_4.includes('rejected by luminance pre-flight guard'), 'Missing callback on black image: luminance guard fires FIRST and returns diagnostic alert');

  // ----------------------------------------------------
  // TEST GROUP 6: Caption & Argument Forwarding
  // ----------------------------------------------------
  console.log('\n--- Group 6: Caption & Argument Forwarding ---');

  let receivedCaption: string | undefined = 'initial';
  const desktop6_1 = createMockDesktop({ '/tmp/white.png': whitePng });
  const tools6_1 = getComputerTools(desktop6_1 as any, async (_buf: Buffer, caption?: string) => {
    receivedCaption = caption;
  });

  // 6.1 Custom caption with unicode / formatting
  await tools6_1.send_sandbox_image.execute({ filePath: '/tmp/white.png', caption: '🏠 Render: Cycles CPU 32 samples' });
  assert(receivedCaption === '🏠 Render: Cycles CPU 32 samples', 'Caption forwarding: forwards unicode caption intact');

  // 6.2 Omitted caption
  await tools6_1.send_sandbox_image.execute({ filePath: '/tmp/white.png' });
  assert(receivedCaption === undefined, 'Caption forwarding: forwards undefined when omitted');

  // ----------------------------------------------------
  // TEST GROUP 7: Malformed / Adversarial PNG Payloads
  // ----------------------------------------------------
  console.log('\n--- Group 7: Adversarial & Corrupted PNG Payloads ---');

  // 7.1 Corrupted IDAT stream (bad zlib compressed payload)
  const badIdatData = Buffer.from([0, 1, 2, 3, 4, 5, 6, 7]);
  const corruptedIdatPng = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    createChunk('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])),
    createChunk('IDAT', badIdatData),
    createChunk('IEND', Buffer.alloc(0))
  ]);
  let callsGroup7_1 = 0;
  const desktop7_1 = createMockDesktop({ '/tmp/corrupt_zlib.png': corruptedIdatPng });
  const tools7_1 = getComputerTools(desktop7_1 as any, async () => { callsGroup7_1++; });
  const res7_1 = await tools7_1.send_sandbox_image.execute({ filePath: '/tmp/corrupt_zlib.png' });

  assert(calculatePngLuminance(corruptedIdatPng) === null, 'Corrupt zlib stream: calculatePngLuminance safely returns null');
  assert(callsGroup7_1 === 1, 'Corrupt zlib stream: send_sandbox_image passes through to delivery without crashing');
  assert(res7_1.includes('Successfully delivered image'), 'Corrupt zlib stream: returns success');

  // 7.2 Truncated PNG (only 8 bytes signature)
  const truncatedSigPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let callsGroup7_2 = 0;
  const desktop7_2 = createMockDesktop({ '/tmp/truncated.png': truncatedSigPng });
  const tools7_2 = getComputerTools(desktop7_2 as any, async () => { callsGroup7_2++; });
  const res7_2 = await tools7_2.send_sandbox_image.execute({ filePath: '/tmp/truncated.png' });

  assert(calculatePngLuminance(truncatedSigPng) === null, 'Truncated PNG: calculatePngLuminance returns null');
  assert(callsGroup7_2 === 1, 'Truncated PNG: send_sandbox_image delivers safely');

  // 7.3 Unknown scanline filter type (e.g. filter 99)
  const badFilterScanline = Buffer.alloc(1 + 2 * 3);
  badFilterScanline[0] = 99; // Invalid filter type
  const badFilterPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2,
    scanlines: [badFilterScanline]
  });
  let callsGroup7_3 = 0;
  const desktop7_3 = createMockDesktop({ '/tmp/bad_filter.png': badFilterPng });
  const tools7_3 = getComputerTools(desktop7_3 as any, async () => { callsGroup7_3++; });
  const res7_3 = await tools7_3.send_sandbox_image.execute({ filePath: '/tmp/bad_filter.png' });

  assert(calculatePngLuminance(badFilterPng) === null, 'Invalid filter type: calculatePngLuminance returns null');
  assert(callsGroup7_3 === 1, 'Invalid filter type: send_sandbox_image delivers safely');

  // ----------------------------------------------------
  // TEST GROUP 8: High Concurrency & Reentrancy Stress
  // ----------------------------------------------------
  console.log('\n--- Group 8: High Concurrency Stress Test ---');

  const concurrentFiles: Record<string, Buffer> = {
    '/tmp/c_black.png': pureBlackPng,
    '/tmp/c_lit.png': whitePng,
    '/tmp/c_mock.bin': mock123,
    '/tmp/c_empty.png': emptyBuf
  };
  const desktop8 = createMockDesktop(concurrentFiles);
  let deliveredCount = 0;
  const tools8 = getComputerTools(desktop8 as any, async () => {
    deliveredCount++;
  });

  const promises: Promise<string>[] = [];
  // Launch 100 concurrent requests (25 of each type)
  for (let i = 0; i < 25; i++) {
    promises.push(tools8.send_sandbox_image.execute({ filePath: '/tmp/c_black.png' }));
    promises.push(tools8.send_sandbox_image.execute({ filePath: '/tmp/c_lit.png' }));
    promises.push(tools8.send_sandbox_image.execute({ filePath: '/tmp/c_mock.bin' }));
    promises.push(tools8.send_sandbox_image.execute({ filePath: '/tmp/c_empty.png' }));
  }

  const results = await Promise.all(promises);

  const blackResults = results.filter(r => r.includes('rejected by luminance pre-flight guard'));
  const litResults = results.filter(r => r.includes('Successfully delivered image "/tmp/c_lit.png"'));
  const mockResults = results.filter(r => r.includes('Successfully delivered image "/tmp/c_mock.bin"'));
  const emptyResults = results.filter(r => r.includes('is empty (0 bytes)'));

  assert(blackResults.length === 25, 'Concurrency: 25/25 black images rejected');
  assert(litResults.length === 25, 'Concurrency: 25/25 lit images approved');
  assert(mockResults.length === 25, 'Concurrency: 25/25 mock buffers approved');
  assert(emptyResults.length === 25, 'Concurrency: 25/25 empty files rejected cleanly');
  assert(deliveredCount === 50, 'Concurrency: onSendImage called exactly 50 times (25 lit + 25 mock)');

  // ----------------------------------------------------
  // Summary
  // ----------------------------------------------------
  console.log('\n======================================================');
  console.log(`STRESS TEST RESULTS: ${passed} passed, ${failed} failed`);
  console.log('======================================================\n');

  return { passed, failed };
}

runAdversarialChallenges().then(({ passed, failed }) => {
  if (failed > 0) {
    process.exit(1);
  }
});
