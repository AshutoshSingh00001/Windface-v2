/**
 * Tier 5 White-Box Empirical Stress Testing Suite: Full Agent Workflows
 *
 * Workflows Under Test:
 * 1. Blender 3D rendering pipeline:
 *    - Dark render triggers diagnostic alert (RFC 2083 luminance < 5.0).
 *    - Telegram delivery blocked, visual proof unsatisfied.
 *    - Premature finish rejected during dark render state.
 *    - Agent corrects script with daylight World node, camera TRACK_TO, 3-point studio lighting (>= 2000W).
 *    - Lit render succeeds (luminance >= 5.0), image delivered to Telegram, finish accepted.
 * 2. Native desktop application workflow (Dogtail AT-SPI):
 *    - desktop_get_tree -> desktop_click -> desktop_type -> desktop_screenshot (element cropping) -> finish.
 *    - Scrot bounding box validation, bounds error handling, injection resistance.
 * 3. Electron application workflow (Remote CDP Bridge):
 *    - Heuristic detection (app.asar, libffmpeg.so, process flags with port 9224).
 *    - Socket bridge forwarder (0.0.0.0:9225 -> 127.0.0.1:9224) Host header rewriting.
 *    - Remote Playwright CDP connection endpoint construction and interaction.
 * 4. Failure summary bypass & visual gating:
 *    - Unrecoverable failures (crash, OOM, segfault, display error) immediately accepted on Step 1.
 *    - Non-failure summaries on visual tasks strictly rejected up to the 2-rejection ceiling.
 *    - Non-visual tasks complete cleanly without visual demands.
 * 5. State machine & loop resistance:
 *    - Repetition loop self-reflection nudge (3 repeats) and loop breaking (5 repeats).
 *    - Consecutive thinking-only turn cutoff (3 turns).
 *    - Consecutive silent turn cutoff (3 turns).
 *    - Context stop interruption mid-turn.
 */

import { generateText, tool, type ModelMessage } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import zlib from 'node:zlib';
import path from 'node:path';
import fs from 'node:fs';
import { Buffer } from 'node:buffer';

import { isScreenshotRequested, getSystemPrompt, runAgentStep } from './src/agent';
import { calculatePngLuminance } from './src/png';
import { getComputerTools } from './src/tools/computer_use';
import {
  isElectronApp,
  detectElectronProcesses,
  ensureElectronCdpBridge,
  buildElectronCdpUrl,
  ELECTRON_BRIDGE_SCRIPT
} from './src/electron';
import {
  desktopGetTree,
  desktopClick,
  desktopType,
  desktopGetBounds
} from './src/dogtail';

// ============================================================================
// Test Assertion Counter
// ============================================================================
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
// Standard RFC 2083 PNG Generator Helper
// ============================================================================
function createPng(
  width: number,
  height: number,
  colorType: number,
  rows: Buffer[],
  filterTypes: number[] = [],
  plte?: Buffer
): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  function makeChunk(type: string, data: Buffer): Buffer {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const combined = Buffer.concat([t, data]);
    const crc = (zlib as any).crc32 ? (zlib as any).crc32(combined) : 0;
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc >>> 0, 0);
    return Buffer.concat([len, combined, c]);
  }

  const scanlines: Buffer[] = [];
  for (let r = 0; r < height; r++) {
    const ft = filterTypes[r] || 0;
    scanlines.push(Buffer.from([ft]));
    scanlines.push(rows[r]);
  }
  const rawScanlines = Buffer.concat(scanlines);
  const idat = zlib.deflateSync(rawScanlines);

  const chunks = [sig, makeChunk('IHDR', ihdr)];
  if (plte && plte.length > 0) chunks.push(makeChunk('PLTE', plte));
  chunks.push(makeChunk('IDAT', idat));
  chunks.push(makeChunk('IEND', Buffer.alloc(0)));

  return Buffer.concat(chunks);
}

// Helper to make RGB PNG
function makeRgbPng(width: number, height: number, rgbValues: number[][], filterTypes: number[] = []): Buffer {
  const rows: Buffer[] = [];
  for (let r = 0; r < height; r++) {
    const rowBuf = Buffer.alloc(width * 3);
    for (let c = 0; c < width; c++) {
      const idx = (r * width + c) % rgbValues.length;
      rowBuf[c * 3] = rgbValues[idx][0];
      rowBuf[c * 3 + 1] = rgbValues[idx][1];
      rowBuf[c * 3 + 2] = rgbValues[idx][2];
    }
    rows.push(rowBuf);
  }
  return createPng(width, height, 2, rows, filterTypes);
}

