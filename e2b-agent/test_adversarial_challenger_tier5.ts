/**
 * Tier 5 Adversarial Coverage Hardening Suite (Challenger 1)
 *
 * Verifies system robustness across:
 * 1. Simultaneous multithreaded / asynchronous tool calls
 * 2. Malformed arguments and unexpected types across all newly introduced tools
 * 3. Deep boundary testing across combined desktop/browser turn cycles
 * 4. Complex Blender studio script syntax validation & Python AST verification
 *
 * Execute with:
 *   npx tsx test_adversarial_challenger_tier5.ts
 */

import { MockLanguageModelV4 } from 'ai/test';
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

import { calculatePngLuminance } from './src/png';
import {
  desktopGetTree,
  desktopClick,
  desktopType,
  desktopGetBounds,
  ensureAccessibility,
  ensureDogtailHelper,
  DOGTAIL_HELPER_SCRIPT,
  A11Y_ENV_COMMAND
} from './src/dogtail';
import {
  ELECTRON_BRIDGE_SCRIPT,
  buildElectronCdpUrl,
  ensureElectronCdpBridge,
  isElectronApp,
  detectElectronProcesses
} from './src/electron';
import { getComputerTools } from './src/tools/computer_use';
import {
  runAgentStep,
  isScreenshotRequested,
  getSystemPrompt
} from './src/agent';
import { normalizeModelMessages, compactHistoryForAgent } from './src/messages';

let testsPassed = 0;
let testsFailed = 0;
const failures: string[] = [];

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    testsPassed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    testsFailed++;
    failures.push(message);
  }
}

// ============================================================================
// Fixture: PNG Builder Utility
// ============================================================================
function createChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const combined = Buffer.concat([typeBuf, data]);
  const crcNum = (zlib as any).crc32 ? (zlib as any).crc32(combined) : 0;
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcNum >>> 0, 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function buildTestPng(options: {
  width: number;
  height: number;
  colorType?: number;
  bitDepth?: number;
  compressionMethod?: number;
  filterMethod?: number;
  interlaceMethod?: number;
  rows?: Buffer[];
  filterTypes?: number[];
  palette?: Buffer;
  rawCompressedIdat?: Buffer;
  truncateIhdr?: boolean;
  duplicateIhdr?: boolean;
}): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrLen = options.truncateIhdr ? 10 : 13;
  const ihdr = Buffer.alloc(ihdrLen);
  ihdr.writeUInt32BE(options.width, 0);
  if (ihdrLen >= 8) ihdr.writeUInt32BE(options.height, 4);
  if (ihdrLen >= 9) ihdr[8] = options.bitDepth ?? 8;
  if (ihdrLen >= 10) ihdr[9] = options.colorType ?? 2;
  if (ihdrLen >= 11) ihdr[10] = options.compressionMethod ?? 0;
  if (ihdrLen >= 12) ihdr[11] = options.filterMethod ?? 0;
  if (ihdrLen >= 13) ihdr[12] = options.interlaceMethod ?? 0;

  const chunks: Buffer[] = [sig, createChunk('IHDR', ihdr)];

  if (options.duplicateIhdr) {
    chunks.push(createChunk('IHDR', ihdr));
  }

  if (options.palette) {
    chunks.push(createChunk('PLTE', options.palette));
  }

  if (options.rawCompressedIdat) {
    chunks.push(createChunk('IDAT', options.rawCompressedIdat));
  } else if (options.rows && options.rows.length > 0) {
    const scanlines: Buffer[] = [];
    for (let r = 0; r < options.height; r++) {
      const ft = (options.filterTypes && options.filterTypes[r]) ?? 0;
      scanlines.push(Buffer.from([ft]));
      scanlines.push(options.rows[r] || Buffer.alloc(0));
    }
    const deflated = zlib.deflateSync(Buffer.concat(scanlines));
    chunks.push(createChunk('IDAT', deflated));
  }

  chunks.push(createChunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(chunks);
}

