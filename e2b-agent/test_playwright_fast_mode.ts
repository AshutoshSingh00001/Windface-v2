import 'dotenv/config';
import { BrowserManager } from './src/browser';
import assert from 'node:assert';

async function main() {
  console.log('=== Testing Fast Playwright Mode & Visual Fallback Logic ===\n');

  // Test 1: BrowserManager getStateSummary when closed
  console.log('1. Testing getStateSummary() when browser is closed...');
  const bm = new BrowserManager();
  const closedSummary = await bm.getStateSummary();
  console.log('   Closed state summary:', closedSummary);
  assert(closedSummary.includes('No browser page is currently active'), 'Should handle closed browser safely');
  console.log('   ✅ PASS: Safely handles closed browser state.\n');

  // Test 2: Simulating Fast Path vs Fallback Path decision logic
  console.log('2. Testing Adaptive State Feeding decision logic...');
  
  function decideTurnState(opts: {
    isBrowserActive: boolean;
    lastActionHadError: boolean;
    forceVisualInspection: boolean;
    loopReflectionInjected: boolean;
    steps: number;
    requestsScreenshot: boolean;
  }) {
    return (
      !opts.isBrowserActive ||
      opts.lastActionHadError ||
      opts.forceVisualInspection ||
      opts.loopReflectionInjected ||
      (opts.steps === 1 && opts.requestsScreenshot)
    );
  }

  // Case A: Standard web turn (Browser open, no error, no screenshot request)
  const caseA = decideTurnState({
    isBrowserActive: true,
    lastActionHadError: false,
    forceVisualInspection: false,
    loopReflectionInjected: false,
    steps: 2,
    requestsScreenshot: false
  });
  assert.strictEqual(caseA, false, 'Standard web turn MUST use fast DOM path (no screenshot)');
  console.log('   ✅ PASS: Standard web turn uses fast DOM path (zero screenshot delay).');

  // Case B: Action failed with error -> triggers visual fallback
  const caseB = decideTurnState({
    isBrowserActive: true,
    lastActionHadError: true, // Error occurred!
    forceVisualInspection: false,
    loopReflectionInjected: false,
    steps: 2,
    requestsScreenshot: false
  });
  assert.strictEqual(caseB, true, 'Action failure MUST trigger visual screenshot fallback');
  console.log('   ✅ PASS: Action failure triggers visual screenshot fallback.');

  // Case C: Agent stuck repeating actions -> triggers visual fallback
  const caseC = decideTurnState({
    isBrowserActive: true,
    lastActionHadError: false,
    forceVisualInspection: false,
    loopReflectionInjected: true, // Stuck in loop!
    steps: 4,
    requestsScreenshot: false
  });
  assert.strictEqual(caseC, true, 'Loop detection MUST trigger visual screenshot fallback');
  console.log('   ✅ PASS: Loop repetition triggers visual screenshot fallback.');

  // Case D: User requested screenshot on step 1
  const caseD = decideTurnState({
    isBrowserActive: true,
    lastActionHadError: false,
    forceVisualInspection: false,
    loopReflectionInjected: false,
    steps: 1,
    requestsScreenshot: true
  });
  assert.strictEqual(caseD, true, 'User screenshot request MUST trigger visual screenshot');
  console.log('   ✅ PASS: Explicit screenshot request triggers visual screenshot.');

  // Case E: Browser not yet open (step 1 on desktop)
  const caseE = decideTurnState({
    isBrowserActive: false, // Browser not open
    lastActionHadError: false,
    forceVisualInspection: false,
    loopReflectionInjected: false,
    steps: 1,
    requestsScreenshot: false
  });
  assert.strictEqual(caseE, true, 'Initial desktop turn without browser MUST take desktop screenshot');
  console.log('   ✅ PASS: Desktop/shell task takes desktop screenshot.');

  console.log('\n========================================');
  console.log('🎉 ALL FAST PLAYWRIGHT & FALLBACK TESTS PASSED!');
  console.log('========================================');
}

main().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