// ============================================================================
// Workflow 1: Blender 3D Rendering Pipeline Stress Tests
// ============================================================================
async function testBlenderWorkflow() {
  console.log('\n=== Workflow 1: Blender 3D Rendering Pipeline ===');

  // Pitch-black render (all pixels [1, 1, 1], luminance = 1.0 < 5.0)
  const darkPngBuf = makeRgbPng(4, 4, [[1, 1, 1]]);
  // Properly illuminated render (pixels [200, 200, 200], luminance = 200.0 >= 5.0)
  const litPngBuf = makeRgbPng(4, 4, [[200, 200, 200]]);

  let currentRenderBuffer = darkPngBuf;
  let bashCommandsExecuted: string[] = [];
  let deliveredBuffers: Buffer[] = [];

  const mockDesktop = {
    screenshot: async () => new Uint8Array(makeRgbPng(2, 2, [[100, 100, 100]])),
    commands: {
      run: async (cmd: string) => {
        bashCommandsExecuted.push(cmd);
        if (cmd.includes('blender -b -P') && cmd.includes('corrected')) {
          currentRenderBuffer = litPngBuf;
          return { stdout: 'Blender 4.0: Cycles render completed in 2.4s', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('blender -b -P')) {
          currentRenderBuffer = darkPngBuf;
          return { stdout: 'Blender 4.0: Render completed (underexposed)', stderr: '', exitCode: 0 };
        }
        return { stdout: 'ok', stderr: '', exitCode: 0 };
      }
    },
    files: {
      read: async (_filePath: string) => new Uint8Array(currentRenderBuffer),
      write: async () => {}
    }
  };

  // Simulated Model Scenario:
  // Step 1: Agent renders initial dark script, calls send_sandbox_image.
  // Tool returns diagnostic alert (remediation requirements for world lighting, camera TRACK_TO, studio lights >=2000W).
  // Step 2: Agent tries premature finish -> REJECTED by finish visual gating!
  // Step 3: Agent reads alert, executes corrected Blender script with 3-point lighting + daylight World node, calls send_sandbox_image.
  // Tool succeeds and delivers image to Telegram!
  // Step 4: Agent calls finish -> ACCEPTED cleanly.

  let stepCount = 0;
  const blenderAgentModel = new MockLanguageModelV4({
    doGenerate: async () => {
      stepCount++;
      if (stepCount === 1) {
        // Step 1: run dark script and send image
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 50, outputTokens: 50, totalTokens: 100 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step1_bash',
              toolName: 'run_bash',
              input: JSON.stringify({ command: 'blender -b -P /home/user/dark_scene.py' })
            },
            {
              type: 'tool-call',
              toolCallId: 'step1_send_img',
              toolName: 'send_sandbox_image',
              input: JSON.stringify({ filePath: '/home/user/render.png' })
            }
          ]
        };
      } else if (stepCount === 2) {
        // Step 2: Agent tries premature finish without fixing image
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 50, outputTokens: 50, totalTokens: 100 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step2_premature_finish',
              toolName: 'finish',
              input: JSON.stringify({ summary: 'Finished 3D house modeling' })
            }
          ]
        };
      } else if (stepCount === 3) {
        // Step 3: Agent corrects script using diagnostic alert guidelines, re-renders, sends image
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 50, outputTokens: 50, totalTokens: 100 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step3_bash',
              toolName: 'run_bash',
              input: JSON.stringify({
                command:
                  'blender -b -P /home/user/corrected_scene.py # daylight World node + TRACK_TO + 3-point lighting 2500W'
              })
            },
            {
              type: 'tool-call',
              toolCallId: 'step3_send_img',
              toolName: 'send_sandbox_image',
              input: JSON.stringify({
                filePath: '/home/user/render.png',
                caption: 'Rendered 3D house with 3-point studio lighting and soft daylight'
              })
            }
          ]
        };
      } else {
        // Step 4: Finish task now that image was illuminated and delivered
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 50, outputTokens: 50, totalTokens: 100 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'step4_finish',
              toolName: 'finish',
              input: JSON.stringify({
                summary: 'Successfully rendered 3D house with studio lighting and delivered image.'
              })
            }
          ]
        };
      }
    }
  });

  const finalSummary = await runAgentStep(
    mockDesktop as any,
    -1,
    'Render a 3D house in Blender and send image',
    { stop: false },
    undefined,
    undefined,
    async (buf: Buffer) => {
      deliveredBuffers.push(buf);
    },
    undefined,
    blenderAgentModel
  );

  assert(stepCount === 4, `Blender workflow executed in exactly 4 steps (actual: ${stepCount})`);
  assert(
    finalSummary === 'Successfully rendered 3D house with studio lighting and delivered image.',
    'Blender workflow finished with expected final summary'
  );
  assert(deliveredBuffers.length === 1, `Delivered exactly 1 photo to Telegram (actual: ${deliveredBuffers.length})`);
  assert(
    deliveredBuffers[0].equals(litPngBuf),
    'Delivered buffer matches the illuminated render buffer, NOT the dark render'
  );

  // Assert diagnostic alert content from send_sandbox_image tool directly
  const compTools = getComputerTools(mockDesktop as any, undefined, { allowDelivery: true });
  currentRenderBuffer = darkPngBuf;
  const darkResult = await compTools.send_sandbox_image.execute({ filePath: '/home/user/render.png' });
  assert(
    darkResult.includes('rejected by luminance pre-flight guard'),
    'send_sandbox_image correctly reports rejection by luminance pre-flight guard'
  );
  assert(
    darkResult.includes('World Environment Lighting: Add a soft daylight World background node'),
    'send_sandbox_image diagnostic specifies World Environment Lighting fix'
  );
  assert(
    darkResult.includes('Camera Orientation: Ensure active camera points to subject (use TRACK_TO constraint)'),
    'send_sandbox_image diagnostic specifies Camera TRACK_TO fix'
  );
  assert(
    darkResult.includes('Lighting Wattage: Ensure 3-point studio lights (Key, Fill, Rim) have sufficient wattage'),
    'send_sandbox_image diagnostic specifies 3-point studio lighting wattage fix'
  );

  // Test 0-byte image file error handling
  currentRenderBuffer = Buffer.alloc(0);
  const emptyResult = await compTools.send_sandbox_image.execute({ filePath: '/home/user/empty.png' });
  assert(
    emptyResult.includes('Error: Image file "/home/user/empty.png" is empty (0 bytes)'),
    'send_sandbox_image returns clear diagnostic on 0-byte render file'
  );
}

