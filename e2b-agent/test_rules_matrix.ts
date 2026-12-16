import * as fs from 'fs';
import * as path from 'path';
import { getSystemPrompt, isScreenshotRequested, runAgentStep } from './src/agent';
import { MockLanguageModelV4 } from 'ai/test';

type AssertFn = (condition: boolean, message: string) => void;

export async function runRulesMatrixTests(assert: AssertFn): Promise<void> {
  console.log('\n--- Testing 4-Tier Behavioral Rules & Headless Blender Studio Standard (R5) ---');

  // ==========================================================================
  // 1. rules.md Section 7 Structure & Matrix Codification
  // ==========================================================================
  const rulesPath = path.resolve(__dirname, 'rules.md');
  assert(fs.existsSync(rulesPath), 'rules.md exists in repository root');
  const rulesContent = fs.readFileSync(rulesPath, 'utf-8');

  // Section 7 presence
  assert(
    rulesContent.includes('7. 4-Tier Automation Architecture & Headless Blender Studio Standard'),
    'rules.md contains Section 7: "4-Tier Automation Architecture & Headless Blender Studio Standard"'
  );

  // 5 Levels / 4 Tiers Matrix Codification
  assert(
    rulesContent.includes('Tier 0: Web (Playwright CDP)'),
    'rules.md codifies Tier 0: Web (Playwright CDP)'
  );
  assert(
    rulesContent.includes('browser_navigate') && rulesContent.includes('browser_get_content'),
    'Tier 0 lists essential Playwright tools'
  );

  assert(
    rulesContent.includes('Tier 1: Scriptable 3D / Creative Apps (Native Python & CLI: bpy, PyUNO)'),
    'rules.md codifies Tier 1: Scriptable 3D / Creative Apps (Native Python & CLI: bpy, PyUNO)'
  );
  assert(
    rulesContent.includes('bpy') && rulesContent.includes('PyUNO'),
    'Tier 1 documents headless native scripting engines'
  );

  assert(
    rulesContent.includes('Tier 2: Fallback / Desktop GUI (Coordinate Mouse/Keyboard Simulation)'),
    'rules.md codifies Tier 2: Fallback / Desktop GUI (Coordinate Mouse/Keyboard Simulation)'
  );
  assert(
    rulesContent.includes('mouse_move') && rulesContent.includes('left_click'),
    'Tier 2 identifies coordinate fallback tools'
  );

  // ==========================================================================
  // 2. Headless Blender Studio Standards in rules.md
  // ==========================================================================
  assert(
    rulesContent.includes('blender -b -P <script.py>'),
    'rules.md mandates headless execution with blender -b -P <script.py>'
  );

  assert(
    rulesContent.includes("inputs['Strength'].default_value = 1.2") &&
    rulesContent.includes("inputs['Color'].default_value = (0.85, 0.88, 0.92, 1.0)"),
    'rules.md codifies World daylight node settings (Strength: 1.2, Color: (0.85, 0.88, 0.92, 1.0))'
  );

  assert(
    rulesContent.includes("constraints.new(type='TRACK_TO')") &&
    rulesContent.includes("bpy.context.scene.camera = cam_obj"),
    'rules.md codifies Camera TRACK_TO constraint and active camera assignment'
  );

  assert(
    rulesContent.includes('3-Point Studio Lighting') &&
    rulesContent.includes('2000W') &&
    rulesContent.includes('Key Light') &&
    rulesContent.includes('Fill Light') &&
    rulesContent.includes('Rim / Back Light'),
    'rules.md codifies 3-point studio lighting with Key Light >= 2000W'
  );

  assert(
    rulesContent.includes("scene.render.engine = 'CYCLES'") &&
    rulesContent.includes("scene.cycles.device = 'CPU'") &&
    rulesContent.includes('scene.cycles.samples = 32'),
    'rules.md codifies Cycles CPU rendering at 32 samples'
  );

  assert(
    rulesContent.includes('calculatePngLuminance') && rulesContent.includes('< 5.0 / 255'),
    'rules.md documents pre-flight PNG luminance quality guard (< 5.0 / 255 rejection)'
  );

  // ==========================================================================
  // 3. Dynamic System Prompt Loading & Prompt Consistency
  // ==========================================================================
  const systemPrompt = getSystemPrompt();

  assert(
    systemPrompt.includes('Unified 4-Tier Automation Architecture') ||
    systemPrompt.includes('4-Tier Automation Architecture'),
    'getSystemPrompt() includes 4-Tier Automation Architecture'
  );
  assert(
    systemPrompt.includes('Tier 0: Web (Playwright CDP)') &&
    systemPrompt.includes('Tier 1: Scriptable 3D / Creative Apps') &&
    systemPrompt.includes('Tier 2: Fallback / Desktop GUI'),
    'getSystemPrompt() contains all automation tiers'
  );
  assert(
    systemPrompt.includes('Headless Blender Studio Standards') &&
    systemPrompt.includes('Strength') &&
    systemPrompt.includes('TRACK_TO') &&
    systemPrompt.includes('2000W'),
    'getSystemPrompt() incorporates headless Blender studio standards'
  );

  // Verify preservation of Sections 1 to 6
  assert(systemPrompt.includes('Speed & Action Chaining'), 'Preserves Section 1: Speed & Action Chaining');
  assert(systemPrompt.includes('Consciousness of Failure & Roadblocks'), 'Preserves Section 2: Consciousness of Failure & Roadblocks');
  assert(systemPrompt.includes('Stuck & Loop Prevention'), 'Preserves Section 3: Stuck & Loop Prevention');
  assert(systemPrompt.includes('Strict Scope & Minimal Action Principle'), 'Preserves Section 4: Strict Scope & Minimal Action Principle');
  assert(systemPrompt.includes('Playwright-First for Web vs Terminal Commands'), 'Preserves Section 5: Playwright-First for Web');
  assert(systemPrompt.includes('Screenshots vs Text-Only Finish'), 'Preserves Section 6: Screenshots vs Text-Only Finish');

  // ==========================================================================
  // 4. Finish Tool Validation Gating Behavior
  // ==========================================================================
  const mockDesktopAgent: any = {
    screenshot: async () => new Uint8Array([1, 2, 3]),
    commands: { run: async () => ({ stdout: '', exitCode: 0 }) },
    files: { read: async () => new Uint8Array([1, 2, 3]) }
  };

  // Test 4.1: Rejection on visual task without visual delivery
  let rejectionStepCount = 0;
  const prematureFinishModel = new MockLanguageModelV4({
    doGenerate: async () => {
      rejectionStepCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [
          {
            type: 'tool-call',
            toolCallId: `premature_${rejectionStepCount}`,
            toolName: 'finish',
            input: JSON.stringify({ summary: 'Finished modeling the house' })
          }
        ]
      };
    }
  });

  const resVisualRejection = await runAgentStep(
    mockDesktopAgent,
    -101,
    'Render a 3D house in Blender and send image',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    prematureFinishModel
  );

  // Since finish was called 3 times in a row:
  // Rejection 1 -> finish blocked
  // Rejection 2 -> finish blocked
  // Attempt 3 -> finishVisualRejections >= 2, allowed through to avoid infinite loop
  assert(
    resVisualRejection === 'Finished modeling the house',
    'Finish tool visual gating allows completion once rejection ceiling (2 rejections) is reached'
  );
  assert(rejectionStepCount === 3, `Visual task rejected premature finish exactly twice before ceiling (steps: ${rejectionStepCount})`);

  // Test 4.2: Immediate acceptance when summary explains unrecoverable failure
  const failureKeywords = [
    'Failed to compile shader in blender',
    'Fatal error: package blender not found',
    'Unable to start X11 display :99',
    'Cannot allocate memory for render',
    'Could not load mesh texture',
    'Blender process crashed with exit code 139',
    'Task aborted due to system timeout',
    'Segmentation fault (core dumped)',
    'Killed: out of memory'
  ];

  for (const failMsg of failureKeywords) {
    let failStep = 0;
    const failModel = new MockLanguageModelV4({
      doGenerate: async () => {
        failStep++;
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'fail_call',
              toolName: 'finish',
              input: JSON.stringify({ summary: failMsg })
            }
          ]
        };
      }
    });

    const outSummary = await runAgentStep(
      mockDesktopAgent,
      -102,
      'Render a 3D scene in Blender and send screenshot',
      { stop: false },
      undefined,
      undefined,
      undefined,
      undefined,
      failModel
    );

    assert(
      outSummary === failMsg && failStep === 1,
      `Finish immediately accepted for failure message: "${failMsg}"`
    );
  }

  // Test 4.3: Acceptance after image delivery via desktop_screenshot
  let desktopDeliveredTurn = 0;
  const desktopDeliveredModel = new MockLanguageModelV4({
    doGenerate: async () => {
      desktopDeliveredTurn++;
      if (desktopDeliveredTurn === 1) {
        return {
          rawCall: { rawPrompt: null, rawSettings: {} },
          finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
          usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
          content: [
            {
              type: 'tool-call',
              toolCallId: 'shot_1',
              toolName: 'desktop_screenshot',
              input: JSON.stringify({})
            }
          ]
        };
      }
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [
          {
            type: 'tool-call',
            toolCallId: 'fin_1',
            toolName: 'finish',
            input: JSON.stringify({ summary: 'Desktop captured and delivered' })
          }
        ]
      };
    }
  });

  const desktopDeliveredRes = await runAgentStep(
    mockDesktopAgent,
    -103,
    'Show me the active window and share screenshot',
    { stop: false },
    undefined,
    undefined,
    async () => {},
    undefined,
    desktopDeliveredModel
  );

  assert(
    desktopDeliveredRes === 'Desktop captured and delivered' && desktopDeliveredTurn === 2,
    'Finish succeeds immediately on step 2 following desktop_screenshot delivery'
  );

  // Test 4.4: Acceptance on non-visual task without images
  let nonVisualStepCount = 0;
  const nonVisualModel = new MockLanguageModelV4({
    doGenerate: async () => {
      nonVisualStepCount++;
      return {
        rawCall: { rawPrompt: null, rawSettings: {} },
        finishReason: { unified: 'tool-calls', raw: 'tool-calls' },
        usage: { inputTokens: 5, outputTokens: 5, totalTokens: 10 },
        content: [
          {
            type: 'tool-call',
            toolCallId: 'nv_fin',
            toolName: 'finish',
            input: JSON.stringify({ summary: 'The capital of France is Paris.' })
          }
        ]
      };
    }
  });

  const nonVisualRes = await runAgentStep(
    mockDesktopAgent,
    -104,
    'What is the capital of France?',
    { stop: false },
    undefined,
    undefined,
    undefined,
    undefined,
    nonVisualModel
  );

  assert(
    nonVisualRes === 'The capital of France is Paris.' && nonVisualStepCount === 1,
    'Non-visual task completes cleanly on step 1 without demanding visual proof'
  );
}

// Standalone execution support
if (require.main === module) {
  let passed = 0;
  let failed = 0;
  const assert = (cond: boolean, msg: string) => {
    if (cond) {
      console.log(`  ✅ ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  };

  runRulesMatrixTests(assert)
    .then(() => {
      console.log(`\n========================================`);
      console.log(`Results: ${passed} passed, ${failed} failed`);
      console.log(`========================================`);
      if (failed > 0) process.exit(1);
    })
    .catch((err) => {
      console.error('Test execution failed:', err);
      process.exit(1);
    });
}
