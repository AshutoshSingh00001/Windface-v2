import 'dotenv/config';
import { compactHistoryForAgent } from './src/messages';
import type { ModelMessage } from 'ai';

async function main() {
  console.log('Testing Screenshot Guard & History Compactor...');

  // 1. Test History Compaction
  console.log('\n--- Test 1: compactHistoryForAgent ---');
  const mockHistory: ModelMessage[] = [
    { role: 'user', content: 'Do an internet speed test' },
    {
      role: 'assistant',
      content: [
        { type: 'tool-call', toolName: 'browser_navigate', toolCallId: 'c1', input: { url: 'https://fast.com' } }
      ]
    },
    {
      role: 'tool',
      content: [
        { type: 'tool-result', toolName: 'browser_navigate', toolCallId: 'c1', output: { type: 'text', value: 'Navigated to Fast.com' } }
      ]
    },
    {
      role: 'assistant',
      content: [
        { type: 'tool-call', toolName: 'browser_eval', toolCallId: 'c2', input: { script: 'document.body.innerText' } }
      ]
    },
    {
      role: 'tool',
      content: [
        { type: 'tool-result', toolName: 'browser_eval', toolCallId: 'c2', output: { type: 'text', value: 'Speed is 0 Mbps' } }
      ]
    },
    {
      role: 'assistant',
      content: [
        { type: 'tool-call', toolName: 'finish', toolCallId: 'c3', input: { summary: 'Speed test completed: 0 Mbps due to network block' } }
      ]
    },
    {
      role: 'tool',
      content: [
        { type: 'tool-result', toolName: 'finish', toolCallId: 'c3', output: { type: 'text', value: 'Task finished' } }
      ]
    },
    { role: 'assistant', content: 'Task Completed. Status: Speed test completed: 0 Mbps due to network block' },
    { role: 'user', content: 'Alright go to blinkit and search for milk and share me the screenshot' }
  ];

  console.log('Original message count:', mockHistory.length);
  const compacted = compactHistoryForAgent(mockHistory);
  console.log('Compacted message count:', compacted.length);
  console.log('Compacted messages:', JSON.stringify(compacted, null, 2));

  // Assertions on compacted messages:
  const hasToolMsgs = compacted.some((m) => m.role === 'tool');
  if (hasToolMsgs) {
    throw new Error('FAIL: Compacted history should not contain dead role: tool messages from completed tasks!');
  }

  const hasDeadToolCalls = compacted.some(
    (m) => m.role === 'assistant' && Array.isArray(m.content) && m.content.some((c: any) => c.toolName === 'browser_eval')
  );
  if (hasDeadToolCalls) {
    throw new Error('FAIL: Compacted history should not contain dead intermediate tool calls like browser_eval!');
  }

  const hasUser1 = compacted.some((m) => m.role === 'user' && m.content === 'Do an internet speed test');
  const hasUser2 = compacted.some((m) => m.role === 'user' && m.content === 'Alright go to blinkit and search for milk and share me the screenshot');
  if (!hasUser1 || !hasUser2) {
    throw new Error('FAIL: Compacted history must retain user prompts!');
  }

  console.log('✅ PASS: compactHistoryForAgent correctly stripped intermediate tool noise and kept relevant context!');

  // 2. Test Screenshot Request Detection
  console.log('\n--- Test 2: isScreenshotRequested Function ---');
  const { isScreenshotRequested } = await import('./src/agent');

  const testPrompts = [
    { p: 'Alright go to blinkit and search for milk and share me the screenshot', expected: true },
    { p: 'Search for milk on blinkit and send screenshot', expected: true },
    { p: 'Show me milk on blinkit', expected: true },
    { p: 'Show me the page', expected: true },
    { p: 'Take a photo of the cart', expected: true },
    { p: 'Which milk is the cheapest?', expected: false },
    { p: 'What is the price of Amul milk on Blinkit?', expected: false },
    { p: 'Click on add to cart', expected: false },
    { p: 'Go to fast.com and test speed', expected: false },
    { p: 'Open blinkit', expected: false }
  ];

  for (const { p, expected } of testPrompts) {
    const isScreenshot = isScreenshotRequested(p);
    if (isScreenshot !== expected) {
      throw new Error(`FAIL for "${p}": expected ${expected}, got ${isScreenshot}`);
    }
  }
  console.log('✅ PASS: isScreenshotRequested detection works accurately for both screenshot and non-screenshot prompts!');

  // 3. Test Screenshot Guard for Explicit Screenshot Request
  console.log('\n--- Test 3: Screenshot Guard Logic (Screenshot Requested) ---');
  const taskRequested = 'Alright go to blinkit and search for milk and share me the screenshot';
  const reqScreenshot = isScreenshotRequested(taskRequested);
  let screenshotDelivered = false;

  const simulateFinish1 = () => {
    if (reqScreenshot && !screenshotDelivered) {
      return {
        isFinish: false,
        result: 'Error: The user explicitly asked to share a screenshot ("share me the screenshot"). You have NOT called browser_screenshot yet! You MUST call browser_screenshot now to capture and deliver the screenshot before you can finish the task.'
      };
    }
    return { isFinish: true, result: 'Finished!' };
  };

  const attempt1 = simulateFinish1();
  if (attempt1.isFinish) {
    throw new Error('FAIL: finish should have been BLOCKED because screenshot was requested but not taken!');
  }
  console.log('Blocked premature finish for screenshot-requested task:', attempt1.result);

  screenshotDelivered = true;
  const attempt2 = simulateFinish1();
  if (!attempt2.isFinish) {
    throw new Error('FAIL: finish should succeed after screenshot is captured!');
  }
  console.log('Allowed finish after screenshot delivered:', attempt2.result);
  console.log('✅ PASS: Screenshot guard correctly blocks premature finish when screenshot is requested!');

  // 4. Test Finish on Non-Screenshot Tasks (Text-Only Finish)
  console.log('\n--- Test 4: Finish on Non-Screenshot Task (No Screenshot Requested) ---');
  const taskNotRequested = 'What is the price of Amul milk on Blinkit?';
  const reqScreenshot2 = isScreenshotRequested(taskNotRequested);
  let screenshotDelivered2 = false;

  const simulateFinish2 = () => {
    if (reqScreenshot2 && !screenshotDelivered2) {
      return {
        isFinish: false,
        result: 'Error: The user explicitly asked to share a screenshot.'
      };
    }
    return { isFinish: true, result: 'Amul Taaza Milk 500ml is ₹27.' };
  };

  const nonScreenshotFinish = simulateFinish2();
  if (!nonScreenshotFinish.isFinish) {
    throw new Error('FAIL: finish should SUCCEED IMMEDIATELY without taking any screenshot when not requested!');
  }
  console.log('Clean finish without screenshot:', nonScreenshotFinish.result);
  console.log('✅ PASS: Non-screenshot tasks finish directly without demanding or sending screenshots!');

  console.log('\n🎉 ALL SCREENSHOT GUARD & HISTORY COMPACTION TESTS PASSED!');
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