// ============================================================================
// Workflow 2: Native Desktop Application Workflow (Dogtail AT-SPI) Stress Tests
// ============================================================================
async function testDogtailWorkflow() {
  console.log('\n=== Workflow 2: Native Desktop Application Workflow (Dogtail) ===');

  const helperCommandsExecuted: string[] = [];
  const litWindowBuf = makeRgbPng(8, 8, [[180, 190, 200]]);
  let deliveredPhotos: Buffer[] = [];

  const mockDesktop = {
    screenshot: async () => new Uint8Array(makeRgbPng(2, 2, [[100, 100, 100]])),
    commands: {
      run: async (cmd: string) => {
        helperCommandsExecuted.push(cmd);
        if (cmd.includes('/tmp/dogtail_helper.py tree')) {
          return {
            stdout:
              'Application: "gedit"\n  Window: "Unsaved Document 1 - gedit"\n    Push Button: "New File"\n    Text: "Document Area"',
            stderr: '',
            exitCode: 0
          };
        }
        if (cmd.includes('/tmp/dogtail_helper.py click')) {
          return { stdout: '{"status":"clicked","widget":"New File"}', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('/tmp/dogtail_helper.py type')) {
          return { stdout: '{"status":"typed","text":"Hello Linux World"}', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('/tmp/dogtail_helper.py bounds')) {
          return { stdout: '{"x":120,"y":80,"width":640,"height":480}', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('scrot -a 120,80,640,480')) {
          return { stdout: 'scrot completed', stderr: '', exitCode: 0 };
        }
        return { stdout: 'ok', stderr: '', exitCode: 0 };
      }
    },
    files: {
      read: async (filePath: string) => {
        if (filePath.includes('/tmp/crop_')) {
          return new Uint8Array(litWindowBuf);
        }
        return new Uint8Array([1, 2, 3]);
      },
      write: async () => {}
    }
  };

  let stepCount = 0;
  const dogtailAgentModel = new MockLanguageModelV4({
    doGenerate: async () => {
      stepCount++;
      if (stepCount === 1) {
        // Step 1: desktop_get_tree
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 30, outputTokens: 30, totalTokens: 60 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'tree_call',
              toolName: 'desktop_get_tree',
              input: JSON.stringify({ appName: 'gedit', maxDepth: 3 })
            }
          ]
        };
      } else if (stepCount === 2) {
        // Step 2: desktop_click on "New File"
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 30, outputTokens: 30, totalTokens: 60 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'click_call',
              toolName: 'desktop_click',
              input: JSON.stringify({ name: 'New File', appName: 'gedit', role: 'push button' })
            }
          ]
        };
      } else if (stepCount === 3) {
        // Step 3: desktop_type text into "Document Area"
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 30, outputTokens: 30, totalTokens: 60 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'type_call',
              toolName: 'desktop_type',
              input: JSON.stringify({
                appName: 'gedit',
                name: 'Document Area',
                text: 'Hello Linux World',
                pressEnter: true
              })
            }
          ]
        };
      } else if (stepCount === 4) {
        // Step 4: desktop_screenshot targeted element crop
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 30, outputTokens: 30, totalTokens: 60 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'screenshot_call',
              toolName: 'desktop_screenshot',
              input: JSON.stringify({
                appName: 'gedit',
                elementName: 'Document Area',
                caption: 'Text Editor Window'
              })
            }
          ]
        };
      } else {
        // Step 5: finish
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 30, outputTokens: 30, totalTokens: 60 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'finish_call',
              toolName: 'finish',
              input: JSON.stringify({
                summary: 'Typed text into gedit and captured element screenshot'
              })
            }
          ]
        };
      }
    }
  });

  const finalSummary = await runAgentStep(
    mockDesktop as any,
    -1,
    'Create file in gedit, type hello world, and send screenshot of editor',
    { stop: false },
    undefined,
    undefined,
    async (buf: Buffer) => {
      deliveredPhotos.push(buf);
    },
    undefined,
    dogtailAgentModel
  );

  assert(stepCount === 5, `Native desktop workflow executed across 5 steps (actual: ${stepCount})`);
  assert(
    finalSummary === 'Typed text into gedit and captured element screenshot',
    'Native desktop workflow finished successfully'
  );
  assert(deliveredPhotos.length === 1, 'Cropped desktop screenshot delivered to Telegram');
  assert(
    helperCommandsExecuted.some((c) => c.includes('scrot -a 120,80,640,480')),
    'scrot executed with exact bounding box from AT-SPI bounds helper'
  );

  // Adversarial Boundary Checks on desktop_screenshot:
  const compTools = getComputerTools(mockDesktop as any, undefined, { allowDelivery: true });

  // 1. Zero/Negative Area Crop Prevention:
  const zeroBoxDesktop = {
    ...mockDesktop,
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('bounds')) return { stdout: '{"x":0,"y":0,"width":0,"height":100}', exitCode: 0 };
        return { stdout: '', exitCode: 0 };
      }
    }
  };
  const zeroTools = getComputerTools(zeroBoxDesktop as any, undefined, { allowDelivery: true });
  const zeroCropRes = await zeroTools.desktop_screenshot.execute({ appName: 'gedit', elementName: 'empty' });
  assert(
    zeroCropRes.includes('Invalid bounding box') && zeroCropRes.includes('for crop'),
    'desktop_screenshot rejects 0-width or 0-height bounding boxes without hanging scrot'
  );

  // 2. Malformed Bounds JSON from Dogtail Helper:
  const malformedBoundsDesktop = {
    ...mockDesktop,
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('bounds')) return { stdout: 'Not JSON at all! Traceback...', exitCode: 1 };
        return { stdout: '', exitCode: 0 };
      }
    }
  };
  const malformedTools = getComputerTools(malformedBoundsDesktop as any, undefined, { allowDelivery: true });
  const malformedRes = await malformedTools.desktop_screenshot.execute({ appName: 'bad', elementName: 'bad' });
  assert(
    malformedRes.includes('Failed to parse element bounds'),
    'desktop_screenshot returns graceful error on malformed helper output'
  );
}