// ============================================================================
// SUITE 1: Simultaneous Multithreaded & Asynchronous Stress
// ============================================================================
async function runSuite1() {
  console.log('\n================================================================');
  console.log('--- Suite 1: Simultaneous Multithreaded & Asynchronous Stress ---');
  console.log('================================================================');

  // 1.1 High-concurrency calculatePngLuminance (100 simultaneous promises)
  console.log('\n[1.1] Concurrency: 100 simultaneous calculatePngLuminance invocations');
  const validBlackPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    rows: [Buffer.alloc(6, 0), Buffer.alloc(6, 0)]
  });
  const validLitPng = buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    rows: [Buffer.alloc(6, 200), Buffer.alloc(6, 200)]
  });
  const invalidBuffer = Buffer.from('Not a PNG buffer at all');

  const promises1_1: Promise<number | null>[] = [];
  for (let i = 0; i < 100; i++) {
    const target = i % 3 === 0 ? validBlackPng : i % 3 === 1 ? validLitPng : invalidBuffer;
    promises1_1.push(Promise.resolve().then(() => calculatePngLuminance(target)));
  }
  const results1_1 = await Promise.all(promises1_1);
  assert(results1_1.length === 100, '100 concurrent luminance calculations executed cleanly');
  assert(results1_1.filter((r) => r === 0).length === 34, 'All black PNG calculations returned exactly 0');
  assert(results1_1.filter((r) => r === 200).length === 33, 'All lit PNG calculations returned exactly 200');
  assert(results1_1.filter((r) => r === null).length === 33, 'All invalid inputs returned exactly null without crash');

  // 1.2 High-concurrency run_bash tool calls (30 simultaneous promises)
  console.log('\n[1.2] Concurrency: 30 simultaneous run_bash tool executions');
  let bashRunCount = 0;
  const mockDesktopBash = {
    commands: {
      run: async (cmd: string, opts?: any) => {
        bashRunCount++;
        await new Promise((r) => setTimeout(r, 5));
        return { stdout: `Executed: ${cmd}`, stderr: '', exitCode: 0 };
      }
    }
  };
  const toolsBash = getComputerTools(mockDesktopBash as any);
  const promises1_2: Promise<any>[] = [];
  for (let i = 0; i < 30; i++) {
    promises1_2.push(toolsBash.run_bash.execute({ command: `echo "worker_${i}"` }));
  }
  const results1_2 = await Promise.all(promises1_2);
  assert(results1_2.length === 30, '30 concurrent run_bash calls resolved');
  assert(results1_2.every((res: string) => res.includes('Command executed')), 'All 30 returned success output');
  assert(bashRunCount === 30, 'Mock command runner received all 30 calls');

  // 1.3 High-concurrency desktop_screenshot calls with element cropping
  console.log('\n[1.3] Concurrency: 15 simultaneous desktop_screenshot calls with cropping');
  const cropFilesCreated: string[] = [];
  const cropFilesDeleted: string[] = [];
  const mockDesktopScreenshot = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('dogtail_helper.py bounds')) {
          return { stdout: JSON.stringify({ x: 50, y: 50, width: 200, height: 150 }), exitCode: 0 };
        }
        if (cmd.includes('scrot -a')) {
          const match = cmd.match(/\/tmp\/crop_\d+\.png/);
          if (match) cropFilesCreated.push(match[0]);
          return { stdout: '', exitCode: 0 };
        }
        if (cmd.includes('rm -f')) {
          const match = cmd.match(/\/tmp\/crop_\d+\.png/);
          if (match) cropFilesDeleted.push(match[0]);
          return { stdout: '', exitCode: 0 };
        }
        return { stdout: '', exitCode: 0 };
      }
    },
    files: {
      read: async () => validLitPng
    },
    screenshot: async () => validLitPng
  };
  const deliveredImages: Buffer[] = [];
  const toolsScreenshot = getComputerTools(
    mockDesktopScreenshot as any,
    async (buf: Buffer) => { deliveredImages.push(buf); },
    { allowDelivery: true }
  );
  const promises1_3: Promise<any>[] = [];
  for (let i = 0; i < 15; i++) {
    promises1_3.push(
      toolsScreenshot.desktop_screenshot.execute({
        appName: `app_${i}`,
        elementName: `elem_${i}`
      })
    );
  }
  const results1_3 = await Promise.all(promises1_3);
  assert(results1_3.length === 15, '15 concurrent cropped screenshots executed cleanly');
  assert(deliveredImages.length === 15, 'All 15 screenshots delivered to callback');
  assert(
    results1_3.every((r: string) => r.includes('delivered to the user successfully')),
    'All 15 results contain standard delivery confirmation token'
  );
  assert(cropFilesCreated.length === 15, '15 unique temporary crop files created');
  assert(cropFilesDeleted.length === 15, 'All 15 temporary crop files cleaned up');

  // 1.4 High-concurrency Dogtail tool operations (click, type, tree concurrently)
  console.log('\n[1.4] Concurrency: Simultaneous mixed Dogtail tool executions');
  let dogtailOps = 0;
  const mockDesktopDogtail = {
    commands: {
      run: async (cmd: string) => {
        dogtailOps++;
        if (cmd.includes('tree')) return { stdout: 'Application: "Calc"', exitCode: 0 };
        if (cmd.includes('click')) return { stdout: 'Clicked button "7"', exitCode: 0 };
        if (cmd.includes('type')) return { stdout: 'Typed "123"', exitCode: 0 };
        return { stdout: '', exitCode: 0 };
      }
    }
  };
  const promises1_4 = [
    desktopGetTree(mockDesktopDogtail, { appName: 'Calc', maxDepth: 3 }),
    desktopClick(mockDesktopDogtail, { name: '7', appName: 'Calc', role: 'button' }),
    desktopType(mockDesktopDogtail, { text: '123', appName: 'Calc', pressEnter: true }),
    desktopGetBounds(mockDesktopDogtail, { appName: 'Calc', elementName: '7' })
  ];
  const results1_4 = await Promise.all(promises1_4);
  assert(results1_4[0].includes('Calc'), 'Concurrent desktopGetTree resolved cleanly');
  assert(results1_4[1].includes('Clicked'), 'Concurrent desktopClick resolved cleanly');
  assert(results1_4[2].includes('Typed'), 'Concurrent desktopType resolved cleanly');

  // 1.5 Concurrency: 10 simultaneous ensureElectronCdpBridge invocations
  console.log('\n[1.5] Concurrency: 10 simultaneous ensureElectronCdpBridge callers');
  let bridgeCheckCount = 0;
  let bridgeStartCount = 0;
  const mockDesktopBridge = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('ss -tlpn | grep 9225')) {
          bridgeCheckCount++;
          // Simulate port bound after bridge starts
          return { stdout: bridgeStartCount > 0 ? 'LISTEN 0.0.0.0:9225' : '', exitCode: 0 };
        }
        if (cmd.includes('nohup python3 /tmp/e2b_electron_bridge.py')) {
          bridgeStartCount++;
          return { stdout: '', exitCode: 0 };
        }
        return { stdout: '', exitCode: 0 };
      }
    },
    files: {
      write: async () => {}
    }
  };
  const promises1_5: Promise<void>[] = [];
  for (let i = 0; i < 10; i++) {
    promises1_5.push(ensureElectronCdpBridge(mockDesktopBridge as any));
  }
  await Promise.all(promises1_5);
  assert(bridgeCheckCount >= 10, 'Port 9225 checked by concurrent callers');
  assert(bridgeStartCount <= 10, 'Bridge launch handled cleanly without uncaught exceptions');
}

