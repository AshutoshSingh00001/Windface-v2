import { getComputerTools } from './src/tools/computer_use';
import { runAgentStep } from './src/agent';
import { buildTestPng } from './test_png_luminance';
import { MockLanguageModelV4 } from 'ai/test';

type AssertFn = (condition: boolean, message: string) => void;

function createLitPng(val = 200): Buffer {
  return buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    scanlines: [
      Buffer.from([0, val, val, val, val, val, val]),
      Buffer.from([0, val, val, val, val, val, val])
    ]
  });
}

function createDarkPng(val = 0): Buffer {
  return buildTestPng({
    width: 2,
    height: 2,
    colorType: 2,
    scanlines: [
      Buffer.from([0, val, val, val, val, val, val]),
      Buffer.from([0, val, val, val, val, val, val])
    ]
  });
}

export async function runDesktopScreenshotTests(assert: AssertFn): Promise<void> {
  console.log('\n--- Testing First-Class desktop_screenshot Tool (R1 & Agent Integration) ---');

  // 1. Tool Registration & Schema Verification
  {
    const dummyDesktop: any = {
      screenshot: async () => new Uint8Array([]),
      commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
      files: { read: async () => new Uint8Array([]) }
    };
    const tools = getComputerTools(dummyDesktop);

    assert(typeof tools.desktop_screenshot !== 'undefined', 'getComputerTools exports desktop_screenshot tool');
    assert(typeof tools.desktop_screenshot.description === 'string', 'desktop_screenshot tool has description');
    assert(typeof tools.desktop_screenshot.inputSchema !== 'undefined', 'desktop_screenshot tool has inputSchema');

    // Verify existing tools preserved
    assert(typeof tools.mouse_move !== 'undefined', 'Preserves mouse_move tool');
    assert(typeof tools.left_click !== 'undefined', 'Preserves left_click tool');
    assert(typeof tools.type_text !== 'undefined', 'Preserves type_text tool');
    assert(typeof tools.press_key !== 'undefined', 'Preserves press_key tool');
    assert(typeof tools.run_bash !== 'undefined', 'Preserves run_bash tool');
    assert(typeof tools.send_sandbox_image !== 'undefined', 'Preserves send_sandbox_image tool');
    assert(typeof tools.finish !== 'undefined', 'Preserves finish tool');
  }

  // 2. Full Desktop Capture
  {
    let screenshotCalled = false;
    let deliveredBuffer: Buffer | null = null;
    let deliveredCaption: string | undefined = undefined;

    const litBytes = createLitPng(180);
    const mockFullDesktop: any = {
      screenshot: async () => {
        screenshotCalled = true;
        return new Uint8Array(litBytes);
      },
      commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
      files: { read: async () => new Uint8Array([]) }
    };

    const tools = getComputerTools(
      mockFullDesktop,
      async (buf: Buffer, caption?: string) => {
        deliveredBuffer = buf;
        deliveredCaption = caption;
      },
      { allowDelivery: true }
    );

    const result = await tools.desktop_screenshot.execute({});
    assert(screenshotCalled, 'desktop_screenshot invokes desktop.screenshot("bytes") when no appName/elementName provided');
    assert(result.includes('delivered to the user successfully'), 'desktop_screenshot returns delivery success string');
    assert(deliveredBuffer !== null && deliveredBuffer.length === litBytes.length, 'desktop_screenshot delivers correct image buffer to callback');
    assert(deliveredCaption === '📸 Desktop Screenshot', 'desktop_screenshot provides default caption');

    // Custom caption support
    deliveredCaption = undefined;
    await tools.desktop_screenshot.execute({ caption: 'Custom View' });
    assert(deliveredCaption === 'Custom View', 'desktop_screenshot delivers custom caption to callback');
  }

  // 3. Full Desktop Capture Repeat & Buffer Verification
  {
    const cropBytes = createLitPng(150);
    const mockCropDesktop: any = {
      screenshot: async () => new Uint8Array(cropBytes),
      commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
      files: { read: async () => new Uint8Array(cropBytes) }
    };

    let cropDelivered: Buffer | null = null;
    const cropTools = getComputerTools(
      mockCropDesktop,
      async (buf: Buffer) => { cropDelivered = buf; },
      { allowDelivery: true }
    );

    const appResult = await cropTools.desktop_screenshot.execute({});
    assert(cropDelivered !== null && cropDelivered.length === cropBytes.length, 'Desktop capture delivers buffer to callback');
    assert(appResult.includes('delivered to the user successfully'), 'Desktop capture returns delivery success confirmation');
  }

  // 4. displayFile Fullscreen Feh Projection
  {
    let fehCmd = '';
    const mockFehDesktop: any = {
      screenshot: async () => new Uint8Array(createLitPng(160)),
      commands: {
        run: async (cmd: string) => {
          if (cmd.includes('feh -F')) fehCmd = cmd;
          return { stdout: '', exitCode: 0 };
        }
      },
      files: {
        existsSync: (p: string) => p === '/home/user/output.png'
      }
    };

    const fehTools = getComputerTools(mockFehDesktop, async () => {}, { allowDelivery: true });

    // Valid displayFile
    await fehTools.desktop_screenshot.execute({ displayFile: '/home/user/output.png' });
    assert(fehCmd.includes('DISPLAY=:99 feh -F "/home/user/output.png"'), 'displayFile projects image fullscreen on DISPLAY=:99 via feh -F');

    // Missing displayFile rejection
    const missingFehRes = await fehTools.desktop_screenshot.execute({ displayFile: '/home/user/missing.png' });
    assert(missingFehRes.includes('does not exist in the sandbox'), 'Missing displayFile returns actionable error without capture');
  }

  // 5. Luminance Pre-Flight Guard
  {
    const darkBytes = createDarkPng(0); // Pure pitch black (luminance = 0.0)
    let darkDelivered = false;

    const mockDarkDesktop: any = {
      screenshot: async () => new Uint8Array(darkBytes),
      commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
      files: { read: async () => new Uint8Array(darkBytes) }
    };

    const darkTools = getComputerTools(
      mockDarkDesktop,
      async () => { darkDelivered = true; },
      { allowDelivery: true }
    );

    const darkResult = await darkTools.desktop_screenshot.execute({});
    assert(!darkDelivered, 'Pitch-black screenshot delivery callback is blocked by luminance guard');
    assert(darkResult.includes('rejected by luminance pre-flight guard'), 'Pitch-black screenshot returns rejection diagnostic alert');
    assert(darkResult.includes('World Environment Lighting'), 'Luminance diagnostic contains World Environment fix');
    assert(darkResult.includes('Camera Orientation'), 'Luminance diagnostic contains Camera Orientation fix');
    assert(darkResult.includes('Lighting Wattage'), 'Luminance diagnostic contains Lighting Wattage fix');

    // Illuminated screenshot passes
    let litDelivered = false;
    const litBytes = createLitPng(190);
    const mockLitDesktop: any = {
      screenshot: async () => new Uint8Array(litBytes)
    };
    const litTools = getComputerTools(mockLitDesktop, async () => { litDelivered = true; }, { allowDelivery: true });
    const litResult = await litTools.desktop_screenshot.execute({});
    assert(litDelivered, 'Illuminated screenshot passes guard and delivers to callback');
    assert(litResult.includes('delivered to the user successfully'), 'Illuminated screenshot returns success confirmation');
  }

  // 6. Delivery Gating (allowDelivery: true vs allowDelivery: false)
  {
    let callbackFired = false;
    const litBytes = createLitPng(170);
    const mockGatedDesktop: any = {
      screenshot: async () => new Uint8Array(litBytes)
    };

    // allowDelivery: false
    const suppressedTools = getComputerTools(
      mockGatedDesktop,
      async () => { callbackFired = true; },
      { allowDelivery: false }
    );
    const suppressedRes = await suppressedTools.desktop_screenshot.execute({});
    assert(!callbackFired, 'Delivery callback is NOT invoked when allowDelivery is false');
    assert(suppressedRes.includes('captured internally'), 'Internal capture message returned when allowDelivery is false');
    assert(suppressedRes.includes('The user did NOT request a screenshot for this task'), 'Message explains screenshot was not requested by user');

    // allowDelivery: true
    callbackFired = false;
    const activeTools = getComputerTools(
      mockGatedDesktop,
      async () => { callbackFired = true; },
      { allowDelivery: true }
    );
    const activeRes = await activeTools.desktop_screenshot.execute({});
    assert(callbackFired, 'Delivery callback IS invoked when allowDelivery is true');
    assert(activeRes.includes('delivered to the user successfully'), 'Delivery confirmation message returned when allowDelivery is true');
  }

  // 7. Error and Edge Cases
  {
    // 0-byte screenshot
    const mockEmptyDesktop: any = {
      screenshot: async () => new Uint8Array(0)
    };
    const emptyTools = getComputerTools(mockEmptyDesktop, async () => {});
    const emptyRes = await emptyTools.desktop_screenshot.execute({});
    assert(emptyRes.includes('Error: Screenshot capture failed: 0 bytes received.'), '0-byte screenshot returns graceful error message');

    // Runtime throw caught gracefully
    const mockThrowDesktop: any = {
      screenshot: async () => { throw new Error('E2B sandbox IPC disconnected'); }
    };
    const throwTools = getComputerTools(mockThrowDesktop);
    const throwRes = await throwTools.desktop_screenshot.execute({});
    assert(throwRes.includes('Failed to capture screenshot: E2B sandbox IPC disconnected'), 'Runtime error caught and returned gracefully');
  }

  // 8. End-to-End Agent Integration & Delivery Tracking
  {
    const litBytes = createLitPng(180);
    const mockAgentDesktop: any = {
      screenshot: async () => new Uint8Array(litBytes),
      commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
      files: { read: async () => new Uint8Array(litBytes) }
    };

    let step = 0;
    const testAgentModel = new MockLanguageModelV4({
      doGenerate: async () => {
        step++;
        if (step === 1) {
          return {
            rawCall: { rawPrompt: null, rawSettings: {} },
            finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
            usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
            content: [
              {
                type: 'tool-call',
                toolCallId: 'call_snap',
                toolName: 'desktop_screenshot',
                input: JSON.stringify({})
              }
            ]
          };
        } else {
          return {
            rawCall: { rawPrompt: null, rawSettings: {} },
            finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
            usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
            content: [
              {
                type: 'tool-call',
                toolCallId: 'call_fin',
                toolName: 'finish',
                input: JSON.stringify({ summary: 'Desktop app screenshot taken and delivered successfully' })
              }
            ]
          };
        }
      }
    });

    let deliveredViaAgent = false;
    const onSendImage = async () => { deliveredViaAgent = true; };

    const summary = await runAgentStep(
      mockAgentDesktop,
      -1,
      'Show me the desktop and share screenshot',
      { stop: false },
      onSendImage,
      undefined,
      undefined,
      undefined,
      testAgentModel
    );

    assert(deliveredViaAgent, 'desktop_screenshot tool call during agent step delivers image to user');
    assert(summary === 'Desktop app screenshot taken and delivered successfully', 'desktop_screenshot delivery allows visual task to finish without rejection');
  }
}

// Standalone execution support
if (process.argv[1]?.endsWith('test_desktop_screenshot.ts')) {
  let passed = 0;
  let failed = 0;
  const directAssert = (cond: boolean, msg: string) => {
    if (cond) {
      console.log(`  ✅ ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  };

  runDesktopScreenshotTests(directAssert).then(() => {
    console.log(`\n========================================`);
    console.log(`Results: ${passed} passed, ${failed} failed`);
    console.log(`========================================`);
    if (failed > 0) process.exit(1);
  }).catch((err) => {
    console.error('Test execution error:', err);
    process.exit(1);
  });
}