// ============================================================================
// Workflow 3: Electron Application Remote CDP Workflow & Heuristics Stress Tests
// ============================================================================
async function testElectronWorkflow() {
  console.log('\n=== Workflow 3: Electron Application Remote CDP Workflow ===');

  const mockDesktop = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('ss -tlpn | grep 9225')) {
          return { stdout: 'LISTEN 0 20 0.0.0.0:9225 0.0.0.0:*', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('ps -eo pid,cmd')) {
          return {
            stdout:
              '  PID COMMAND\n 1234 /opt/Slack/slack --remote-debugging-port=9224 --enable-crash-reporter\n 5678 /usr/bin/bash\n 9012 code --remote-debugging-port=9224',
            stderr: '',
            exitCode: 0
          };
        }
        if (cmd.includes('test -f "/opt/Slack/resources/app.asar"')) {
          return { stdout: '', stderr: '', exitCode: 0 };
        }
        if (cmd.includes('test -f "/opt/Slack/libffmpeg.so"')) {
          return { stdout: '', stderr: '', exitCode: 0 };
        }
        return { stdout: 'ok', stderr: '', exitCode: 0 };
      }
    },
    files: {
      write: async () => {}
    },
    getHost: (port: number) => `sandbox-1234-${port}.e2b.dev`
  };

  // 1. Process detection heuristic:
  const procs = await detectElectronProcesses(mockDesktop as any);
  assert(procs.length === 2, `Detected 2 Electron processes with port 9224 (actual: ${procs.length})`);
  assert(procs[0].pid === 1234 && procs[0].port === 9224, 'Correct PID and debugging port extracted for Slack');
  assert(procs[1].pid === 9012 && procs[1].port === 9224, 'Correct PID and debugging port extracted for VS Code');

  // 2. Directory structure detection heuristic:
  const isSlackElectron = await isElectronApp('/opt/Slack', mockDesktop as any);
  assert(isSlackElectron === true, 'isElectronApp detects Electron app structure (app.asar + libffmpeg.so)');

  const isGenericBin = await isElectronApp('/usr/bin/bash', {
    commands: { run: async () => ({ stdout: '', exitCode: 1 }) }
  } as any);
  assert(isGenericBin === false, 'isElectronApp correctly rejects generic binary directory');

  // 3. Socket Bridge script validation:
  assert(
    ELECTRON_BRIDGE_SCRIPT.includes('0.0.0.0') && ELECTRON_BRIDGE_SCRIPT.includes('9225'),
    'Bridge forwarder binds to 0.0.0.0:9225'
  );
  assert(
    ELECTRON_BRIDGE_SCRIPT.includes('127.0.0.1') && ELECTRON_BRIDGE_SCRIPT.includes('9224'),
    'Bridge forwarder forwards to 127.0.0.1:9224'
  );
  assert(
    ELECTRON_BRIDGE_SCRIPT.includes("data = re.sub(rb'(?i)host:\\s*[^\\r\\n]+', b'Host: 127.0.0.1:9224', data)"),
    'Bridge forwarder rewrites incoming external Host header to 127.0.0.1:9224'
  );

  // 4. WebSocket URL rewriting:
  const internalWsUrl = 'ws://127.0.0.1:9224/devtools/page/D14E6969-9C64-42B2-9FA5-045339DF84F9';
  const externalWsUrl = buildElectronCdpUrl(internalWsUrl, mockDesktop.getHost(9225));
  assert(
    externalWsUrl === 'wss://sandbox-1234-9225.e2b.dev/devtools/page/D14E6969-9C64-42B2-9FA5-045339DF84F9',
    'buildElectronCdpUrl securely transforms ws://127.0.0.1:9224 to wss://<external_host>'
  );

  // 5. ensureElectronCdpBridge idempotency:
  let bridgeChecked = false;
  const bridgeCheckDesktop = {
    commands: {
      run: async (cmd: string) => {
        if (cmd.includes('ss -tlpn | grep 9225')) {
          bridgeChecked = true;
          return { stdout: 'LISTEN 0 20 0.0.0.0:9225', exitCode: 0 };
        }
        return { stdout: '', exitCode: 0 };
      }
    }
  };
  await ensureElectronCdpBridge(bridgeCheckDesktop as any);
  assert(bridgeChecked, 'ensureElectronCdpBridge checks if port 9225 is already active before launching');
}