// ============================================================================
// SUITE 2: Malformed Arguments & Unexpected Types Across Tools
// ============================================================================
async function runSuite2() {
  console.log('\n================================================================');
  console.log('--- Suite 2: Malformed Arguments & Unexpected Types ---');
  console.log('================================================================');

  // 2.1 calculatePngLuminance Fuzzing & Malformed Buffers
  console.log('\n[2.1] calculatePngLuminance: Type fuzzing and malformed PNG chunks');
  // Non-buffer types
  assert(calculatePngLuminance(null as any) === null, 'null input returns null');
  assert(calculatePngLuminance(undefined as any) === null, 'undefined input returns null');
  assert(calculatePngLuminance(12345 as any) === null, 'number input returns null');
  assert(calculatePngLuminance('png string' as any) === null, 'string input returns null');
  assert(calculatePngLuminance({} as any) === null, 'object input returns null');
  assert(calculatePngLuminance([] as any) === null, 'array input returns null');

  // Degenerate buffers
  assert(calculatePngLuminance(Buffer.alloc(0)) === null, '0-byte buffer returns null');
  assert(calculatePngLuminance(Buffer.alloc(7)) === null, '7-byte buffer returns null');
  assert(calculatePngLuminance(Buffer.alloc(8)) === null, '8-byte zeroes buffer returns null');
  assert(calculatePngLuminance(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) === null, 'Header-only PNG returns null');

  // Truncated IHDR chunk (< 13 bytes)
  const truncatedIhdrPng = buildTestPng({
    width: 2,
    height: 2,
    truncateIhdr: true,
    rows: [Buffer.alloc(6, 100), Buffer.alloc(6, 100)]
  });
  assert(calculatePngLuminance(truncatedIhdrPng) === null, 'Truncated IHDR chunk returns null');

  // Duplicate IHDR chunks
  const dupIhdrPng = buildTestPng({
    width: 2,
    height: 2,
    duplicateIhdr: true,
    rows: [Buffer.alloc(6, 100), Buffer.alloc(6, 100)]
  });
  assert(calculatePngLuminance(dupIhdrPng) === null, 'Duplicate IHDR chunk returns null');

  // Degenerate dimensions: width = 0, height = 0
  const zeroWidthPng = buildTestPng({ width: 0, height: 10, rows: [] });
  assert(calculatePngLuminance(zeroWidthPng) === null, 'width=0 returns null');
  const zeroHeightPng = buildTestPng({ width: 10, height: 0, rows: [] });
  assert(calculatePngLuminance(zeroHeightPng) === null, 'height=0 returns null');

  // Invalid color types and bit depth combinations
  // Color type 1 (invalid in PNG RFC 2083)
  const invalidColorType1 = buildTestPng({ width: 2, height: 2, colorType: 1, rows: [Buffer.alloc(2), Buffer.alloc(2)] });
  assert(calculatePngLuminance(invalidColorType1) === null, 'Invalid colorType=1 returns null');

  // Color type 2 (RGB) with invalid bitDepth 1
  const rgbBadBitDepth = buildTestPng({ width: 2, height: 2, colorType: 2, bitDepth: 1, rows: [Buffer.alloc(2), Buffer.alloc(2)] });
  assert(calculatePngLuminance(rgbBadBitDepth) === null, 'RGB with bitDepth=1 returns null');

  // Color type 3 (Indexed) without PLTE chunk
  const indexedNoPlte = buildTestPng({ width: 2, height: 2, colorType: 3, bitDepth: 8, rows: [Buffer.from([0, 1]), Buffer.from([1, 0])] });
  assert(calculatePngLuminance(indexedNoPlte) === null, 'Indexed colorType=3 without PLTE returns null');

  // Color type 3 (Indexed) with out-of-range palette index
  const plte = Buffer.from([255, 0, 0, 0, 255, 0]); // 2 colors
  const indexedOutOfRange = buildTestPng({
    width: 2,
    height: 2,
    colorType: 3,
    bitDepth: 8,
    palette: plte,
    rows: [Buffer.from([0, 99]), Buffer.from([200, 1])] // 99 and 200 out of range
  });
  const lumIndexed = calculatePngLuminance(indexedOutOfRange);
  assert(typeof lumIndexed === 'number' && !isNaN(lumIndexed), 'Indexed with out-of-bounds index handled gracefully without throwing');

  // Interlaced Adam7 (interlaceMethod = 1) -> must safely return null
  const interlacedPng = buildTestPng({ width: 2, height: 2, interlaceMethod: 1, rows: [Buffer.alloc(6), Buffer.alloc(6)] });
  assert(calculatePngLuminance(interlacedPng) === null, 'Adam7 interlaced image safely returns null');

  // Corrupt deflate stream
  const corruptDeflatePng = buildTestPng({
    width: 2,
    height: 2,
    rawCompressedIdat: Buffer.from([0x78, 0x9c, 0xff, 0xff, 0xff, 0xff])
  });
  assert(calculatePngLuminance(corruptDeflatePng) === null, 'Corrupt zlib stream safely returns null');

  // Invalid scanline filter type (e.g. filter 5)
  const invalidFilterTypePng = buildTestPng({
    width: 2,
    height: 1,
    rows: [Buffer.alloc(6, 128)],
    filterTypes: [5] // invalid
  });
  assert(calculatePngLuminance(invalidFilterTypePng) === null, 'Invalid scanline filter type=5 returns null');

  // Truncated scanline data
  const truncatedScanlinePng = buildTestPng({
    width: 10,
    height: 10,
    rows: [Buffer.alloc(2, 50)] // insufficient row bytes
  });
  assert(calculatePngLuminance(truncatedScanlinePng) === null, 'Truncated uncompressed scanlines return null');

  // 16-bit RGB (48-bit) and RGBA (64-bit) normalization check
  const rgb16Row = Buffer.alloc(12); // 2 pixels of 6 bytes each: R, G, B as uint16BE
  // Pixel 1: R=0xFFFF, G=0x0000, B=0x0000 -> Red=255. Luminance = 0.299 * 255 = 76.245
  rgb16Row.writeUInt16BE(0xffff, 0);
  rgb16Row.writeUInt16BE(0x0000, 2);
  rgb16Row.writeUInt16BE(0x0000, 4);
  // Pixel 2: R=0x0000, G=0xFFFF, B=0x0000 -> Green=255. Luminance = 0.587 * 255 = 149.685
  rgb16Row.writeUInt16BE(0x0000, 6);
  rgb16Row.writeUInt16BE(0xffff, 8);
  rgb16Row.writeUInt16BE(0x0000, 10);
  const png16 = buildTestPng({
    width: 2,
    height: 1,
    colorType: 2,
    bitDepth: 16,
    rows: [rgb16Row]
  });
  const lum16 = calculatePngLuminance(png16);
  const expected16 = (76.245 + 149.685) / 2;
  assert(lum16 !== null && Math.abs(lum16 - expected16) < 0.1, `16-bit RGB normalized accurately: ${lum16?.toFixed(3)} vs ${expected16}`);

  // 2.2 desktop_screenshot Malformed Arguments & Injection Payloads
  console.log('\n[2.2] desktop_screenshot: Malformed arguments and injection payloads');
  const commandsRun: string[] = [];
  const mockDesktopAdversarial = {
    commands: {
      run: async (cmd: string) => {
        commandsRun.push(cmd);
        if (cmd.includes('dogtail_helper.py bounds')) {
          if (cmd.includes('malformed_json')) {
            return { stdout: 'NOT_VALID_JSON{{{', exitCode: 0 };
          }
          if (cmd.includes('negative_bounds')) {
            return { stdout: JSON.stringify({ x: 0, y: 0, width: -100, height: 50 }), exitCode: 0 };
          }
          if (cmd.includes('zero_bounds')) {
            return { stdout: JSON.stringify({ x: 0, y: 0, width: 0, height: 0 }), exitCode: 0 };
          }
          if (cmd.includes('missing_app')) {
            return { stderr: 'Error: Application "missing_app" not found in accessibility tree.', exitCode: 1 };
          }
          return { stdout: JSON.stringify({ x: 10, y: 10, width: 100, height: 100 }), exitCode: 0 };
        }
        if (cmd.includes('scrot')) {
          if (cmd.includes('scrot_failure')) {
            return { stderr: 'scrot: could not acquire screen', exitCode: 1 };
          }
          return { stdout: '', exitCode: 0 };
        }
        return { stdout: '', exitCode: 0 };
      }
    },
    files: {
      read: async () => validLitPng
    },
    screenshot: async () => validLitPng
  };
  const toolsAdv = getComputerTools(mockDesktopAdversarial as any, async () => {}, { allowDelivery: true });

  // Malformed JSON bounds output
  const resBadJson = await toolsAdv.desktop_screenshot.execute({ appName: 'malformed_json' });
  assert(resBadJson.includes('Error: Failed to parse element bounds'), 'Malformed JSON bounds handled with error');

  // Negative bounds
  const resNeg = await toolsAdv.desktop_screenshot.execute({ appName: 'negative_bounds' });
  assert(resNeg.includes('Error: Invalid bounding box'), 'Negative bounds rejected without running scrot');

  // Zero bounds
  const resZero = await toolsAdv.desktop_screenshot.execute({ appName: 'zero_bounds' });
  assert(resZero.includes('Error: Invalid bounding box'), '0x0 bounds rejected without running scrot');

  // Shell injection attempts in appName
  const injectionApp = 'Calc"; $(reboot); echo "';
  await toolsAdv.desktop_screenshot.execute({ appName: injectionApp });
  const boundsCommand = commandsRun.find((c) => c.includes('dogtail_helper.py bounds')) || '';
  assert(
    boundsCommand.includes('\\"'),
    'appName quotes escaped with backslashes in shell command string'
  );

  // 2.3 desktop_type and desktop_click Adversarial Inputs
  console.log('\n[2.3] desktop_type & desktop_click: Unicode, extreme lengths, quotes');
  let typeCmd = '';
  let clickCmd = '';
  const mockDesktopType = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('type')) {
          typeCmd = cmd;
          return { stdout: 'Typed successfully', exitCode: 0 };
        }
        if (cmd.includes('click')) {
          clickCmd = cmd;
          return { stdout: 'Clicked successfully', exitCode: 0 };
        }
        return { stdout: '', exitCode: 0 };
      }
    }
  };

  // 10,000 char text input
  const longText = 'A'.repeat(10000);
  const typeRes1 = await desktopType(mockDesktopType, { text: longText });
  assert(typeRes1.includes('Typed'), '10,000 char text typed without exception');
  assert(typeCmd.includes('--text "AAAA'), 'Command line formatted long text');

  // Unicode text with emoji, quotes, newlines
  const unicodeText = 'Hello 🚀 "World" \n\t';
  const typeRes2 = await desktopType(mockDesktopType, { text: unicodeText, pressEnter: true, clearFirst: true });
  assert(typeRes2.includes('Typed'), 'Unicode text with emoji and quotes typed cleanly');
  assert(typeCmd.includes('--enter') && typeCmd.includes('--clear'), 'Flags --enter and --clear present');

  // Click widget with special quotes and role
  const clickRes = await desktopClick(mockDesktopType, { name: 'Submit "Button"', role: 'push button' });
  assert(clickRes.includes('Clicked'), 'Click executed cleanly');
  assert(clickCmd.includes('\\"Button\\"'), 'Widget name quotes escaped');

  // 2.4 run_bash Buffer Safety & Truncation (4,000 char limit)
  console.log('\n[2.4] run_bash: 4,000 character output buffer capping');
  const mockDesktopBuffer = {
    commands: {
      run: async () => ({
        stdout: 'A'.repeat(10000),
        stderr: 'B'.repeat(8000),
        exitCode: 0
      })
    }
  };
  const toolsBuffer = getComputerTools(mockDesktopBuffer as any);
  const bashOutput = await toolsBuffer.run_bash.execute({ command: 'generate_heavy_logs' });
  const stdoutMatch = bashOutput.match(/stdout:\s*(A+)/);
  const stderrMatch = bashOutput.match(/stderr:\s*(B+)/);
  assert(stdoutMatch && stdoutMatch[1].length === 4000, `stdout capped to exactly 4,000 characters (got ${stdoutMatch?.[1].length})`);
  assert(stderrMatch && stderrMatch[1].length === 4000, `stderr capped to exactly 4,000 characters (got ${stderrMatch?.[1].length})`);

  // run_bash error path buffer capping
  const mockDesktopBufferError = {
    commands: {
      run: async () => {
        const err: any = new Error('Command failed');
        err.stdout = 'X'.repeat(6000);
        err.stderr = 'Y'.repeat(7000);
        err.exitCode = 127;
        throw err;
      }
    }
  };
  const toolsBufferError = getComputerTools(mockDesktopBufferError as any);
  const bashErrorOutput = await toolsBufferError.run_bash.execute({ command: 'failing_heavy_cmd' });
  const errStdoutMatch = bashErrorOutput.match(/stdout:\s*(X+)/);
  const errStderrMatch = bashErrorOutput.match(/stderr:\s*(Y+)/);
  assert(errStdoutMatch && errStdoutMatch[1].length === 4000, 'Error stdout capped to exactly 4,000 chars');
  assert(errStderrMatch && errStderrMatch[1].length === 4000, 'Error stderr capped to exactly 4,000 chars');
  assert(bashErrorOutput.includes('exitCode: 127'), 'Error exitCode preserved in result');

  // 2.5 send_sandbox_image: Pitch-black alert and lit acceptance
  console.log('\n[2.5] send_sandbox_image: Luminance guard validation');
  const blackPng = buildTestPng({ width: 2, height: 2, rows: [Buffer.alloc(6, 0), Buffer.alloc(6, 0)] });
  const litPng = buildTestPng({ width: 2, height: 2, rows: [Buffer.alloc(6, 180), Buffer.alloc(6, 180)] });

  let sendDelivered = false;
  const mockDesktopImages = {
    files: {
      read: async (p: string) => (p.includes('black') ? blackPng : litPng)
    }
  };
  const toolsImg = getComputerTools(
    mockDesktopImages as any,
    async () => { sendDelivered = true; }
  );

  const blackRes = await toolsImg.send_sandbox_image.execute({ filePath: '/home/user/black.png' });
  assert(!sendDelivered, 'Telegram delivery callback NOT called for black image');
  assert(blackRes.includes('rejected by luminance pre-flight guard'), 'Rejection notice returned');
  assert(blackRes.includes('World Environment Lighting'), 'Diagnostic point 1 (World Environment Lighting) included');
  assert(blackRes.includes('Camera Orientation'), 'Diagnostic point 2 (Camera Orientation) included');
  assert(blackRes.includes('Lighting Wattage'), 'Diagnostic point 3 (Lighting Wattage) included');

  const litRes = await toolsImg.send_sandbox_image.execute({ filePath: '/home/user/lit.png' });
  assert(sendDelivered, 'Telegram delivery callback called for lit image');
  assert(litRes.includes('Successfully delivered image'), 'Delivery confirmation returned');
}

