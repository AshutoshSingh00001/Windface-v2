import zlib from 'node:zlib';
import assert from 'node:assert';
import { calculatePngLuminance } from './src/png';
import { getComputerTools } from './src/tools/computer_use';
import { buildTestPng } from './test_png_luminance';

async function runAdversarialTestSuite() {
  console.log('================================================================');
  console.log('Milestone 1 Adversarial Challenge Test Harness');
  console.log('Testing send_sandbox_image with calculatePngLuminance pre-flight');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function test(description: string, fn: () => void | Promise<void>) {
    try {
      const res = fn();
      if (res instanceof Promise) {
        return res
          .then(() => {
            console.log(`  ✅ PASS: ${description}`);
            passed++;
          })
          .catch((err) => {
            console.error(`  ❌ FAIL: ${description}`);
            console.error(`     Error: ${err.message || err}`);
            failed++;
          });
      } else {
        console.log(`  ✅ PASS: ${description}`);
        passed++;
        return Promise.resolve();
      }
    } catch (err: any) {
      console.error(`  ❌ FAIL: ${description}`);
      console.error(`     Error: ${err.message || err}`);
      failed++;
      return Promise.resolve();
    }
  }

  // --- Helpers to build test images ---
  const blackRgbPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2, // RGB
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 0, 0, 0, 0, 0, 0]), // Filter 0, 2 pixels [0,0,0], [0,0,0]
      Buffer.from([0, 0, 0, 0, 0, 0, 0])
    ]
  });

  const blackRgbaPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 6, // RGBA
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 0, 0, 0, 255, 0, 0, 0, 255]),
      Buffer.from([0, 0, 0, 0, 255, 0, 0, 0, 255])
    ]
  });

  const blackRgbaZeroAlphaPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 6, // RGBA
    bitDepth: 8,
    scanlines: [Buffer.from([0, 0, 0, 0, 0])]
  });

  const underexposedGrayPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 0, // Grayscale
    bitDepth: 8,
    scanlines: [Buffer.from([0, 4, 4])] // luminance = 4.00 (< 5.0)
  });

  const boundaryBelowPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 2, // RGB
    bitDepth: 8,
    scanlines: [Buffer.from([0, 5, 4, 4])] // lum = 0.299*5 + 0.587*4 + 0.114*4 = 4.299 (< 5.0)
  });

  const boundaryExactPng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 2, // RGB
    bitDepth: 8,
    scanlines: [Buffer.from([0, 5, 5, 5])] // lum = 5.00 (>= 5.0)
  });

  const litRgbPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2, // RGB
    bitDepth: 8,
    scanlines: [
      Buffer.from([0, 100, 150, 200, 120, 160, 210]),
      Buffer.from([0, 110, 170, 220, 130, 180, 230])
    ]
  });

  const litWhitePng = buildTestPng({
    width: 1,
    height: 1,
    colorType: 2,
    bitDepth: 8,
    scanlines: [Buffer.from([0, 255, 255, 255])] // lum = 255.00
  });

  const indexedBlackPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 3, // Indexed
    bitDepth: 8,
    palette: Buffer.from([0, 0, 0, 2, 2, 2]),
    scanlines: [Buffer.from([0, 0, 1])] // lum = (0 + 2)/2 = 1.00 (< 5.0)
  });

  const paethFilteredBlackPng = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2, // RGB
    bitDepth: 8,
    scanlines: [Buffer.from([4, 0, 0, 0, 0, 0, 0])] // Paeth filter with 0 delta -> 0
  });

  // -------------------------------------------------------------
  // Group 1: Pitch-black & Underexposed PNGs (< 5.0)
  // -------------------------------------------------------------
  console.log('--- Group 1: Pitch-Black & Underexposed PNGs (< 5.0) ---');

  await test('1.1 Pitch-black RGB PNG: onSendImage NOT called, diagnostic alert returned', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => blackRgbPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({
      filePath: '/home/user/render_black.png',
      caption: 'Black Render'
    });

    assert.strictEqual(callCount, 0, 'Callback must never be called for pitch-black PNG');
    assert(result.startsWith('Error: Rendered image "/home/user/render_black.png" rejected by luminance pre-flight guard'), 'Must start with rejection header');
    assert(result.includes('average luminance is 0.00/255 (< 2%)'), 'Must report 0.00 luminance');
    assert(result.includes('1. World Environment Lighting: Add a soft daylight World background node (Color: (0.85, 0.88, 0.92, 1.0), Strength: 1.2).'), 'Must contain World Environment fix');
    assert(result.includes('2. Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint) and set scene.camera = cam_obj.'), 'Must contain Camera Orientation fix');
    assert(result.includes('3. Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage (>= 2000W).'), 'Must contain Lighting Wattage fix');
    assert(result.includes('Please fix the Blender script lighting and camera, re-render, and resend.'), 'Must advise resend');
  });

  await test('1.2 Pitch-black RGBA PNG: onSendImage NOT called, blocked cleanly', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => blackRgbaPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/render_rgba_black.png' });
    assert.strictEqual(callCount, 0, 'Callback must never be called');
    assert(result.includes('rejected by luminance pre-flight guard'), 'Must be rejected');
  });

  await test('1.3 Pitch-black RGBA with zero alpha: luminance computes RGB channels without crashing', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => blackRgbaZeroAlphaPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/transparent_black.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('rejected by luminance pre-flight guard'));
  });

  await test('1.4 Underexposed Grayscale (lum = 4.00 < 5.0): onSendImage NOT called', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => underexposedGrayPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/under_gray.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('average luminance is 4.00/255 (< 2%)'));
  });

  await test('1.5 Boundary below threshold (lum = 4.30 < 5.0): onSendImage NOT called', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => boundaryBelowPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/boundary_below.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('rejected by luminance pre-flight guard'));
  });

  await test('1.6 Indexed color pitch-black PNG: onSendImage NOT called', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => indexedBlackPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/indexed_black.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('rejected by luminance pre-flight guard'));
    assert(result.includes('average luminance is 1.00/255'));
  });

  await test('1.7 Paeth-filtered pitch-black PNG: onSendImage NOT called', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => paethFilteredBlackPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/paeth_black.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('rejected by luminance pre-flight guard'));
  });

  // -------------------------------------------------------------
  // Group 2: Lit PNGs (>= 5.0)
  // -------------------------------------------------------------
  console.log('\n--- Group 2: Lit PNGs (>= 5.0) ---');

  await test('2.1 Exact threshold boundary (lum = 5.00): onSendImage IS called, success returned', async () => {
    let deliveredBuf: Buffer | null = null;
    let deliveredCaption: string | undefined = undefined;
    const desktop = {
      files: { read: async () => boundaryExactPng }
    };
    const tools = getComputerTools(desktop as any, async (buf: Buffer, caption?: string) => {
      deliveredBuf = buf;
      deliveredCaption = caption;
    });

    const result = await tools.send_sandbox_image.execute({
      filePath: '/boundary_exact.png',
      caption: 'Threshold image'
    });

    assert(deliveredBuf !== null, 'Callback must be called');
    assert.strictEqual(deliveredBuf!.length, boundaryExactPng.length);
    assert.strictEqual(deliveredCaption, 'Threshold image');
    assert(result.includes('Successfully delivered image "/boundary_exact.png"'));
  });

  await test('2.2 Lit RGB PNG: onSendImage IS called with correct buffer and caption', async () => {
    let deliveredBuf: Buffer | null = null;
    let deliveredCaption: string | undefined = undefined;
    const desktop = {
      files: { read: async () => litRgbPng }
    };
    const tools = getComputerTools(desktop as any, async (buf: Buffer, caption?: string) => {
      deliveredBuf = buf;
      deliveredCaption = caption;
    });

    const result = await tools.send_sandbox_image.execute({
      filePath: '/home/user/render.png',
      caption: 'Blender 3D Render'
    });

    assert(deliveredBuf !== null, 'Callback must be called');
    assert.strictEqual(deliveredBuf!.length, litRgbPng.length);
    assert.strictEqual(deliveredCaption, 'Blender 3D Render');
    assert(result.includes(`Successfully delivered image "/home/user/render.png" (${litRgbPng.length} bytes) to the user on Telegram.`));
  });

  await test('2.3 Full white PNG (lum = 255.0): onSendImage IS called', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => litWhitePng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/white.png' });
    assert.strictEqual(callCount, 1);
    assert(result.includes('Successfully delivered image'));
  });

  // -------------------------------------------------------------
  // Group 3: Mock Non-PNG Files & Raw Bytes
  // -------------------------------------------------------------
  console.log('\n--- Group 3: Mock Non-PNG Files & Raw Bytes ---');

  await test('3.1 3-byte mock buffer [1, 2, 3]: onSendImage IS called without error', async () => {
    let deliveredBuf: Buffer | null = null;
    const rawMock = new Uint8Array([1, 2, 3]);
    const desktop = {
      files: { read: async () => rawMock }
    };
    const tools = getComputerTools(desktop as any, async (buf: Buffer) => {
      deliveredBuf = buf;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/mock3.dat' });
    assert(deliveredBuf !== null, 'Callback must be called for non-PNG');
    assert.deepStrictEqual(Array.from(deliveredBuf!), [1, 2, 3]);
    assert(result.includes('Successfully delivered image "/mock3.dat" (3 bytes)'));
  });

  await test('3.2 4-byte mock buffer [1, 2, 3, 4]: onSendImage IS called without error', async () => {
    let callCount = 0;
    const rawMock = new Uint8Array([1, 2, 3, 4]);
    const desktop = {
      files: { read: async () => rawMock }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/mock4.dat' });
    assert.strictEqual(callCount, 1);
    assert(result.includes('Successfully delivered image'));
  });

  await test('3.3 Non-PNG text file: passes through safely to callback', async () => {
    let deliveredBuf: Buffer | null = null;
    const textBytes = Buffer.from('Just some plain text data disguised as image');
    const desktop = {
      files: { read: async () => textBytes }
    };
    const tools = getComputerTools(desktop as any, async (buf: Buffer) => {
      deliveredBuf = buf;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/fake_image.txt' });
    assert(deliveredBuf !== null);
    assert.strictEqual(deliveredBuf!.toString(), 'Just some plain text data disguised as image');
    assert(result.includes('Successfully delivered image'));
  });

  await test('3.4 Interlaced Adam7 PNG: unsupported format returns null and passes through to callback', async () => {
    let callCount = 0;
    const interlacedPng = buildTestPng({
      width: 2,
      height: 2,
      colorType: 0,
      bitDepth: 8,
      interlaceMethod: 1, // Adam7
      scanlines: [Buffer.from([0, 0])]
    });
    const desktop = {
      files: { read: async () => interlacedPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/interlaced.png' });
    assert.strictEqual(callCount, 1, 'Interlaced PNG passes through without rejection');
    assert(result.includes('Successfully delivered image'));
  });

  // -------------------------------------------------------------
  // Group 4: Empty & Zero-Byte Files
  // -------------------------------------------------------------
  console.log('\n--- Group 4: Empty & Zero-Byte Files ---');

  await test('4.1 Zero-byte Uint8Array: onSendImage NOT called, clean error returned', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => new Uint8Array(0) }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/empty.png' });
    assert.strictEqual(callCount, 0, 'Callback must never be called on 0-byte file');
    assert.strictEqual(
      result,
      'Error: Image file "/empty.png" is empty (0 bytes). Ensure rendering/creation completed successfully before sending.'
    );
  });

  await test('4.2 Zero-byte Buffer: onSendImage NOT called, clean error returned', async () => {
    let callCount = 0;
    const desktop = {
      files: { read: async () => Buffer.alloc(0) }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/zero.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('is empty (0 bytes)'));
  });

  // -------------------------------------------------------------
  // Group 5: Edge Cases, Corrupt Buffers & Missing Callbacks
  // -------------------------------------------------------------
  console.log('\n--- Group 5: Edge Cases, Corrupt Buffers & Error Handling ---');

  await test('5.1 Missing file (read error): onSendImage NOT called, error caught cleanly', async () => {
    let callCount = 0;
    const desktop = {
      files: {
        read: async () => {
          throw new Error('ENOENT: no such file or directory');
        }
      }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/nonexistent.png' });
    assert.strictEqual(callCount, 0);
    assert(result.includes('Failed to send image "/nonexistent.png": ENOENT: no such file or directory'));
  });

  await test('5.2 Undefined onSendImage callback with Lit PNG: reports callback error cleanly', async () => {
    const desktop = {
      files: { read: async () => litRgbPng }
    };
    // No callback passed
    const tools = getComputerTools(desktop as any, undefined);

    const result = await tools.send_sandbox_image.execute({ filePath: '/render.png' });
    assert(result.includes('Error: Read image "/render.png"'));
    assert(result.includes('no image delivery callback was configured to send it to Telegram'));
  });

  await test('5.3 Undefined onSendImage callback with Pitch-black PNG: pre-flight rejects BEFORE checking callback', async () => {
    const desktop = {
      files: { read: async () => blackRgbPng }
    };
    const tools = getComputerTools(desktop as any, undefined);

    const result = await tools.send_sandbox_image.execute({ filePath: '/render.png' });
    assert(result.includes('rejected by luminance pre-flight guard'), 'Must reject on luminance even if callback is undefined');
    assert(result.includes('World Environment Lighting'));
  });

  await test('5.4 onSendImage callback throws exception: handled cleanly without crash', async () => {
    const desktop = {
      files: { read: async () => litRgbPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      throw new Error('ETELEGRAM: 429 Too Many Requests (rate limit exceeded)');
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/render.png' });
    assert(result.includes('Failed to send image "/render.png": ETELEGRAM: 429 Too Many Requests'));
  });

  await test('5.5 Truncated PNG header (< 8 bytes): calculatePngLuminance returns null, passed safely', async () => {
    let callCount = 0;
    const truncatedBuf = Buffer.from([0x89, 0x50, 0x4e]); // only 3 bytes
    const desktop = {
      files: { read: async () => truncatedBuf }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/truncated.png' });
    assert.strictEqual(callCount, 1);
    assert(result.includes('Successfully delivered image'));
  });

  await test('5.6 Corrupted IDAT stream in PNG: calculatePngLuminance returns null, does not throw unhandled error', async () => {
    let callCount = 0;
    const corruptIdatPng = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      // Valid IHDR chunk
      Buffer.from([
        0, 0, 0, 13, // len
        0x49, 0x48, 0x44, 0x52, // IHDR
        0, 0, 0, 1, // width 1
        0, 0, 0, 1, // height 1
        8, 2, 0, 0, 0, // 8-bit RGB
        0, 0, 0, 0 // dummy crc
      ]),
      // Corrupt IDAT chunk (garbage compressed data)
      Buffer.from([
        0, 0, 0, 10,
        0x49, 0x44, 0x41, 0x54,
        0xde, 0xad, 0xbe, 0xef, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06,
        0, 0, 0, 0
      ]),
      // IEND
      Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])
    ]);

    const desktop = {
      files: { read: async () => corruptIdatPng }
    };
    const tools = getComputerTools(desktop as any, async () => {
      callCount++;
    });

    const result = await tools.send_sandbox_image.execute({ filePath: '/corrupt_idat.png' });
    assert.strictEqual(callCount, 1, 'Corrupted IDAT does not crash pre-flight');
    assert(result.includes('Successfully delivered image'));
  });

  console.log('\n================================================================');
  console.log(`Adversarial Test Suite Results: ${passed} passed, ${failed} failed`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAdversarialTestSuite().catch((err) => {
  console.error('Fatal test harness failure:', err);
  process.exit(1);
});