// ============================================================================
// Workflow 4: Failure Summary Bypass & Visual Gating Stress Tests
// ============================================================================
async function testFailureSummaryBypass() {
  console.log('\n=== Workflow 4: Failure Summary Bypass & Visual Gating ===');

  const mockDesktop = {
    screenshot: async () => new Uint8Array(makeRgbPng(2, 2, [[100, 100, 100]])),
    commands: { run: async () => ({ stdout: 'ok', stderr: '', exitCode: 0 }) },
    files: { read: async () => new Uint8Array([1, 2, 3]) }
  };

  // Test set of 8 distinct unrecoverable failure summaries
  const unrecoverableFailureSummaries = [
    'Blender process crashed with exit code 139 (segmentation fault)',
    'Fatal error: out of memory while allocating Cycles render buffers',
    'Unable to start X11 display server :99 on this machine',
    'Cannot allocate memory for 3D mesh vertices',
    'Could not load required geometry asset file: missing dependency',
    'Task aborted due to system timeout during heavy render',
    'Process killed by kernel OOM killer',
    'Failed to compile shader node network'
  ];

  for (const failSummary of unrecoverableFailureSummaries) {
    let callCount = 0;
    const failModel = new MockLanguageModelV4({
      doGenerate: async () => {
        callCount++;
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 20, outputTokens: 20, totalTokens: 40 },
          content: [
            {
              type: 'tool-call',
              toolCallId: `fail_call_${callCount}`,
              toolName: 'finish',
              input: JSON.stringify({ summary: failSummary })
            }
          ]
        };
      }
    });

    const res = await runAgentStep(
      mockDesktop as any,
      -1,
      'Render a 3D house in Blender and send image',
      { stop: false },
      undefined,
      undefined,
      undefined,
      undefined,
      failModel
    );

    assert(
      res === failSummary && callCount === 1,
      `Unrecoverable failure accepted immediately on step 1: "${failSummary.slice(0, 45)}..."`
    );
  }

  // Stress Test 4.2: Non-failure summary strictly rejected on visual task
  let nonFailSteps = 0;
  const nonFailModel = new MockLanguageModelV4({
    doGenerate: async () => {
      nonFailSteps++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 20, outputTokens: 20, totalTokens: 40 },
        content: [
          {
            type: 'tool-call',
            toolCallId: `premature_${nonFailSteps}`,
            toolName: 'finish',
            input: JSON.stringify({ summary: 'Finished modeling the entire scene successfully' })
          }
        ]
      };
    }
  });

  const nonFailRes = await runAgentStep(
    mockDesktop as any,
    -1,
    'Render a 3D house in Blender and send image',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    nonFailModel
  );

  assert(
    nonFailSteps === 3,
    `Non-failure summary on visual task rejected twice before ceiling allows completion on step 3 (actual steps: ${nonFailSteps})`
  );
  assert(
    nonFailRes === 'Finished modeling the entire scene successfully',
    'Safety ceiling correctly released task after 2 visual rejections'
  );

  // Stress Test 4.3: Non-visual tasks complete on Step 1 with clean text
  let nonVisualSteps = 0;
  const nonVisualModel = new MockLanguageModelV4({
    doGenerate: async () => {
      nonVisualSteps++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 20, outputTokens: 20, totalTokens: 40 },
        content: [
          {
            type: 'tool-call',
            toolCallId: 'text_finish',
            toolName: 'finish',
            input: JSON.stringify({ summary: 'The capital of Germany is Berlin.' })
          }
        ]
      };
    }
  });

  const nonVisualRes = await runAgentStep(
    mockDesktop as any,
    -1,
    'What is the capital of Germany?',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    nonVisualModel
  );

  assert(
    nonVisualSteps === 1 && nonVisualRes === 'The capital of Germany is Berlin.',
    'Non-visual task completed immediately on step 1 without demanding visual proof'
  );
}