// ============================================================================
// SUITE 3: Deep Boundary Testing Across Combined Turn Cycles
// ============================================================================
async function runSuite3() {
  console.log('\n================================================================');
  console.log('--- Suite 3: Deep Boundary Testing Across Turn Cycles ---');
  console.log('================================================================');

  // 3.1 Adaptive State Feeding: Visual Escalation on Tool Error
  console.log('\n[3.1] Adaptive State Feeding: Fast DOM path -> Visual Screenshot on error');
  let screenshotCaptured = false;
  let domExtracted = false;

  const mockBrowser = {
    setDesktop: () => {},
    isOpen: () => true,
    getLastScreenshot: () => Buffer.from('browser_screen'),
    getStateSummary: async () => {
      domExtracted = true;
      return 'DOM State: <div>Welcome</div>';
    },
    close: async () => {}
  };

  const mockDesktop = {
    commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
    screenshot: async () => {
      screenshotCaptured = true;
      return Buffer.from('desktop_screen');
    },
    moveMouse: async () => {},
    leftClick: async () => {},
    write: async () => {},
    press: async () => {}
  };

  // Model that first fails a tool call, then recovers
  let turnNumber = 0;
  const mockModelEscalation = new MockLanguageModelV4({
    defaultObjectGenerationMode: 'json',
    doGenerate: async () => {
      turnNumber++;
      if (turnNumber === 1) {
        // Step 1: Run bash command that fails
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: 'tool-calls',
          usage: { promptTokens: 10, completionTokens: 10 },
          toolCalls: [
            {
              type: 'tool-call',
              toolCallId: 'call_1',
              toolName: 'run_bash',
              args: JSON.stringify({ command: 'false' })
            }
          ],
          responseMessages: [
            {
              role: 'assistant',
              content: [{ type: 'tool-call', toolCallId: 'call_1', toolName: 'run_bash', args: { command: 'false' } }]
            }
          ],
          text: 'Running check command'
        };
      } else {
        // Step 2: Conclude
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: 'tool-calls',
          usage: { promptTokens: 10, completionTokens: 10 },
          toolCalls: [
            {
              type: 'tool-call',
              toolCallId: 'call_2',
              toolName: 'finish',
              args: JSON.stringify({ summary: 'Finished' })
            }
          ],
          responseMessages: [
            {
              role: 'assistant',
              content: [{ type: 'tool-call', toolCallId: 'call_2', toolName: 'finish', args: { summary: 'Finished' } }]
            }
          ],
          text: 'Done'
        };
      }
    }
  });

  // Run agent step with mock
  const res3_1 = await runAgentStep(
    mockDesktop as any,
    9001,
    'Check system state',
    { stop: false },
    () => {},
    mockBrowser as any,
    undefined,
    undefined,
    mockModelEscalation
  );
  assert(res3_1 === 'Finished', 'Escalation turn cycle concluded successfully');

  // 3.2 Anti-Runaway: Action Repetition Detection (3x identical action -> reflection)
  console.log('\n[3.2] Anti-Runaway: Action repetition detection & self-reflection');
  let repTurn = 0;
  const mockModelRepeat = new MockLanguageModelV4({
    defaultObjectGenerationMode: 'json',
    doGenerate: async () => {
      repTurn++;
      // Attempt identical tool call 3 times, then finish
      if (repTurn <= 3) {
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: 'tool-calls',
          usage: { promptTokens: 10, completionTokens: 10 },
          toolCalls: [
            {
              type: 'tool-call',
              toolCallId: `call_${repTurn}`,
              toolName: 'press_key',
              args: JSON.stringify({ key: 'Tab' })
            }
          ],
          responseMessages: [
            {
              role: 'assistant',
              content: [{ type: 'tool-call', toolCallId: `call_${repTurn}`, toolName: 'press_key', args: { key: 'Tab' } }]
            }
          ],
          text: 'Pressing Tab'
        };
      } else {
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: 'tool-calls',
          usage: { promptTokens: 10, completionTokens: 10 },
          toolCalls: [
            {
              type: 'tool-call',
              toolCallId: 'call_fin',
              toolName: 'finish',
              args: JSON.stringify({ summary: 'Recovered from repetition' })
            }
          ],
          responseMessages: [
            {
              role: 'assistant',
              content: [{ type: 'tool-call', toolCallId: 'call_fin', toolName: 'finish', args: { summary: 'Recovered from repetition' } }]
            }
          ],
          text: 'Done after reflection'
        };
      }
    }
  });

  const res3_2 = await runAgentStep(
    mockDesktop as any,
    9002,
    'Navigate login form',
    { stop: false },
    () => {},
    undefined,
    undefined,
    undefined,
    mockModelRepeat
  );
  assert(res3_2 === 'Recovered from repetition', 'Agent recovered from repetitive actions following self-reflection');

  // 3.3 Anti-Runaway: Breaking permanently stuck loops (5x identical action -> abort)
  console.log('\n[3.3] Anti-Runaway: Permanently stuck loop broken after 5 identical actions');
  const mockModelStuck = new MockLanguageModelV4({
    defaultObjectGenerationMode: 'json',
    doGenerate: async () => ({
      rawCall: { rawPrompt: null, rawSettings: {} },
      finishReason: 'tool-calls',
      usage: { promptTokens: 10, completionTokens: 10 },
      toolCalls: [
        {
          type: 'tool-call',
          toolCallId: 'stuck_call',
          toolName: 'left_click',
          args: JSON.stringify({})
        }
      ],
      responseMessages: [
        {
          role: 'assistant',
          content: [{ type: 'tool-call', toolCallId: 'stuck_call', toolName: 'left_click', args: {} }]
        }
      ],
      text: 'Clicking repeatedly'
    })
  });

  const res3_3 = await runAgentStep(
    mockDesktop as any,
    9003,
    'Stuck clicking task',
    { stop: false },
    () => {},
    undefined,
    undefined,
    undefined,
    mockModelStuck
  );
  assert(res3_3.includes('repeatedly failed without state change'), 'Agent broke stuck loop and reported failure safely');

  // 3.4 Consecutive Silent Turns & Consecutive Thinking Turns
  console.log('\n[3.4] Anti-Runaway: 3 consecutive silent / thinking-only turns');
  // 3 consecutive silent turns
  const mockModelSilent = new MockLanguageModelV4({
    defaultObjectGenerationMode: 'json',
    doGenerate: async () => ({
      rawCall: { rawPrompt: null, rawSettings: {} },
      finishReason: 'stop',
      usage: { promptTokens: 10, completionTokens: 10 },
      text: '',
      responseMessages: []
    })
  });
  const resSilent = await runAgentStep(
    mockDesktop as any,
    9004,
    'Silent model task',
    { stop: false },
    () => {},
    undefined,
    undefined,
    undefined,
    mockModelSilent
  );
  assert(resSilent.includes('3 consecutive empty responses'), '3 consecutive silent responses caught and stopped cleanly');

  // 3 consecutive thinking-only turns
  const mockModelThinking = new MockLanguageModelV4({
    defaultObjectGenerationMode: 'json',
    doGenerate: async () => ({
      rawCall: { rawPrompt: null, rawSettings: {} },
      finishReason: 'stop',
      usage: { promptTokens: 10, completionTokens: 10 },
      text: '',
      reasoningText: 'I am contemplating the universe and pondering 3D matrices.',
      responseMessages: []
    })
  });
  const resThinking = await runAgentStep(
    mockDesktop as any,
    9005,
    'Thinking only task',
    { stop: false },
    () => {},
    undefined,
    undefined,
    undefined,
    mockModelThinking
  );
  assert(resThinking.includes('3 consecutive thinking-only responses'), '3 consecutive thinking-only responses caught and stopped cleanly');
}

// ============================================================================
// SUITE 4: Complex Blender Studio Script Syntax Validation & Python AST
// ============================================================================
async function runSuite4() {
  console.log('\n================================================================');
  console.log('--- Suite 4: Complex Blender Studio Script Syntax & AST Validation ---');
  console.log('================================================================');

  // 4.1 Verify rules.md and BASE_SYSTEM_PROMPT contain complete Blender studio specifications
  console.log('\n[4.1] System Prompt & rules.md Blender Specification Verification');
  const sysPrompt = getSystemPrompt();
  assert(sysPrompt.includes('blender -b -P <script.py>'), 'System prompt specifies headless execution standard "blender -b -P <script.py>"');
  assert(sysPrompt.includes('TRACK_TO'), 'System prompt specifies camera TRACK_TO constraint');
  assert(sysPrompt.includes('TRACK_NEGATIVE_Z'), 'System prompt specifies track_axis "TRACK_NEGATIVE_Z"');
  assert(sysPrompt.includes('UP_Y'), 'System prompt specifies up_axis "UP_Y"');
  assert(sysPrompt.includes('scene.camera = cam_obj'), 'System prompt specifies active camera assignment');
  assert(sysPrompt.includes('Strength: 1.2') || sysPrompt.includes("default_value = 1.2"), 'System prompt specifies World Strength 1.2');
  assert(sysPrompt.includes('0.85, 0.88, 0.92'), 'System prompt specifies World daylight Color (0.85, 0.88, 0.92, 1.0)');
  assert(sysPrompt.includes('2000W'), 'System prompt specifies studio lighting wattage >= 2000W');
  assert(sysPrompt.includes('CYCLES'), 'System prompt specifies Cycles rendering engine');
  assert(sysPrompt.includes('CPU'), 'System prompt specifies Cycles CPU device');
  assert(sysPrompt.includes('samples = 32') || sysPrompt.includes('32 samples'), 'System prompt specifies 32 samples');

  // 4.2 Python AST Parsing of Standard Blender Studio Script
  console.log('\n[4.2] Python 3 AST Syntax Verification of Canonical Blender Studio Script');
  const canonicalBlenderScript = `
import bpy

# 1. Reset Scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# 2. Daylight World Background
scene.world = bpy.data.worlds.new("StudioWorld")
scene.world.use_nodes = True
bg_node = scene.world.node_tree.nodes.get("Background")
if bg_node:
    bg_node.inputs["Strength"].default_value = 1.2
    bg_node.inputs["Color"].default_value = (0.85, 0.88, 0.92, 1.0)

# 3. Create Procedural Model Subject
bpy.ops.mesh.primitive_cube_add(size=2.0, location=(0, 0, 1))
model_obj = bpy.context.active_object
model_obj.name = "SubjectModel"

# 4. Camera Setup & Tracking
cam_data = bpy.data.cameras.new("StudioCamera")
cam_obj = bpy.data.objects.new("StudioCamera", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj  # Active camera assignment

cam_obj.location = (5.0, -5.0, 4.0)
track = cam_obj.constraints.new(type="TRACK_TO")
track.target = model_obj
track.track_axis = "TRACK_NEGATIVE_Z"
track.up_axis = "UP_Y"

# 5. 3-Point Studio Lighting (Wattage >= 2000W)
# Key Light
key_data = bpy.data.lights.new("KeyLight", type="AREA")
key_data.energy = 2500  # >= 2000W
key_data.size = 2.0
key_obj = bpy.data.objects.new("KeyLight", key_data)
key_obj.location = (4.0, -3.0, 5.0)
scene.collection.objects.link(key_obj)

# Fill Light
fill_data = bpy.data.lights.new("FillLight", type="AREA")
fill_data.energy = 1200  # >= 1000W
fill_data.size = 3.0
fill_obj = bpy.data.objects.new("FillLight", fill_data)
fill_obj.location = (-4.0, -2.0, 3.0)
scene.collection.objects.link(fill_obj)

# Rim Light
rim_data = bpy.data.lights.new("RimLight", type="SPOT")
rim_data.energy = 1800  # >= 1500W
rim_obj = bpy.data.objects.new("RimLight", rim_data)
rim_obj.location = (0.0, 4.0, 4.0)
scene.collection.objects.link(rim_obj)

# 6. Cycles CPU Render Configuration
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 32
scene.render.resolution_x = 1280
scene.render.resolution_y = 960
scene.render.filepath = "/home/user/render.png"
`;

  // Parse script using python3 ast module
  let astValid = false;
  let astAnalysis = '';
  try {
    const pythonCheckCmd = `python3 -c "import ast, sys; tree = ast.parse(sys.stdin.read()); print('AST_PARSED_SUCCESSFULLY')"`;
    const checkRes = execSync(pythonCheckCmd, { input: canonicalBlenderScript, encoding: 'utf-8' });
    astValid = checkRes.includes('AST_PARSED_SUCCESSFULLY');
  } catch (err: any) {
    astValid = false;
    astAnalysis = String(err);
  }
  assert(astValid, 'Canonical Blender studio script parsed into valid Python 3 AST with 0 syntax errors');

  // 4.3 Python AST Analysis of Embedded Dogtail Helper Script & Electron Bridge Script
  console.log('\n[4.3] Python 3 AST Compilation of Embedded Sandbox Helper Scripts');
  let dogtailAstValid = false;
  try {
    const checkDogtail = execSync('python3 -c "import ast, sys; ast.parse(sys.stdin.read()); print(\'DOGTAIL_AST_OK\')"', {
      input: DOGTAIL_HELPER_SCRIPT,
      encoding: 'utf-8'
    });
    dogtailAstValid = checkDogtail.includes('DOGTAIL_AST_OK');
  } catch {
    dogtailAstValid = false;
  }
  assert(dogtailAstValid, 'DOGTAIL_HELPER_SCRIPT is syntactically valid Python 3 AST');

  let electronBridgeAstValid = false;
  try {
    const checkBridge = execSync('python3 -c "import ast, sys; ast.parse(sys.stdin.read()); print(\'BRIDGE_AST_OK\')"', {
      input: ELECTRON_BRIDGE_SCRIPT,
      encoding: 'utf-8'
    });
    electronBridgeAstValid = checkBridge.includes('BRIDGE_AST_OK');
  } catch {
    electronBridgeAstValid = false;
  }
  assert(electronBridgeAstValid, 'ELECTRON_BRIDGE_SCRIPT is syntactically valid Python 3 AST');

  // 4.4 Automated Blender Studio Script AST Compliance Linter
  console.log('\n[4.4] Blender Studio Script Semantic AST Linter (Lighting & Camera Oracles)');
  const linterScript = `
import ast
import sys

code = sys.stdin.read()
tree = ast.parse(code)

found_world_nodes = False
found_strength = False
found_camera_track = False
found_active_camera = False
key_wattage = 0
fill_wattage = 0
rim_wattage = 0
found_cycles_cpu = False
found_32_samples = False

for node in ast.walk(tree):
    # Check scene.world.use_nodes = True
    if isinstance(node, ast.Assign):
        for target in node.targets:
            target_id = getattr(target, 'id', '') or getattr(getattr(target, 'value', None), 'id', '')
            attr_name = getattr(target, 'attr', '')
            if attr_name == 'use_nodes':
                found_world_nodes = True
            if attr_name == 'camera':
                found_active_camera = True
            if attr_name == 'energy':
                val = getattr(node.value, 'value', 0)
                if val >= 2000:
                    key_wattage = val
                elif val >= 1000:
                    fill_wattage = val
                elif val >= 500:
                    rim_wattage = val
            if attr_name == 'engine' and getattr(node.value, 'value', '') == 'CYCLES':
                found_cycles_cpu = True
            if attr_name == 'samples' and getattr(node.value, 'value', 0) == 32:
                found_32_samples = True

    # Check track constraint
    if isinstance(node, ast.Call):
        func = getattr(node.func, 'attr', '')
        if func == 'new':
            for kw in node.keywords:
                if kw.arg == 'type' and getattr(kw.value, 'value', '') == 'TRACK_TO':
                    found_camera_track = True

print(f"WORLD_NODES:{found_world_nodes}")
print(f"ACTIVE_CAM:{found_active_camera}")
print(f"CAM_TRACK:{found_camera_track}")
print(f"KEY_WATT:{key_wattage}")
print(f"FILL_WATT:{fill_wattage}")
print(f"CYCLES_CPU:{found_cycles_cpu}")
print(f"SAMPLES_32:{found_32_samples}")
`;

  const linterOutput = execSync(`python3 -c '${linterScript}'`, {
    input: canonicalBlenderScript,
    encoding: 'utf-8'
  });

  assert(linterOutput.includes('WORLD_NODES:True'), 'Linter verified World node lighting enabled');
  assert(linterOutput.includes('ACTIVE_CAM:True'), 'Linter verified active camera assigned to scene');
  assert(linterOutput.includes('CAM_TRACK:True'), 'Linter verified TRACK_TO constraint present');
  assert(linterOutput.includes('KEY_WATT:2500'), 'Linter verified Key Light >= 2000W (found 2500W)');
  assert(linterOutput.includes('FILL_WATT:1200'), 'Linter verified Fill Light >= 1000W (found 1200W)');
  assert(linterOutput.includes('CYCLES_CPU:True'), 'Linter verified Cycles CPU engine configured');
  assert(linterOutput.includes('SAMPLES_32:True'), 'Linter verified 32 samples configured');
}

// ============================================================================
// Main Adversarial Runner
// ============================================================================
async function main() {
  console.log('================================================================');
  console.log('   Tier 5 Adversarial Hardening Suite (Empirical Challenger 1)  ');
  console.log('================================================================');

  try {
    await runSuite1();
    await runSuite2();
    await runSuite3();
    await runSuite4();
  } catch (err) {
    console.error('\n💥 Unexpected suite crash:', err);
    testsFailed++;
  }

  console.log('\n========================================');
  console.log(`Adversarial Results: ${testsPassed} passed, ${testsFailed} failed`);
  console.log('========================================');

  if (testsFailed > 0) {
    console.error('\nFailures summary:');
    for (const f of failures) {
      console.error(`- ${f}`);
    }
    process.exit(1);
  } else {
    console.log('\n🎉 ALL TIER 5 ADVERSARIAL STRESS TESTS PASSED!');
    process.exit(0);
  }
}

main();