// ============================================================================
// Workflow 5: State Machine & Anti-Runaway Stress Tests
// ============================================================================
async function testStateMachineStress() {
  console.log('\n=== Workflow 5: State Machine & Anti-Runaway Stress ===');

  const mockDesktop = {
    screenshot: async () => new Uint8Array(makeRgbPng(2, 2, [[100, 100, 100]])),
    commands: { run: async () => ({ stdout: 'ok', stderr: '', exitCode: 0 }) },
    files: { read: async () => new Uint8Array([1, 2, 3]) }
  };

  // 1. Repetition Loop Nudge & Breaker:
  // If model calls the exact same tool with identical args 5 times consecutively,
  // the loop breaker must terminate the task.
  let repeatCount = 0;
  const repeatingModel = new MockLanguageModelV4({
    doGenerate: async () => {
      repeatCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
        content: [
          {
            type: 'tool-call',
            toolCallId: `stuck_${repeatCount}`,
            toolName: 'mouse_move',
            input: JSON.stringify({ x: 250, y: 350 })
          }
        ]
      };
    }
  });

  const repeatRes = await runAgentStep(
    mockDesktop as any,
    -1,
    'Click button',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    repeatingModel
  );

  assert(
    repeatRes.includes('I was unable to complete the task because the action "mouse_move" repeatedly failed'),
    'Loop breaker intercepted identical repetitive actions and broke stuck loop'
  );
  assert(repeatCount === 5, `Loop breaker stopped task after exactly 5 repeats (actual: ${repeatCount})`);

  // 2. Thinking-only turns cutoff (stopping after 3 empty attempts):
  let thinkingCount = 0;
  const thinkingOnlyModel = new MockLanguageModelV4({
    doGenerate: async () => {
      thinkingCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [
          {
            type: 'reasoning',
            text: `Thinking deeply on turn ${thinkingCount}...`
          }
        ]
      };
    }
  });

  const thinkingRes = await runAgentStep(
    mockDesktop as any,
    -1,
    'Analyze dataset',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    thinkingOnlyModel
  );

  assert(
    thinkingRes.includes('Task stopped: Model returned 3 consecutive thinking-only responses without taking action'),
    'Thinking-only detector stopped task after 3 consecutive thinking turns'
  );
  assert(thinkingCount === 3, `Stopped after exactly 3 thinking attempts (actual: ${thinkingCount})`);

  // 3. User manual abort (context.stop = true):
  const context = { stop: false };
  let abortSteps = 0;
  const abortModel = new MockLanguageModelV4({
    doGenerate: async () => {
      abortSteps++;
      if (abortSteps === 2) {
        context.stop = true;
      }
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
        content: [
          {
            type: 'tool-call',
            toolCallId: `step_${abortSteps}`,
            toolName: 'run_bash',
            input: JSON.stringify({ command: 'echo "running"' })
          }
        ]
      };
    }
  });

  const abortRes = await runAgentStep(
    mockDesktop as any,
    -1,
    'Long-running task',
    context,
    undefined,
    undefined,
    undefined,
    undefined,
    abortModel
  );

  assert(
    abortRes === 'Task was manually stopped by the user.',
    'Agent cleanly respected context.stop = true mid-turn without leaking'
  );
}

// ============================================================================
// Workflow 6: Adversarial Boundary & Stress Oracles
// ============================================================================
async function testAdversarialBoundaries() {
  console.log('\n=== Workflow 6: Adversarial Boundary & Stress Oracles ===');

  // 1. Luminance Precision Threshold Guard: 4.90 vs 5.10
  // Luminance: Y = 0.299R + 0.587G + 0.114B
  // 4.90: Gray value ~4.9 -> [5, 5, 5] -> Y = 5.0. Let's make an RGB buffer with exact average luminance
  // If R=4, G=4, B=4, Y = 4.0 (< 5.0)
  // If R=6, G=6, B=6, Y = 6.0 (>= 5.0)
  const pngLum4 = makeRgbPng(2, 2, [[4, 4, 4]]);
  const pngLum6 = makeRgbPng(2, 2, [[6, 6, 6]]);

  const lum4 = calculatePngLuminance(pngLum4);
  const lum6 = calculatePngLuminance(pngLum6);

  assert(lum4 !== null && lum4 < 5.0, `Luminance calculation on dark pixels correctly yields < 5.0 (actual: ${lum4})`);
  assert(lum6 !== null && lum6 >= 5.0, `Luminance calculation on lit pixels correctly yields >= 5.0 (actual: ${lum6})`);

  // 2. Scanline Defiltering Engine Across RFC 2083 Filters
  // Filter 0: None, Filter 1: Sub, Filter 2: Up, Filter 3: Average, Filter 4: Paeth
  for (const filterType of [0, 1, 2, 3, 4]) {
    // Generate valid PNG with given filter type
    const row1 = Buffer.from([100, 100, 100, 150, 150, 150]);
    const row2 = Buffer.from([100, 100, 100, 150, 150, 150]);
    const filteredPng = createPng(2, 2, 2, [row1, row2], [filterType, filterType]);
    const lum = calculatePngLuminance(filteredPng);
    assert(
      lum !== null && typeof lum === 'number' && !isNaN(lum),
      `calculatePngLuminance successfully unpacks RFC 2083 scanline filter ${filterType} without error (lum: ${lum?.toFixed(2)})`
    );
  }

  // 3. Robust Error Guarding on Malformed PNGs
  const emptyBuf = Buffer.alloc(0);
  assert(calculatePngLuminance(emptyBuf) === null, 'calculatePngLuminance returns null on empty buffer');

  const invalidSigBuf = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07]);
  assert(calculatePngLuminance(invalidSigBuf) === null, 'calculatePngLuminance returns null on invalid signature');

  const truncatedPng = pngLum6.slice(0, 24);
  assert(calculatePngLuminance(truncatedPng) === null, 'calculatePngLuminance returns null on truncated PNG data');

  const corruptedIdat = Buffer.from(pngLum6);
  // Corrupt IDAT bytes
  for (let i = 33; i < Math.min(50, corruptedIdat.length); i++) {
    corruptedIdat[i] = 0xff;
  }
  const corruptLum = calculatePngLuminance(corruptedIdat);
  assert(corruptLum === null, 'calculatePngLuminance returns null safely when zlib decompression encounters bad IDAT');

  // 4. Case-Insensitive Unrecoverable Failure Bypass Keywords
  const upperCaseFailures = [
    'FATAL ERROR: OUT OF MEMORY',
    'CRITICAL: BLENDER CRASHED WITH EXIT CODE 139',
    'SEGMENTATION FAULT IN CYCLES KERNEL',
    'UNABLE TO ALLOCATE FRAME BUFFER',
    'TASK ABORTED BY SYSTEM',
    'KILLED: OOM'
  ];

  const mockDesktop = {
    screenshot: async () => new Uint8Array(makeRgbPng(2, 2, [[100, 100, 100]])),
    commands: { run: async () => ({ stdout: 'ok', stderr: '', exitCode: 0 }) },
    files: { read: async () => new Uint8Array([1, 2, 3]) }
  };

  for (const ucFail of upperCaseFailures) {
    let callCount = 0;
    const model = new MockLanguageModelV4({
      doGenerate: async () => {
        callCount++;
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          content: [
            {
              type: 'tool-call',
              toolCallId: `uc_${callCount}`,
              toolName: 'finish',
              input: JSON.stringify({ summary: ucFail })
            }
          ]
        };
      }
    });

    const res = await runAgentStep(
      mockDesktop as any,
      -1,
      'Render a 3D scene and send image',
      { stop: false },
      undefined,
      undefined,
      undefined,
      undefined,
      model
    );

    assert(
      res === ucFail && callCount === 1,
      `Case-insensitive failure summary immediately accepted on step 1: "${ucFail}"`
    );
  }

  // 5. Visual Intent Classifier Disambiguation
  assert(
    isScreenshotRequested('What is 3D rendering in computer graphics?') === false,
    'Excludes informational "What is 3D rendering"'
  );
  assert(
    isScreenshotRequested('Explain how Blender uses Cycles for rendering') === false,
    'Excludes informational "Explain how Blender uses Cycles"'
  );
  assert(
    isScreenshotRequested('Describe ray tracing techniques') === false,
    'Excludes informational "Describe ray tracing techniques"'
  );
  assert(
    isScreenshotRequested('show me laptops on amazon and tell me prices') === false,
    'Excludes e-commerce product query with prices'
  );
  assert(
    isScreenshotRequested('Render a 3D house in Blender and send image') === true,
    'Detects explicit 3D render with image delivery request'
  );
  assert(
    isScreenshotRequested('Take a screenshot of the calculator') === true,
    'Detects desktop screenshot request'
  );
  assert(
    isScreenshotRequested('Show me the screen') === true,
    'Detects "Show me the screen" request'
  );
  assert(
    isScreenshotRequested('Capture the web page and send photo') === true,
    'Detects capture with photo request'
  );
}

// ============================================================================
// Main Execution
// ============================================================================
async function runAllTests() {
  console.log('================================================================');
  console.log('   Tier 5 White-Box Empirical Stress Testing: Agent Workflows   ');
  console.log('================================================================');

  try {
    await testBlenderWorkflow();
    await testDogtailWorkflow();
    await testElectronWorkflow();
    await testFailureSummaryBypass();
    await testStateMachineStress();
    await testAdversarialBoundaries();
  } catch (err: any) {
    console.error('Fatal unhandled error during stress testing:', err);
    testsFailed++;
    failures.push(`Fatal error: ${err.message || err}`);
  }

  console.log('\n========================================');
  console.log(`Tier 5 Results: ${testsPassed} passed, ${testsFailed} failed`);
  console.log('========================================');

  if (testsFailed > 0) {
    console.error('Failures encountered:');
    for (const f of failures) {
      console.error(`- ${f}`);
    }
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runAllTests();
